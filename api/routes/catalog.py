from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload

from api.dependencies import get_current_user, require_admin
from db.database import get_db
from db.models import User, VehicleMarca, VehicleModelo, VehicleVersion
from db.schemas import MarcaIn, MarcaOut, MarcaFlat, ModeloIn, ModeloOut, ModeloFlat, VersionIn, VersionOut

router = APIRouter(prefix="/api/catalog", tags=["catalog"])


# ── Marcas ────────────────────────────────────────────────────────────────────

@router.get("/marcas", response_model=list[MarcaOut])
def list_marcas(only_active: bool = True, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    q = db.query(VehicleMarca).options(joinedload(VehicleMarca.modelos))
    if only_active:
        q = q.filter(VehicleMarca.activo == True)
    return q.order_by(VehicleMarca.nombre).all()


@router.post("/marcas", response_model=MarcaOut, status_code=201)
def create_marca(data: MarcaIn, db: Session = Depends(get_db), _: User = Depends(require_admin)):
    nombre = data.nombre.upper().strip()
    if db.query(VehicleMarca).filter(VehicleMarca.nombre == nombre).first():
        raise HTTPException(409, f"La marca '{nombre}' ya existe")
    m = VehicleMarca(nombre=nombre, pais_origen=data.pais_origen, activo=data.activo)
    db.add(m)
    db.commit()
    db.refresh(m)
    return db.query(VehicleMarca).options(joinedload(VehicleMarca.modelos)).filter(VehicleMarca.id == m.id).first()


@router.put("/marcas/{marca_id}", response_model=MarcaOut)
def update_marca(marca_id: int, data: MarcaIn, db: Session = Depends(get_db), _: User = Depends(require_admin)):
    m = db.query(VehicleMarca).filter(VehicleMarca.id == marca_id).first()
    if not m:
        raise HTTPException(404, "Marca no encontrada")
    m.nombre = data.nombre.upper().strip()
    m.pais_origen = data.pais_origen
    m.activo = data.activo
    db.commit()
    db.refresh(m)
    return db.query(VehicleMarca).options(joinedload(VehicleMarca.modelos)).filter(VehicleMarca.id == m.id).first()


@router.delete("/marcas/{marca_id}", status_code=204)
def delete_marca(marca_id: int, db: Session = Depends(get_db), _: User = Depends(require_admin)):
    m = db.query(VehicleMarca).filter(VehicleMarca.id == marca_id).first()
    if not m:
        raise HTTPException(404, "Marca no encontrada")
    db.delete(m)
    db.commit()


# ── Modelos ───────────────────────────────────────────────────────────────────

@router.get("/marcas/{marca_id}/modelos", response_model=list[ModeloOut])
def list_modelos(marca_id: int, only_active: bool = True, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    q = db.query(VehicleModelo).options(joinedload(VehicleModelo.versiones)).filter(VehicleModelo.marca_id == marca_id)
    if only_active:
        q = q.filter(VehicleModelo.activo == True)
    return q.order_by(VehicleModelo.nombre).all()


@router.post("/marcas/{marca_id}/modelos", response_model=ModeloOut, status_code=201)
def create_modelo(marca_id: int, data: ModeloIn, db: Session = Depends(get_db), _: User = Depends(require_admin)):
    if not db.query(VehicleMarca).filter(VehicleMarca.id == marca_id).first():
        raise HTTPException(404, "Marca no encontrada")
    nombre = data.nombre.upper().strip()
    if db.query(VehicleModelo).filter(VehicleModelo.marca_id == marca_id, VehicleModelo.nombre == nombre).first():
        raise HTTPException(409, f"El modelo '{nombre}' ya existe en esta marca")
    mod = VehicleModelo(marca_id=marca_id, nombre=nombre, categoria=data.categoria, activo=data.activo)
    db.add(mod)
    db.commit()
    db.refresh(mod)
    return db.query(VehicleModelo).options(joinedload(VehicleModelo.versiones)).filter(VehicleModelo.id == mod.id).first()


@router.put("/modelos/{modelo_id}", response_model=ModeloOut)
def update_modelo(modelo_id: int, data: ModeloIn, db: Session = Depends(get_db), _: User = Depends(require_admin)):
    mod = db.query(VehicleModelo).filter(VehicleModelo.id == modelo_id).first()
    if not mod:
        raise HTTPException(404, "Modelo no encontrado")
    mod.nombre = data.nombre.upper().strip()
    mod.categoria = data.categoria
    mod.activo = data.activo
    db.commit()
    db.refresh(mod)
    return db.query(VehicleModelo).options(joinedload(VehicleModelo.versiones)).filter(VehicleModelo.id == mod.id).first()


@router.delete("/modelos/{modelo_id}", status_code=204)
def delete_modelo(modelo_id: int, db: Session = Depends(get_db), _: User = Depends(require_admin)):
    mod = db.query(VehicleModelo).filter(VehicleModelo.id == modelo_id).first()
    if not mod:
        raise HTTPException(404, "Modelo no encontrado")
    db.delete(mod)
    db.commit()


# ── Versiones ─────────────────────────────────────────────────────────────────

@router.get("/modelos/{modelo_id}/versiones", response_model=list[VersionOut])
def list_versiones(modelo_id: int, only_active: bool = True, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    q = db.query(VehicleVersion).filter(VehicleVersion.modelo_id == modelo_id)
    if only_active:
        q = q.filter(VehicleVersion.activo == True)
    return q.order_by(VehicleVersion.nombre).all()


@router.post("/modelos/{modelo_id}/versiones", response_model=VersionOut, status_code=201)
def create_version(modelo_id: int, data: VersionIn, db: Session = Depends(get_db), _: User = Depends(require_admin)):
    if not db.query(VehicleModelo).filter(VehicleModelo.id == modelo_id).first():
        raise HTTPException(404, "Modelo no encontrado")
    v = VehicleVersion(modelo_id=modelo_id, **data.model_dump())
    db.add(v)
    db.commit()
    db.refresh(v)
    return v


@router.put("/versiones/{version_id}", response_model=VersionOut)
def update_version(version_id: int, data: VersionIn, db: Session = Depends(get_db), _: User = Depends(require_admin)):
    v = db.query(VehicleVersion).filter(VehicleVersion.id == version_id).first()
    if not v:
        raise HTTPException(404, "Versión no encontrada")
    for f, val in data.model_dump().items():
        setattr(v, f, val)
    db.commit()
    db.refresh(v)
    return v


@router.delete("/versiones/{version_id}", status_code=204)
def delete_version(version_id: int, db: Session = Depends(get_db), _: User = Depends(require_admin)):
    v = db.query(VehicleVersion).filter(VehicleVersion.id == version_id).first()
    if not v:
        raise HTTPException(404, "Versión no encontrada")
    db.delete(v)
    db.commit()
