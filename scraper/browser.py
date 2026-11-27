"""
Playwright automation for SUNARP consulta vehicular.

Estrategia de velocidad:
  - Pool de 2 páginas pre-calentadas: primera búsqueda llega en ~3-5s.
  - Cookies Cloudflare persistidas en disco: Turnstile se omite en sesiones
    subsiguientes una vez que el navegador está "trusted".
  - Polling cada 200ms (antes 500ms/1000ms).
  - Pre-warm continuo: el pool se repone en background automáticamente.
"""
import asyncio
import base64
import json
import logging
import os
import random
import sys
from typing import Optional

import httpx
from camoufox.async_api import AsyncCamoufox
from playwright.async_api import Page, Response, BrowserContext, Error as PlaywrightError

from config import settings

_FLARESOLVERR_URL = "http://flaresolverr:8191/v1"

logger = logging.getLogger(__name__)

_CF_STORAGE_FILE = "/tmp/cf_storage_state.json"

_PLATE_SELECTORS = [
    "input[formcontrolname*='placa' i]",
    "input[placeholder*='placa' i]",
    "input[name*='placa' i]",
    "input[id*='placa' i]",
    "input.ant-input",
    "input[type='text']",
]

_SUBMIT_SELECTORS = [
    "button.ant-btn-primary",
    "button[type='submit']",
    "button:has-text('Realizar Búsqueda')",
    "button:has-text('Consultar')",
    "button:has-text('Buscar')",
]

# ── Persistent browser ────────────────────────────────────────────────────────
_browser_lock = asyncio.Lock()
_browser_ctx: Optional[AsyncCamoufox] = None
_browser_obj = None


def _headless() -> bool | str:
    v = settings.browser_headless.strip().lower()
    if v == "virtual":
        return "virtual"
    if v in ("false", "0", "no"):
        return False
    return True


async def _get_browser():
    global _browser_ctx, _browser_obj
    async with _browser_lock:
        if _browser_obj is not None:
            try:
                if _browser_obj.is_connected():
                    return _browser_obj
            except Exception:
                pass
        if _browser_ctx is not None:
            try:
                await _browser_ctx.__aexit__(None, None, None)
            except Exception:
                pass
        _os = "linux" if sys.platform.startswith("linux") else "windows"
        _browser_ctx = AsyncCamoufox(headless=_headless(), geoip=True, os=_os)
        _browser_obj = await _browser_ctx.__aenter__()
        logger.info("Browser launched (persistent, os=%s)", _os)
        return _browser_obj


async def _invalidate_browser():
    global _browser_ctx, _browser_obj
    async with _browser_lock:
        if _browser_ctx:
            try:
                await _browser_ctx.__aexit__(None, None, None)
            except Exception:
                pass
        _browser_ctx = None
        _browser_obj = None


# ── Cookie persistence ────────────────────────────────────────────────────────

async def _save_cf_cookies(context: BrowserContext) -> None:
    try:
        state = await context.storage_state()
        # Solo guardar si tiene cookies de Cloudflare
        cf_cookies = [c for c in state.get("cookies", []) if "cloudflare" in c.get("domain", "").lower() or "cf_" in c.get("name", "")]
        if cf_cookies or state.get("cookies"):
            with open(_CF_STORAGE_FILE, "w") as f:
                json.dump(state, f)
            logger.info("CF cookies saved (%d cookies)", len(state.get("cookies", [])))
    except Exception as e:
        logger.debug("Cookie save failed: %s", e)


async def _get_flaresolverr_cookies() -> list[dict]:
    """Llama a FlareSolverr para resolver el challenge Cloudflare y obtener cookies."""
    try:
        async with httpx.AsyncClient(timeout=90.0) as client:
            resp = await client.post(
                _FLARESOLVERR_URL,
                json={
                    "cmd": "request.get",
                    "url": settings.sunarp_url,
                    "maxTimeout": 60000,
                },
            )
            if resp.status_code == 200:
                data = resp.json()
                if data.get("status") == "ok":
                    cookies = data.get("solution", {}).get("cookies", [])
                    logger.info("FlareSolverr: %d cookies obtained", len(cookies))
                    return cookies
                logger.warning("FlareSolverr status: %s — %s", data.get("status"), data.get("message", "")[:200])
    except Exception as e:
        logger.warning("FlareSolverr unreachable: %s", e)
    return []


