"""
Intento de consulta directa a la API SUNARP sin abrir un browser.

La URL y headers se capturan automáticamente del primer scrape exitoso.
Si la llamada directa tiene éxito devuelve bytes (imagen/JSON) para OCR.
Si falla devuelve None → el llamador usa el scraper completo como fallback.
"""
import logging
import re
from typing import Optional

import httpx

logger = logging.getLogger(__name__)

_IBM_CLIENT_ID = "70574c7d9194834316a156b1d68fdb90"

# Poblado por update_from_browser() tras el primer scrape exitoso
_api_url: str = ""
_api_method: str = "GET"
_api_headers: dict = {}
_api_post_template: Optional[str] = None   # body con placeholder {placa}


def update_from_browser(url: str, method: str, headers: dict, post_data: Optional[str]) -> None:
    """Llamado por browser.py tras capturar una respuesta real."""
    global _api_url, _api_method, _api_headers, _api_post_template

    _api_url = url
    _api_method = method.upper()

    # Mantener solo headers relevantes (IBM + content negotiation)
    _api_headers = {
        k: v for k, v in headers.items()
        if k.lower() in ("accept", "content-type", "x-ibm-client-id",
                         "authorization", "x-ibm-client-secret")
    }
    # Asegurar IBM client-id
    _api_headers.setdefault("X-IBM-Client-Id", _IBM_CLIENT_ID)

    if post_data and "{" in post_data:
        _api_post_template = post_data
        logger.info("Direct API body template: %s", post_data[:300])
    else:
        _api_post_template = None

    logger.info("Direct API endpoint saved: %s %s", _api_method, _api_url[:100])


async def try_direct_query(plate: str) -> Optional[bytes]:
    """
    Intenta obtener el certificado vehicular vía llamada HTTP directa.
    Retorna bytes listos para OCR, o None si la llamada no es posible/falla.
    """
    if not _api_url:
        return None

    url = _build_url_for_plate(plate)
    if not url:
        return None

    body = _build_body_for_plate(plate)
    headers = {**_api_headers, "X-IBM-Client-Id": _IBM_CLIENT_ID}

    try:
        async with httpx.AsyncClient(timeout=10.0, follow_redirects=True) as client:
            if _api_method == "POST":
                resp = await client.post(url, content=body, headers=headers)
            else:
                resp = await client.get(url, headers=headers)

            logger.info("Direct API: HTTP %d — %d bytes", resp.status_code, len(resp.content))

            if resp.status_code == 200 and len(resp.content) > 500:
                return resp.content

            # 4xx/5xx — registrar para diagnóstico
            logger.warning("Direct API rejected: %d — %s", resp.status_code, resp.text[:200])
    except httpx.TimeoutException:
        logger.warning("Direct API timeout")
    except Exception as e:
        logger.debug("Direct API error: %s", e)

    return None


def _build_url_for_plate(plate: str) -> Optional[str]:
    """Retorna la URL para la consulta. Para POST la placa va en el body, no en la URL."""
    if not _api_url:
        return None

    # POST: placa en body — URL sin modificar
    if _api_method == "POST":
        return _api_url

    # GET: intentar reemplazar segmento path con la placa
    segments = _api_url.split("?")[0].rstrip("/").split("/")
    for i in range(len(segments) - 1, max(len(segments) - 4, -1), -1):
        seg = segments[i]
        if re.match(r"^[A-Z0-9]{5,8}$", seg.upper()):
            segments[i] = plate
            new_path = "/".join(segments)
            qs = _api_url.split("?", 1)[1] if "?" in _api_url else ""
            return f"{new_path}?{qs}" if qs else new_path

    if re.search(r"[?&](placa|plate|num)=", _api_url, re.I):
        return re.sub(r"(?i)([?&](placa|plate|num)=)[^&]*", rf"\g<1>{plate}", _api_url)

    logger.debug("Cannot derive plate URL from: %s", _api_url[:80])
    return None


def _build_body_for_plate(plate: str) -> Optional[bytes]:
    if not _api_post_template:
        return None

    body = _api_post_template

    # Sustituir placa
    body = re.sub(
        r'("(?:placa|plate|num_placa|numeroPlaca)"\s*:\s*")[^"]*(")',
        rf'\g<1>{plate}\g<2>',
        body,
        flags=re.I,
    )

    # Nullificar token Turnstile (single-use — reusarlo da 401/403)
    body = re.sub(
        r'("(?:cf[-_]?turnstile[-_]?token|captcha[-_]?token|token[-_]?cf|turnstile)"\s*:\s*")[^"]*(")',
        r'\g<1>\g<2>',
        body,
        flags=re.I,
    )

    return body.encode()
