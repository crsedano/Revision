"""
Lógica de negocio para vehículos.
Prioridad: DB cache → scraper SUNARP (background) → falla con excepción.
"""
import asyncio
import logging
import re
import uuid
from typing import Optional

from sqlalchemy.orm import Session

from db.models import Vehicle, VehicleSource
from db.schemas import VehicleCreate, VehicleUpdate

logger = logging.getLogger(__name__)


def _normalize_plate(placa: str) -> str:
    """Canonical form: uppercase, no dashes/spaces. 'CJX-145' → 'CJX145'."""
    return re.sub(r"[\s\-]", "", placa.upper().strip())


def _sunarp_plate(canonical: str) -> str:
    """Add dash for SUNARP form input if pattern matches ABC123 or A1B234."""
    if re.match(r"^[A-Z]{3}\d{3}$", canonical) or re.match(r"^[A-Z]\d[A-Z]\d{3}$", canonical):
        return f"{canonical[:3]}-{canonical[3:]}"
    return canonical

# In-memory task store (single worker; usar Redis si se escala)
_scrape_tasks: dict[str, dict] = {}


def get_scrape_task(task_id: str) -> dict | None:
    return _scrape_tasks.get(task_id)


async def start_scrape_task(placa: str) -> str:
    task_id = uuid.uuid4().hex[:12]
    _scrape_tasks[task_id] = {"status": "pending", "placa": placa}
    asyncio.create_task(_scrape_background(task_id, placa))
    return task_id


async def _scrape_background(task_id: str, placa: str) -> None:
    from db.database import SessionLocal
    from db.schemas import VehicleOut
    db = SessionLocal()
    try:
        vehicle, from_cache, scraper_ok, msg = await lookup_or_scrape(db, placa)
        _scrape_tasks[task_id] = {
            "status": "done",
            "vehicle": VehicleOut.model_validate(vehicle).model_dump(mode="json"),
            "from_cache": from_cache,
            "scraper_success": scraper_ok,
            "message": msg,
        }
    except RuntimeError as exc:
        _scrape_tasks[task_id] = {"status": "error", "detail": str(exc)}
    except Exception as exc:
        logger.exception("Background scrape failed for %s", placa)
        _scrape_tasks[task_id] = {"status": "error", "detail": f"Error inesperado: {exc}"}
    finally:
        db.close()


def get_vehicle_by_plate(db: Session, placa: str) -> Optional[Vehicle]:
    return db.query(Vehicle).filter(Vehicle.placa == _normalize_plate(placa)).first()


def get_vehicles(db: Session, page: int = 1, page_size: int = 20, search: str = "") -> tuple[list[Vehicle], int]:
    q = db.query(Vehicle)
    if search:
        normalized_search = _normalize_plate(search)
        q = q.filter(
            (Vehicle.placa.ilike(f"%{normalized_search}%")) |
            (Vehicle.propietario.ilike(f"%{search}%")) |
            (Vehicle.marca.ilike(f"%{search}%"))
        )
    total = q.count()
    items = q.order_by(Vehicle.updated_at.desc()).offset((page - 1) * page_size).limit(page_size).all()
    return items, total


def create_vehicle(db: Session, data: VehicleCreate) -> Vehicle:
    vehicle = Vehicle(**data.model_dump())
    db.add(vehicle)
    db.commit()
    db.refresh(vehicle)
    return vehicle


def update_vehicle(db: Session, vehicle: Vehicle, data: VehicleUpdate) -> Vehicle:
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(vehicle, field, value)
    db.commit()
    db.refresh(vehicle)
    return vehicle


async def lookup_or_scrape(db: Session, placa: str) -> tuple[Vehicle, bool, bool, str]:
    """
    Returns (vehicle, from_cache, scraper_success, message).
    1. Check DB → return cached
    2. Scrape SUNARP → parse → save → return
    3. Scraper fails → raise
    """
    placa = _normalize_plate(placa)

    cached = get_vehicle_by_plate(db, placa)
    if cached:
        return cached, True, True, "Datos obtenidos del registro local"

    # Intentar llamada directa primero (1-2s si funciona)
    try:
        from scraper.sunarp_direct import try_direct_query
        from scraper.ocr import process_image

        image_bytes = await try_direct_query(placa)
        if image_bytes:
            logger.info("Direct API success for %s", placa)
        else:
            # Fallback: browser completo
            from scraper.browser import scrape_plate
            image_bytes = await scrape_plate(_sunarp_plate(placa))
        if not image_bytes:
            raise RuntimeError("No se obtuvo imagen del vehículo")
        ocr_result = process_image(image_bytes)
        campos = ocr_result.get("campos", {})

        # Mapear campos OCR → VehicleCreate
        vehicle_data = VehicleCreate(
            placa=placa,  # already normalized
            propietario=campos.get("propietario"),
            categoria=campos.get("categoria"),
            marca=campos.get("marca"),
            modelo=campos.get("modelo"),
            version=campos.get("version"),
            anio_fabricacion=campos.get("anio_fabricacion") or campos.get("anio_modelo"),
            vin=campos.get("vin"),
            num_motor=campos.get("num_motor"),
            combustible_original=campos.get("combustible"),
            peso_neto=_parse_float(campos.get("tara") or campos.get("peso_neto")),
            peso_bruto=_parse_float(campos.get("peso_bruto")),
            carga_util=_parse_float(campos.get("carga_util")),
            source=VehicleSource.scraper,
        )

        vehicle = create_vehicle(db, vehicle_data)
        return vehicle, False, True, "Datos obtenidos de SUNARP"

    except Exception as exc:
        logger.error("Scraper failed for %s: %s", placa, exc)
        raise RuntimeError(f"Scraper falló: {exc}") from exc


def _parse_float(value: Optional[str]) -> Optional[float]:
    if not value:
        return None
    try:
        cleaned = value.replace(",", ".").replace(" ", "").replace("kg", "").replace("KG", "")
        return float(cleaned)
    except (ValueError, AttributeError):
        return None
