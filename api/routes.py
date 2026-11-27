import base64
import logging
import time
from typing import Optional

from fastapi import APIRouter, HTTPException, Query
from cachetools import TTLCache

from api.models import ConsultaRequest, ConsultaResponse, CamposVehiculares
from scraper.browser import scrape_plate
from scraper.ocr import process_image
from config import settings

logger = logging.getLogger(__name__)
router = APIRouter()

# Cache en memoria: placa → resultado
_cache: TTLCache = TTLCache(maxsize=settings.cache_max_size, ttl=settings.cache_ttl)


@router.post("/consultar", response_model=ConsultaResponse)
async def consultar_vehiculo(body: ConsultaRequest, incluir_imagen: bool = Query(False)):
    """
    Consulta datos vehiculares en SUNARP por número de placa.

    - `placa`: Número de placa (ej: ABC-123, A1B234)
    - `incluir_imagen`: Incluir imagen base64 del certificado en la respuesta
    """
    placa = body.placa
    cache_key = placa

    # Revisar caché
    if cache_key in _cache:
        logger.info("Cache hit: %s", placa)
        cached = _cache[cache_key]
        response = ConsultaResponse(**cached, cached=True)
        if not incluir_imagen:
            response.imagen_base64 = None
        return response

    t0 = time.perf_counter()

    try:
        image_bytes = await scrape_plate(placa)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))
    except TimeoutError:
        raise HTTPException(status_code=504, detail="Timeout consultando SUNARP")
    except Exception as exc:
        logger.exception("Scraping failed for plate %s", placa)
        raise HTTPException(status_code=502, detail=f"Error en scraping: {exc}")

    try:
        ocr_result = process_image(image_bytes)
    except Exception as exc:
        logger.exception("OCR failed for plate %s", placa)
        raise HTTPException(status_code=500, detail=f"Error en OCR: {exc}")

    elapsed = time.perf_counter() - t0
    logger.info("Consulta %s completada en %.2fs", placa, elapsed)

    campos = CamposVehiculares(**ocr_result["campos"])
    imagen_b64 = base64.b64encode(image_bytes).decode()

    result_data = {
        "placa": placa,
        "campos": campos.model_dump(),
        "texto_completo": ocr_result["texto_completo"],
        "imagen_base64": imagen_b64,
        "cached": False,
    }

    _cache[cache_key] = result_data

    response = ConsultaResponse(**result_data)
    if not incluir_imagen:
        response.imagen_base64 = None

    return response


@router.get("/cache/clear")
async def clear_cache():
    """Vacía el caché de resultados (admin)."""
    count = len(_cache)
    _cache.clear()
    return {"mensaje": f"Caché vaciado. {count} entradas eliminadas."}


@router.get("/health")
async def health():
    return {"status": "ok", "cache_entries": len(_cache)}
