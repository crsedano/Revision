import math
from datetime import date
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import Response
from sqlalchemy.orm import Session

from api.dependencies import get_current_user, require_admin
from db.database import get_db
from db.models import User
from db.schemas import (
    CertificateCreate, CertificateUpdate, CertificateOut,
    PaginatedCertificates,
)
from services.certificate_service import (
    get_certificate, get_certificates,
    create_certificate, update_certificate,
    issue_certificate, revoke_certificate,
    audit_sequence,
)
from services.pdf_service import generate_certificate_pdf
from services.excel_service import generate_informe_excel

router = APIRouter(prefix="/api/certificates", tags=["certificates"])


@router.get("/export/excel")
def export_excel(
    fecha_desde: Optional[date] = Query(None),
    fecha_hasta: Optional[date] = Query(None),
    sede_id:     Optional[int]  = Query(None),
    tipo:        Optional[str]  = Query(None),
    status:      Optional[str]  = Query(None),
    mes_label:   Optional[str]  = Query(None),
    db: Session = Depends(get_db),
    _:  User    = Depends(get_current_user),
):
    data = generate_informe_excel(db, fecha_desde, fecha_hasta, sede_id, tipo, status, mes_label)
    filename = f"informe_glp_{fecha_desde or 'todos'}.xlsx"
    return Response(
        content=data,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.get("/sequence-audit")
def sequence_audit_endpoint(
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    return audit_sequence(db)


@router.get("", response_model=PaginatedCertificates)
def list_certificates(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    search: str = Query(""),
    status: str = Query(""),
    sede_id: int = Query(0),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    items, total = get_certificates(
        db, page, page_size, search, status or None, sede_id or None
    )
    return PaginatedCertificates(
        items=[CertificateOut.model_validate(c) for c in items],
        total=total, page=page, page_size=page_size,
        pages=math.ceil(total / page_size) if total else 1,
    )


@router.post("", response_model=CertificateOut, status_code=201)
def create_cert(
    data: CertificateCreate,
    db: Session = Depends(get_db),
    current: User = Depends(get_current_user),
):
    from db.models import UserRole
    if current.role != UserRole.admin and data.sede_id is not None:
        allowed = {s.id for s in current.sedes}
        if allowed and data.sede_id not in allowed:
            raise HTTPException(403, "No tienes acceso a esa sede")
    cert = create_certificate(db, data, current.id)
    return CertificateOut.model_validate(cert)


@router.get("/{cert_id}", response_model=CertificateOut)
def get_cert(cert_id: int, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    cert = get_certificate(db, cert_id)
    if not cert:
        raise HTTPException(404, "Certificado no encontrado")
    return CertificateOut.model_validate(cert)


@router.put("/{cert_id}", response_model=CertificateOut)
def update_cert(
    cert_id: int,
    data: CertificateUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    cert = get_certificate(db, cert_id)
    if not cert:
        raise HTTPException(404, "Certificado no encontrado")
    try:
        updated = update_certificate(db, cert, data)
        return CertificateOut.model_validate(updated)
    except ValueError as e:
        raise HTTPException(400, str(e))


@router.post("/{cert_id}/issue", response_model=CertificateOut)
def issue_cert(cert_id: int, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    cert = get_certificate(db, cert_id)
    if not cert:
        raise HTTPException(404, "Certificado no encontrado")
    try:
        return CertificateOut.model_validate(issue_certificate(db, cert))
    except ValueError as e:
        raise HTTPException(400, str(e))


@router.post("/{cert_id}/revoke", response_model=CertificateOut)
def revoke_cert(cert_id: int, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    cert = get_certificate(db, cert_id)
    if not cert:
        raise HTTPException(404, "Certificado no encontrado")
    try:
        return CertificateOut.model_validate(revoke_certificate(db, cert))
    except ValueError as e:
        raise HTTPException(400, str(e))


@router.get("/{cert_id}/pdf")
def download_pdf(cert_id: int, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    cert = get_certificate(db, cert_id)
    if not cert:
        raise HTTPException(404, "Certificado no encontrado")
    pdf_bytes = generate_certificate_pdf(cert)
    filename = f"{cert.numero}.pdf"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
