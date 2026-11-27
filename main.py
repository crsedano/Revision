"""
RTV Centro Peru — Sistema de Certificados GLP
Entry point: uvicorn main:app --reload
"""
import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded
import os

from config import settings
from db.database import init_db
from db.models import User, UserRole
from api.dependencies import hash_password
from api.routes import auth, vehicles, certificates, users, dashboard, catalog, empresa, sedes

logging.basicConfig(
    level=logging.DEBUG if settings.debug else logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)

limiter = Limiter(key_func=get_remote_address)

app = FastAPI(
    title="RTV Centro Peru — Certificados GLP",
    version="1.0.0",
    docs_url=None,
    redoc_url=None,
    openapi_url=None,
)

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

auth.limiter = limiter

app.include_router(auth.router)
app.include_router(vehicles.router)
app.include_router(certificates.router)
app.include_router(users.router)
app.include_router(dashboard.router)
app.include_router(catalog.router)
app.include_router(empresa.router)
app.include_router(sedes.router)


@app.on_event("startup")
async def startup():
    init_db()
    _seed_admin()
    _seed_catalog()
    _seed_empresa()
    _seed_sede()
    # Pre-calentar SUNARP en background: primera búsqueda llega a ~3s en lugar de ~30s
    import asyncio
    from scraper.browser import _prewarm_sunarp
    asyncio.create_task(_prewarm_sunarp())


def _seed_admin():
    from db.database import SessionLocal
    db = SessionLocal()
    try:
        if db.query(User).count() == 0:
            admin = User(
                username="admin",
                email="admin@rtvcentro.pe",
                full_name="Administrador",
                hashed_password=hash_password("admin1234"),
                role=UserRole.admin,
            )
            db.add(admin)
            db.commit()
            logging.getLogger(__name__).warning(
                "Admin por defecto creado: admin / admin1234 — ¡Cambia la contraseña!"
            )
    finally:
        db.close()


def _seed_catalog():
    from db.seed_catalog import run as seed_run
    seed_run()


def _seed_empresa():
    from db.database import SessionLocal
    from db.models import Empresa
    db = SessionLocal()
    try:
        if db.query(Empresa).count() == 0:
            emp = Empresa(
                razon_social="RTV CENTRO PERU S.A.C.",
                ruc="",
                direccion="",
                telefono="",
                email="",
                resolucion_directorial="",
            )
            db.add(emp)
            db.commit()
            logging.getLogger(__name__).info("Empresa por defecto creada — configure en Configuración.")
    finally:
        db.close()


def _seed_sede():
    from db.database import SessionLocal
    from db.models import Sede
    db = SessionLocal()
    try:
        if db.query(Sede).count() == 0:
            sede = Sede(
                nombre="Sede Principal",
                ciudad="Lima",
                activo=True,
            )
            db.add(sede)
            db.commit()
            logging.getLogger(__name__).info("Sede principal creada por defecto.")
    finally:
        db.close()


# Servir frontend React (build)
_frontend_dist = os.path.join(os.path.dirname(__file__), "frontend", "dist")
if os.path.isdir(_frontend_dist):
    app.mount("/assets", StaticFiles(directory=os.path.join(_frontend_dist, "assets")), name="assets")

    @app.get("/{full_path:path}", include_in_schema=False)
    def serve_spa(full_path: str):
        index = os.path.join(_frontend_dist, "index.html")
        return FileResponse(index)


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host=settings.host, port=settings.port, reload=settings.debug)
