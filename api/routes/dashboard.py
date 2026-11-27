from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import func, case
from typing import Optional

from api.dependencies import get_current_user, require_admin
from db.database import get_db
from db.models import User, Vehicle, Certificate, CertificateStatus, CertificateTipo, Sede

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


@router.get("/stats")
def get_stats(db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    total_vehicles = db.query(func.count(Vehicle.id)).scalar()
    total_certs = db.query(func.count(Certificate.id)).scalar()
    issued = db.query(func.count(Certificate.id)).filter(
        Certificate.status == CertificateStatus.issued
    ).scalar()
    drafts = db.query(func.count(Certificate.id)).filter(
        Certificate.status == CertificateStatus.draft
    ).scalar()
    revoked = db.query(func.count(Certificate.id)).filter(
        Certificate.status == CertificateStatus.revoked
    ).scalar()

    recent_certs = (
        db.query(Certificate)
        .options(joinedload(Certificate.vehicle))
        .order_by(Certificate.created_at.desc())
        .limit(5)
        .all()
    )

    return {
        "total_vehicles": total_vehicles,
        "total_certificates": total_certs,
        "issued": issued,
        "drafts": drafts,
        "revoked": revoked,
        "recent": [
            {
                "id": c.id,
                "numero": c.numero,
                "status": c.status,
                "fecha_expedicion": c.fecha_expedicion,
                "placa": c.vehicle.placa if c.vehicle else None,
            }
            for c in recent_certs
        ],
    }


@router.get("/report")
def get_report(
    fecha_desde: Optional[str] = None,
    fecha_hasta: Optional[str] = None,
    tipo: Optional[str] = None,
    status: Optional[str] = None,
    sede_id: Optional[int] = None,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    from datetime import date as date_type

    def _base_filters(q):
        if fecha_desde:
            q = q.filter(Certificate.fecha_expedicion >= fecha_desde)
        if fecha_hasta:
            q = q.filter(Certificate.fecha_expedicion <= fecha_hasta)
        if tipo and tipo in ("conversion", "inspeccion"):
            q = q.filter(Certificate.tipo == tipo)
        if status and status in ("draft", "issued", "revoked"):
            q = q.filter(Certificate.status == status)
        if sede_id:
            q = q.filter(Certificate.sede_id == sede_id)
        return q

    # ── Por sede ──────────────────────────────────────────────────────────────
    sede_q = (
        db.query(
            Sede.id,
            Sede.nombre,
            Sede.ciudad,
            func.count(Certificate.id).label("total"),
            func.sum(case((Certificate.tipo == CertificateTipo.conversion, 1), else_=0)).label("conversion"),
            func.sum(case((Certificate.tipo == CertificateTipo.inspeccion, 1), else_=0)).label("inspeccion"),
            func.sum(case((Certificate.status == CertificateStatus.issued, 1), else_=0)).label("issued"),
            func.sum(case((Certificate.status == CertificateStatus.draft, 1), else_=0)).label("draft"),
            func.sum(case((Certificate.status == CertificateStatus.revoked, 1), else_=0)).label("revoked"),
        )
        .outerjoin(Certificate, Certificate.sede_id == Sede.id)
        .group_by(Sede.id, Sede.nombre, Sede.ciudad)
    )
    sede_q = _base_filters(sede_q)
    sede_rows = sede_q.order_by(func.count(Certificate.id).desc()).all()

    por_sede = [
        {
            "sede_id": r.id, "sede_nombre": r.nombre, "ciudad": r.ciudad or "",
            "total": r.total or 0, "conversion": int(r.conversion or 0),
            "inspeccion": int(r.inspeccion or 0), "issued": int(r.issued or 0),
            "draft": int(r.draft or 0), "revoked": int(r.revoked or 0),
        }
        for r in sede_rows
    ]

    # Sin sede (solo si no se filtra por sede)
    if not sede_id:
        sin_q = db.query(func.count(Certificate.id)).filter(Certificate.sede_id.is_(None))
        sin_q = _base_filters(sin_q)
        sin_sede_total = sin_q.scalar() or 0
        if sin_sede_total > 0:
            sin_conv = _base_filters(db.query(func.count(Certificate.id)).filter(
                Certificate.sede_id.is_(None), Certificate.tipo == CertificateTipo.conversion
            )).scalar() or 0
            sin_insp = _base_filters(db.query(func.count(Certificate.id)).filter(
                Certificate.sede_id.is_(None), Certificate.tipo == CertificateTipo.inspeccion
            )).scalar() or 0
            sin_iss = _base_filters(db.query(func.count(Certificate.id)).filter(
                Certificate.sede_id.is_(None), Certificate.status == CertificateStatus.issued
            )).scalar() or 0
            por_sede.append({
                "sede_id": None, "sede_nombre": "Sin sede", "ciudad": "",
                "total": sin_sede_total, "conversion": sin_conv,
                "inspeccion": sin_insp, "issued": sin_iss, "draft": 0, "revoked": 0,
            })

    # ── Por usuario ───────────────────────────────────────────────────────────
    user_q = (
        db.query(
            User.id,
            User.username,
            User.full_name,
            func.count(Certificate.id).label("total"),
            func.sum(case((Certificate.tipo == CertificateTipo.conversion, 1), else_=0)).label("conversion"),
            func.sum(case((Certificate.tipo == CertificateTipo.inspeccion, 1), else_=0)).label("inspeccion"),
            func.sum(case((Certificate.status == CertificateStatus.issued, 1), else_=0)).label("issued"),
        )
        .outerjoin(Certificate, Certificate.created_by == User.id)
        .group_by(User.id, User.username, User.full_name)
    )
    user_q = _base_filters(user_q)
    user_rows = user_q.order_by(func.count(Certificate.id).desc()).all()

    por_usuario = [
        {
            "user_id": r.id, "username": r.username, "full_name": r.full_name or r.username,
            "total": r.total or 0, "conversion": int(r.conversion or 0),
            "inspeccion": int(r.inspeccion or 0), "issued": int(r.issued or 0),
        }
        for r in user_rows
    ]

    return {"por_sede": por_sede, "por_usuario": por_usuario}
