from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from api.dependencies import get_current_user, require_admin
from db.database import get_db
from db.models import Empresa, User
from db.schemas import EmpresaIn, EmpresaOut

router = APIRouter(prefix="/api/empresa", tags=["empresa"])


@router.get("", response_model=EmpresaOut)
def get_empresa(db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    emp = db.query(Empresa).first()
    if not emp:
        raise HTTPException(404, "Configuración de empresa no encontrada")
    return EmpresaOut.model_validate(emp)


@router.put("", response_model=EmpresaOut)
def update_empresa(
    data: EmpresaIn,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    emp = db.query(Empresa).first()
    if not emp:
        emp = Empresa()
        db.add(emp)
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(emp, field, value)
    db.commit()
    db.refresh(emp)
    return EmpresaOut.model_validate(emp)
