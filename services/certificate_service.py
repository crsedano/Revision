"""
Lógica de negocio para certificados GLP.
Genera número correlativo SA-44-XXXXXXX-CIV-GLP usando SEQUENCE de PostgreSQL.
"""
import logging
from typing import Optional

from sqlalchemy import func, text
from sqlalchemy.orm import Session, joinedload

from config import settings
from db.models import Certificate, CertificateComponent, CertificateStatus, Empresa
from db.schemas import CertificateCreate, CertificateUpdate

logger = logging.getLogger(__name__)

_PREFIX = "SA-44"
_SUFFIX = "CIV-GLP"


def _is_postgres() -> bool:
    url = settings.database_url.lower()
    return "postgresql" in url or "postgres" in url


def _next_correlativo(db: Session) -> int:
    if _is_postgres():
        return db.execute(text("SELECT nextval('cert_correlativo_seq')")).scalar()
    # SQLite fallback (no es atómico — solo para desarrollo sin Docker)
    last = db.query(func.max(Certificate.correlativo)).scalar() or 0
    return last + 1


def _make_numero(correlativo: int) -> str:
    return f"{_PREFIX}-{correlativo:07d}-{_SUFFIX}"


def get_certificate(db: Session, cert_id: int) -> Optional[Certificate]:
    return (
        db.query(Certificate)
        .options(
            joinedload(Certificate.vehicle),
            joinedload(Certificate.components),
            joinedload(Certificate.created_by_user),
            joinedload(Certificate.sede),
        )
        .filter(Certificate.id == cert_id)
        .first()
    )


def get_certificate_by_numero(db: Session, numero: str) -> Optional[Certificate]:
    return (
        db.query(Certificate)
        .options(
            joinedload(Certificate.vehicle),
            joinedload(Certificate.components),
            joinedload(Certificate.sede),
        )
        .filter(Certificate.numero == numero)
        .first()
    )


def get_certificates(
    db: Session,
    page: int = 1,
    page_size: int = 20,
    search: str = "",
    status: Optional[str] = None,
    sede_id: Optional[int] = None,
) -> tuple[list[Certificate], int]:
    q = db.query(Certificate).options(
        joinedload(Certificate.vehicle),
        joinedload(Certificate.components),
        joinedload(Certificate.sede),
    )
    if search:
        q = q.join(Certificate.vehicle).filter(
            (Certificate.numero.ilike(f"%{search}%")) |
            (Certificate.vehicle.has(placa=search.upper().strip())) |
            (Certificate.taller_nombre.ilike(f"%{search}%"))
        )
    if status:
        q = q.filter(Certificate.status == status)
    if sede_id:
        q = q.filter(Certificate.sede_id == sede_id)
    total = q.count()
    items = (
        q.order_by(Certificate.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )
    return items, total


def create_certificate(db: Session, data: CertificateCreate, created_by: int) -> Certificate:
    correlativo = _next_correlativo(db)
    numero = _make_numero(correlativo)
    components_data = data.components
    cert_dict = data.model_dump(exclude={"components"})

    # Auto-fill taller from empresa config if not provided
    if not cert_dict.get("taller_nombre"):
        empresa = db.query(Empresa).first()
        if empresa:
            cert_dict["taller_nombre"] = empresa.razon_social or None
            cert_dict["taller_ruc"] = empresa.ruc or None
            cert_dict["taller_direccion"] = empresa.direccion or None

    cert = Certificate(**cert_dict, numero=numero, correlativo=correlativo, created_by=created_by)
    db.add(cert)
    db.flush()

    for comp in components_data:
        db.add(CertificateComponent(certificate_id=cert.id, **comp.model_dump()))

    db.commit()
    db.refresh(cert)
    return get_certificate(db, cert.id)


def update_certificate(db: Session, cert: Certificate, data: CertificateUpdate) -> Certificate:
    if cert.status == CertificateStatus.issued:
        raise ValueError("No se puede editar un certificado emitido")
    if cert.status == CertificateStatus.revoked:
        raise ValueError("No se puede editar un certificado revocado")

    update_data = data.model_dump(exclude_unset=True, exclude={"components"})
    for field, value in update_data.items():
        setattr(cert, field, value)

    if data.components is not None:
        for comp in cert.components:
            db.delete(comp)
        db.flush()
        for comp in data.components:
            db.add(CertificateComponent(certificate_id=cert.id, **comp.model_dump()))

    db.commit()
    db.refresh(cert)
    return get_certificate(db, cert.id)


def issue_certificate(db: Session, cert: Certificate) -> Certificate:
    if cert.status != CertificateStatus.draft:
        raise ValueError("Solo borradores pueden emitirse")
    cert.status = CertificateStatus.issued
    db.commit()
    db.refresh(cert)
    return cert


def revoke_certificate(db: Session, cert: Certificate) -> Certificate:
    if cert.status == CertificateStatus.revoked:
        raise ValueError("Ya revocado")
    cert.status = CertificateStatus.revoked
    db.commit()
    db.refresh(cert)
    return cert


def audit_sequence(db: Session) -> dict:
    total = db.query(Certificate).count()
    last_correlativo = db.query(func.max(Certificate.correlativo)).scalar() or 0

    gaps = []
    duplicates = []
    seq_current = None

    if _is_postgres():
        try:
            seq_current = db.execute(text("SELECT last_value FROM cert_correlativo_seq")).scalar()
        except Exception:
            seq_current = None

        gap_rows = db.execute(text("""
            WITH ordered AS (
                SELECT correlativo,
                       LAG(correlativo) OVER (ORDER BY correlativo) AS prev
                FROM certificates
                WHERE correlativo IS NOT NULL
            )
            SELECT prev + 1 AS gap_start, correlativo - 1 AS gap_end
            FROM ordered
            WHERE correlativo > prev + 1
        """)).fetchall()
        gaps = [{"start": int(r[0]), "end": int(r[1])} for r in gap_rows]

        dup_rows = db.execute(text("""
            SELECT correlativo, COUNT(*) AS cnt
            FROM certificates
            WHERE correlativo IS NOT NULL
            GROUP BY correlativo
            HAVING COUNT(*) > 1
        """)).fetchall()
        duplicates = [{"correlativo": int(r[0]), "count": int(r[1])} for r in dup_rows]

    return {
        "total": total,
        "last_correlativo": last_correlativo,
        "sequence_current": seq_current,
        "gaps": gaps,
        "duplicates": duplicates,
        "is_valid": len(gaps) == 0 and len(duplicates) == 0,
    }