def _fs_cookies_to_playwright(cookies: list[dict]) -> list[dict]:
    """Convierte cookies de FlareSolverr al formato de Playwright."""
    result = []
    for c in cookies:
        entry: dict = {
            "name": c.get("name", ""),
            "value": c.get("value", ""),
            "domain": c.get("domain", ""),
            "path": c.get("path", "/"),
            "httpOnly": c.get("httpOnly", False),
            "secure": c.get("secure", False),
        }
        if c.get("sameSite"):
            entry["sameSite"] = c["sameSite"]
        result.append(entry)
    return result


async def _new_context_with_cookies() -> BrowserContext:
    browser = await _get_browser()

    # 1. Intentar cookies guardadas en disco (más rápido)
    if os.path.exists(_CF_STORAGE_FILE):
        try:
            ctx = await browser.new_context(storage_state=_CF_STORAGE_FILE)
            logger.info("Context created with saved CF cookies")
            return ctx
        except Exception as e:
            logger.debug("Failed to load saved cookies: %s", e)

    # 2. Pedir cookies frescas a FlareSolverr
    fs_cookies = await _get_flaresolverr_cookies()
    ctx = await browser.new_context()
    if fs_cookies:
        try:
            pw_cookies = _fs_cookies_to_playwright(fs_cookies)
            await ctx.add_cookies(pw_cookies)
            logger.info("FlareSolverr cookies injected into context")
        except Exception as e:
            logger.warning("Cookie injection failed: %s", e)

    return ctx


# ── Pre-warm pool ─────────────────────────────────────────────────────────────
_PREWARM_POOL_SIZE = 2
_PREWARM_MAX_AGE = 240.0   # 4 min — Turnstile token TTL ~300s

_prewarm_lock = asyncio.Lock()
_prewarm_pool: list[tuple[Page, float]] = []   # (page, timestamp)
_prewarm_running = 0                           # tasks currently pre-warming


async def _get_prewarm_page() -> Optional[Page]:
    global _prewarm_pool
    async with _prewarm_lock:
        now = asyncio.get_event_loop().time()
        # Descartar expiradas
        fresh = [(p, ts) for p, ts in _prewarm_pool if now - ts <= _PREWARM_MAX_AGE]
        expired = [(p, ts) for p, ts in _prewarm_pool if now - ts > _PREWARM_MAX_AGE]
        for page, _ in expired:
            try:
                await page.close()
            except Exception:
                pass
        _prewarm_pool = fresh
        if not _prewarm_pool:
            return None
        page, ts = _prewarm_pool.pop(0)
        logger.info("Pre-warm consumed (age=%.0fs, pool=%d left)", now - ts, len(_prewarm_pool))
        return page


async def _prewarm_sunarp() -> None:
    """Background: navegar SUNARP + resolver Turnstile, añadir al pool."""
    global _prewarm_running

    async with _prewarm_lock:
        pool_size = len(_prewarm_pool)
        if pool_size + _prewarm_running >= _PREWARM_POOL_SIZE:
            return
        _prewarm_running += 1

    logger.info("Pre-warm: starting (pool=%d)", len(_prewarm_pool))
    try:
        context = await _new_context_with_cookies()
        page = await context.new_page()

        await page.goto(settings.sunarp_url, wait_until="domcontentloaded", timeout=30000)
        await page.wait_for_timeout(2000)

        # Disparar carga lazy de Turnstile con placa dummy
        try:
            input_el = await _find_element_optional(page, _PLATE_SELECTORS)
            if input_el:
                await input_el.click()
                await page.wait_for_timeout(200)
                await input_el.fill("ABC123")
                await page.wait_for_timeout(300)
        except Exception:
            pass

        resolved = await _wait_for_turnstile(page)
        if resolved:
            await _save_cf_cookies(context)

        async with _prewarm_lock:
            if resolved:
                _prewarm_pool.append((page, asyncio.get_event_loop().time()))
                logger.info("Pre-warm: ready (pool=%d)", len(_prewarm_pool))
            else:
                try:
                    await page.close()
                    await context.close()
                except Exception:
                    pass
                logger.warning("Pre-warm: Turnstile not resolved")
    except Exception as e:
        logger.warning("Pre-warm failed: %s", e)
    finally:
        async with _prewarm_lock:
            _prewarm_running -= 1


def _schedule_prewarm(n: int = 1) -> None:
    """Agenda N pre-warms en background."""
    for _ in range(n):
        asyncio.create_task(_prewarm_sunarp())


# ── API request cache ─────────────────────────────────────────────────────────
_last_api_request: dict = {}


def _save_api_request(captured_req: list[dict]) -> None:
    if not captured_req:
        return
    _last_api_request.update(captured_req[0])
    try:
        from scraper.sunarp_direct import update_from_browser
        r = captured_req[0]
        update_from_browser(r["url"], r["method"], r["headers"], r.get("post_data"))
    except Exception:
        pass


