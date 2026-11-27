import math

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session

from api.dependencies import get_current_user
from db.database import get_db
from db.models import User, VehicleSource
from db.schemas import (
    VehicleCreate, VehicleUpdate, VehicleOut,
    VehicleLookupResult, PaginatedVehicles,
)
from services.vehicle_service import (
    get_vehicle_by_plate, get_vehicles,
    create_vehicle, update_vehicle,
    start_scrape_task, get_scrape_task, _normalize_plate,
)

router = APIRouter(prefix="/api/vehicles", tags=["vehicles"])


@router.get("", response_model=PaginatedVehicles)
def list_vehicles(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    search: str = Query(""),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    items, total = get_vehicles(db, page, page_size, search)
    return PaginatedVehicles(
        items=items, total=total, page=page, page_size=page_size,
        pages=math.ceil(total / page_size) if total else 1,
    )


# IMPORTANTE: esta ruta debe ir ANTES de GET /{plate} para evitar colisión
@router.get("/scrape-task/{task_id}")
async def scrape_task_status(task_id: str, _: User = Depends(get_current_user)):
    task = get_scrape_task(task_id)
    if not task:
        raise HTTPException(404, "Tarea no encontrada")
    return task


@router.post("/lookup/{plate}")
async def lookup_vehicle(
    plate: str,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    placa = _normalize_plate(plate)

    # Ruta rápida: ya está en BD con datos → respuesta inmediata
    cached = get_vehicle_by_plate(db, placa)
    if cached:
        has_data = any([cached.propietario, cached.marca, cached.modelo, cached.categoria, cached.vin])
        if has_data:
            return VehicleLookupResult(
                vehicle=VehicleOut.model_validate(cached),
                from_cache=True,
                scraper_success=True,
                message="Datos obtenidos del registro local",
            )
        # Registro vacío (scrape previo falló) — eliminar y re-scrape
        db.delete(cached)
        db.commit()

    # Ruta lenta: lanzar scraper en background, retornar task_id al instante
    task_id = await start_scrape_task(placa)
    return JSONResponse(
        status_code=202,
        content={"task_id": task_id, "status": "pending", "message": "Consultando SUNARP..."},
    )


@router.get("/{plate}", response_model=VehicleOut)
def get_vehicle(plate: str, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    vehicle = get_vehicle_by_plate(db, plate)
    if not vehicle:
        raise HTTPException(404, "Vehículo no encontrado")
    return vehicle


@router.post("", response_model=VehicleOut, status_code=201)
def create_vehicle_manual(
    data: VehicleCreate,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    if get_vehicle_by_plate(db, data.placa):
        raise HTTPException(409, f"El vehículo con placa {data.placa} ya existe")
    data.source = VehicleSource.manual
    return create_vehicle(db, data)


@router.put("/{plate}", response_model=VehicleOut)
def update_vehicle_data(
    plate: str,
    data: VehicleUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    vehicle = get_vehicle_by_plate(db, plate)
    if not vehicle:
        raise HTTPException(404, "Vehículo no encontrado")
    return update_vehicle(db, vehicle, data)


@router.delete("/{plate}", status_code=204)
def delete_vehicle(
    plate: str,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    vehicle = get_vehicle_by_plate(db, plate)
    if not vehicle:
        raise HTTPException(404, "Vehículo no encontrado")
    db.delete(vehicle)
    db.commit()
