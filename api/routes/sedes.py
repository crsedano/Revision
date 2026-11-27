from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from api.dependencies import get_current_user, require_admin
from db.database import get_db
from db.models import Sede, User
from db.schemas import SedeIn, SedeOut

router = APIRouter(prefix="/api/sedes", tags=["sedes"])


@router.get("", response_model=list[SedeOut])
def list_sedes(
    include_inactive: bool = False,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    q = db.query(Sede)
    if not include_inactive:
        q = q.filter(Sede.activo == True)
    return [SedeOut.model_validate(s) for s in q.order_by(Sede.nombre).all()]


@router.post("", response_model=SedeOut, status_code=201)
def create_sede(
    data: SedeIn,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    sede = Sede(**data.model_dump())
    db.add(sede)
    db.commit()
    db.refresh(sede)
    return SedeOut.model_validate(sede)


@router.put("/{sede_id}", response_model=SedeOut)
def update_sede(
    sede_id: int,
    data: SedeIn,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    sede = db.query(Sede).filter(Sede.id == sede_id).first()
    if not sede:
        raise HTTPException(404, "Sede no encontrada")
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(sede, field, value)
    db.commit()
    db.refresh(sede)
    return SedeOut.model_validate(sede)


@router.delete("/{sede_id}", status_code=204)
def deactivate_sede(
    sede_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    sede = db.query(Sede).filter(Sede.id == sede_id).first()
    if not sede:
        raise HTTPException(404, "Sede no encontrada")
    cert_count = len([c for c in sede.certificates])
    if cert_count > 0:
        # Soft delete: only deactivate, preserve data integrity
        sede.activo = False
        db.commit()
    else:
        db.delete(sede)
        db.commit()