# ── Public entry point ────────────────────────────────────────────────────────

async def scrape_plate(plate: str) -> bytes:
    plate = plate.upper().strip()
    logger.info("Scraping plate: %s", plate)

    for attempt in range(1, settings.scraper_max_retries + 1):
        try:
            return await _run_scrape(plate)
        except Exception as exc:
            logger.warning("Attempt %d/%d failed: %s", attempt, settings.scraper_max_retries, exc)
            await _invalidate_browser()
            if attempt == settings.scraper_max_retries:
                raise
            await asyncio.sleep(2)

    raise RuntimeError("All retry attempts exhausted")


# ── Core scrape ───────────────────────────────────────────────────────────────

async def _run_scrape(plate: str) -> bytes:
    captured_api: list[bytes] = []
    captured_req: list[dict] = []

    # ── Ruta rápida: página pre-calentada ────────────────────────────────────
    page = await _get_prewarm_page()
    if page:
        try:
            await _setup_network_intercept(page, captured_api, captured_req)
            logger.info("Fast path: using pre-warmed page")
            await _fill_plate(page, plate)
            await _submit(page)
            result = await _capture_result(page, captured_api)
            _save_api_request(captured_req)
            context = page.context
            await _save_cf_cookies(context)
            try:
                await page.close()
                await context.close()
            except Exception:
                pass
            # Reponer pool
            needed = _PREWARM_POOL_SIZE - len(_prewarm_pool)
            _schedule_prewarm(max(1, needed))
            return result
        except Exception as exc:
            logger.warning("Pre-warmed page failed (%s) — full scrape fallback", exc)
            try:
                await page.close()
            except Exception:
                pass
            captured_api.clear()
            captured_req.clear()

    # ── Ruta sin Turnstile: submit inmediato (si el backend no valida el token) ──
    context = await _new_context_with_cookies()
    page = await context.new_page()
    await _setup_network_intercept(page, captured_api, captured_req)
    try:
        await _navigate(page)
        await _fill_plate(page, plate)
        await _submit(page)
        result = await _capture_result_quick(page, captured_api, timeout_ms=10000)
        if result:
            logger.info("Submit-without-Turnstile succeeded!")
            _save_api_request(captured_req)
            await _save_cf_cookies(context)
            _schedule_prewarm(max(1, _PREWARM_POOL_SIZE - len(_prewarm_pool)))
            return result
        logger.info("No result without Turnstile — falling back to full Turnstile flow")
    except Exception as e:
        logger.debug("Submit-without-Turnstile failed: %s", e)
    finally:
        try:
            await page.close()
            await context.close()
        except Exception:
            pass

    captured_api.clear()
    captured_req.clear()

    # ── Ruta completa: navegar + resolver Turnstile ───────────────────────────
    context = await _new_context_with_cookies()
    page = await context.new_page()
    await _setup_network_intercept(page, captured_api, captured_req)
    try:
        await _navigate(page)
        await _fill_plate(page, plate)
        resolved = await _wait_for_turnstile(page)
        if not resolved:
            raise RuntimeError("Turnstile no resuelto: captcha no auto-resuelto")
        await _submit(page)
        result = await _capture_result(page, captured_api)
        _save_api_request(captured_req)
        await _save_cf_cookies(context)
        _schedule_prewarm(max(1, _PREWARM_POOL_SIZE - len(_prewarm_pool)))
        return result
    except Exception:
        await _invalidate_browser()
        raise
    finally:
        try:
            await page.close()
            await context.close()
        except Exception:
            pass


# ── Network interception ──────────────────────────────────────────────────────

async def _setup_network_intercept(
    page: Page,
    captured: list[bytes],
    req_capture: list[dict],
) -> None:
    async def on_response(response: Response) -> None:
        if "multiservicio-consvehicular" not in response.url:
            return
        if captured:
            return
        try:
            body = await response.body()
            if body and len(body) > 500:
                captured.append(body)
                req = response.request
                req_capture.append({
                    "url": response.url,
                    "method": req.method,
                    "headers": dict(req.headers),
                    "post_data": req.post_data,
                })
                logger.info("API captured: %d bytes — %s", len(body), response.url[:120])
        except Exception:
            pass

    page.on("response", on_response)


# ── Page actions ──────────────────────────────────────────────────────────────

async def _navigate(page: Page) -> None:
    logger.debug("Navigating to SUNARP")
    await page.goto(settings.sunarp_url, wait_until="domcontentloaded", timeout=30000)
    await page.wait_for_timeout(2000)


async def _fill_plate(page: Page, plate: str) -> None:
    input_el = await _find_element(page, _PLATE_SELECTORS, "plate input")
    await input_el.click()
    await page.wait_for_timeout(150)
    await input_el.fill("")
    await input_el.type(plate, delay=40)
    logger.debug("Plate filled: %s", plate)


async def _wait_for_turnstile(page: Page) -> bool:
    """Espera resolución automática de Turnstile. Retorna True si token obtenido."""
    logger.debug("Waiting for Turnstile iframe...")
    await page.wait_for_timeout(800)

    # Buscar iframe Turnstile
    deadline = 15000
    poll = 300
    elapsed = 0
    turnstile_frame = None
    while elapsed < deadline:
        for frame in page.frames:
            if "challenges.cloudflare.com" in frame.url:
                turnstile_frame = frame
                break
        if turnstile_frame:
            break
        await page.wait_for_timeout(poll)
        elapsed += poll

    if not turnstile_frame:
        logger.warning("Turnstile iframe not found — proceeding without token")
        return True

    logger.info("Turnstile frame found: %s", turnstile_frame.url[:80])

    # Esperar auto-resolución
    token = await _poll_for_token(page, timeout_ms=20000)
    if token:
        logger.info("Turnstile auto-resolved (token len=%d)", len(token))
        return True

    # Click manual en el widget
    logger.debug("Token not auto-generated, attempting click")
    await _try_click_turnstile(page)

    token = await _poll_for_token(page, timeout_ms=20000)
    if token:
        logger.info("Turnstile resolved after click (token len=%d)", len(token))
        return True

    logger.warning("Turnstile not resolved")
    await _save_debug_screenshot(page, "debug_turnstile.png")
    return False


async def _poll_for_token(page: Page, timeout_ms: int) -> Optional[str]:
    poll = 200
    elapsed = 0
    while elapsed < timeout_ms:
        token = await page.evaluate(
            """() => {
                const el = document.querySelector('input[id^="cf-chl-widget"][id$="_response"]');
                if (el && el.value && el.value.length > 10) return el.value;
                const all = document.querySelectorAll('input[name="cf-turnstile-response"]');
                for (const inp of all) {
                    if (inp.value && inp.value.length > 10) return inp.value;
                }
                return null;
            }"""
        )
        if token:
            return token
        await page.wait_for_timeout(poll)
        elapsed += poll
    return None


async def _try_click_turnstile(page: Page) -> None:
    async def _human_click(x: float, y: float) -> None:
        cx = x - 80 + random.uniform(-20, 20)
        cy = y - 30 + random.uniform(-10, 10)
        await page.mouse.move(cx, cy)
        await page.wait_for_timeout(random.randint(80, 200))
        await page.mouse.move(x + random.uniform(-3, 3), y + random.uniform(-3, 3))
        await page.wait_for_timeout(random.randint(40, 100))
        await page.mouse.click(x, y)

    iframe_selectors = [
        "iframe[src*='challenges.cloudflare.com']",
        "iframe[src*='cloudflare.com/cdn-cgi/challenge-platform']",
        "iframe[title*='Widget containing a Cloudflare']",
    ]
    iframe_el = None
    for sel in iframe_selectors:
        try:
            iframe_el = await page.query_selector(sel)
            if iframe_el:
                break
        except Exception:
            pass

    if iframe_el:
        # Click usando coordenadas absolutas (iframe bbox + elemento interno bbox)
        try:
            fl = page.frame_locator(iframe_selectors[0])
            for sel in [".ctp-checkbox-label", ".cb-lb", "input[type='checkbox']", "label", "body"]:
                try:
                    loc = fl.locator(sel)
                    inner_bbox = await loc.bounding_box(timeout=3000)
                    if inner_bbox:
                        abs_bbox = await iframe_el.bounding_box()
                        if abs_bbox:
                            tx = abs_bbox["x"] + inner_bbox["x"] + inner_bbox["width"] / 2
                            ty = abs_bbox["y"] + inner_bbox["y"] + inner_bbox["height"] / 2
                            await _human_click(tx, ty)
                            logger.info("Turnstile human click via %s", sel)
                            await page.wait_for_timeout(4000)
                            return
                except Exception:
                    pass
        except Exception:
            pass

        # Fallback: click centro del iframe
        try:
            bbox = await iframe_el.bounding_box()
            if bbox:
                await _human_click(
                    bbox["x"] + bbox["width"] / 2,
                    bbox["y"] + bbox["height"] / 2,
                )
                logger.info("Turnstile iframe center click")
                await page.wait_for_timeout(4000)
                return
        except Exception as e:
            logger.debug("Iframe center click: %s", e)

    # Fallback: .cf-turnstile container
    try:
        cf_div = await page.query_selector(".cf-turnstile")
        if cf_div:
            bbox = await cf_div.bounding_box()
            if bbox:
                await _human_click(
                    bbox["x"] + bbox["width"] / 2,
                    bbox["y"] + bbox["height"] / 2,
                )
                logger.info("Turnstile .cf-turnstile bbox click")
                await page.wait_for_timeout(4000)
    except Exception as e:
        logger.debug("Bbox click: %s", e)


async def _submit(page: Page) -> None:
    btn = await _find_element(page, _SUBMIT_SELECTORS, "submit button")
    await btn.click()
    logger.info("Form submitted")
    await page.wait_for_timeout(300)


# ── Result capture ────────────────────────────────────────────────────────────

async def _capture_result_quick(page: Page, captured_api: list[bytes], timeout_ms: int = 10000) -> Optional[bytes]:
    """Intento rápido: retorna None si no hay datos en timeout_ms."""
    iterations = timeout_ms // 200
    for _ in range(iterations):
        result = _try_api_data(captured_api)
        if result:
            return result
        await page.wait_for_timeout(200)
    return None


async def _capture_result(page: Page, captured_api: list[bytes]) -> bytes:
    logger.info("Waiting for result...")
    # Poll cada 200ms hasta 25s
    for _ in range(125):
        result = _try_api_data(captured_api)
        if result:
            return result
        await page.wait_for_timeout(200)

    logger.warning("No API data after 25s — falling back to screenshot")
    return await _screenshot_result_area(page)


def _try_api_data(captured_api: list[bytes]) -> Optional[bytes]:
    for data in captured_api:
        if data[:1] in (b"{", b"["):
            img = _extract_image_from_json(data)
            if img:
                logger.info("Image from API JSON: %d bytes", len(img))
                return img
        elif data[:4] in (b"\x89PNG", b"\xff\xd8\xff", b"GIF8"):
            logger.info("Image from API (raw): %d bytes", len(data))
            return data
    return None


async def _screenshot_result_area(page: Page) -> bytes:
    await page.evaluate("window.scrollTo(0, document.body.scrollHeight / 3)")
    await page.wait_for_timeout(400)

    result_el = await _find_element_optional(page, [
        "nz-table", ".ant-table-wrapper", ".ant-card-body:last-of-type",
        "nz-card:last-of-type", "[class*='resultado']", "[class*='tive']",
    ])

    if result_el:
        bbox = await result_el.bounding_box()
        if bbox and bbox["width"] > 100 and bbox["height"] > 50:
            shot = await result_el.screenshot()
            if len(shot) > 10000:
                logger.info("Result element screenshot: %d bytes", len(shot))
                return shot

    shot = await page.screenshot(full_page=True)
    logger.info("Full page screenshot: %d bytes", len(shot))
    return shot


# ── JSON / image helpers ──────────────────────────────────────────────────────

def _extract_image_from_json(data: bytes) -> Optional[bytes]:
    try:
        obj = json.loads(data)
        return _find_b64_image(obj)
    except Exception:
        return None


def _find_b64_image(obj, depth: int = 0) -> Optional[bytes]:
    if depth > 5:
        return None
    if isinstance(obj, str) and len(obj) > 500:
        try:
            decoded = base64.b64decode(obj)
            if decoded[:4] in (b"\x89PNG", b"\xff\xd8\xff", b"GIF8"):
                return decoded
        except Exception:
            pass
    elif isinstance(obj, dict):
        for v in obj.values():
            r = _find_b64_image(v, depth + 1)
            if r:
                return r
    elif isinstance(obj, list):
        for item in obj:
            r = _find_b64_image(item, depth + 1)
            if r:
                return r
    return None


async def _save_debug_screenshot(page: Page, filename: str = "debug_state.png") -> None:
    try:
        shot = await page.screenshot(full_page=True)
        with open(filename, "wb") as f:
            f.write(shot)
        logger.info("Debug screenshot: %s", filename)
    except Exception:
        pass


async def _find_element(page: Page, selectors: list[str], label: str):
    for sel in selectors:
        try:
            el = await page.wait_for_selector(sel, timeout=5000)
            if el:
                return el
        except PlaywrightError:
            continue
    await _save_debug_screenshot(page)
    raise ValueError(f"Element '{label}' not found. Selectors: {selectors}")


async def _find_element_optional(page: Page, selectors: list[str]):
    for sel in selectors:
        try:
            el = await page.query_selector(sel)
            if el:
                return el
        except PlaywrightError:
            continue
    return None
