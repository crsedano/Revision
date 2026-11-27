"""
Genera el informe consolidado mensual de vehículos aprobados GLP
en formato Excel, replicando la estructura del informe oficial.
"""
import io
from datetime import date, datetime
from typing import Optional

import openpyxl
from openpyxl.styles import (
    Alignment, Border, Font, PatternFill, Side,
)
from openpyxl.utils import get_column_letter
from sqlalchemy.orm import Session, joinedload

from db.models import Certificate, CertificateTipo, Empresa

# ── Paleta ────────────────────────────────────────────────────────────────────
_HEADER_BG   = "1A3A5C"
_SUBHEAD_BG  = "2D6A9F"
_COL_HEAD_BG = "DCE8F0"
_ALT_ROW_BG  = "F0F6FA"
_BORDER_COLOR = "2D6A9F"

_MONTHS_ES = [
    "ENERO","FEBRERO","MARZO","ABRIL","MAYO","JUNIO",
    "JULIO","AGOSTO","SEPTIEMBRE","OCTUBRE","NOVIEMBRE","DICIEMBRE",
]

COLUMNS = [
    ("ITEM",                                  5),
    ("PLACA",                                 9),
    ("MARCA",                                11),
    ("MODELO",                               14),
    ("CARROCERIA",                           12),
    ("AÑO DE FAB.",                          10),
    ("CATEGORIA",                            10),
    ("NOMBRE DEL CERTIFICADOR",              26),
    ("TIPO DE CERTIFICADO",                  18),
    ("NOMBRE DEL TALLER DE CONVERSIÓN A GLP",35),
    ("FECHA DE INSPECCION",                  18),
    ("N° CERTIFICADO",                       18),
    ("HORA DE CERT.",                        13),
    ("VIGENCIA",                             12),
]

def _thin(color=_BORDER_COLOR):
    s = Side(style="thin", color=color)
    return Border(left=s, right=s, top=s, bottom=s)

def _center(wrap=False):
    return Alignment(horizontal="center", vertical="center", wrap_text=wrap)

def _left(wrap=False):
    return Alignment(horizontal="left", vertical="center", wrap_text=wrap)


def _vigencia(cert: Certificate) -> str:
    if cert.fecha_expedicion and cert.fecha_vencimiento:
        months = (
            (cert.fecha_vencimiento.year - cert.fecha_expedicion.year) * 12
            + cert.fecha_vencimiento.month - cert.fecha_expedicion.month
        )
        return f"{months} MESES"
    return "12 MESES"


def _query_certs(
    db: Session,
    fecha_desde: Optional[date],
    fecha_hasta: Optional[date],
    sede_id: Optional[int],
    tipo: Optional[str],
    status: Optional[str],
) -> list[Certificate]:
    q = db.query(Certificate).options(
        joinedload(Certificate.vehicle),
        joinedload(Certificate.created_by_user),
        joinedload(Certificate.sede),
    )
    if fecha_desde:
        q = q.filter(Certificate.fecha_expedicion >= fecha_desde)
    if fecha_hasta:
        q = q.filter(Certificate.fecha_expedicion <= fecha_hasta)
    if sede_id:
        q = q.filter(Certificate.sede_id == sede_id)
    if tipo:
        q = q.filter(Certificate.tipo == tipo)
    if status:
        q = q.filter(Certificate.status == status)
    return q.order_by(Certificate.fecha_expedicion, Certificate.id).all()


def generate_informe_excel(
    db: Session,
    fecha_desde: Optional[date] = None,
    fecha_hasta: Optional[date] = None,
    sede_id: Optional[int] = None,
    tipo: Optional[str] = None,
    status: Optional[str] = None,
    mes_label: Optional[str] = None,
) -> bytes:
    empresa = db.query(Empresa).first()
    razon_social = empresa.razon_social if empresa else "RTV CENTRO PERU S.A.C."

    certs = _query_certs(db, fecha_desde, fecha_hasta, sede_id, tipo, status)

    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "Informe GLP"

    n_cols = len(COLUMNS)
    last_col = get_column_letter(n_cols)

    # ── Anchos de columna ─────────────────────────────────────────────────────
    for i, (_, w) in enumerate(COLUMNS, 1):
        ws.column_dimensions[get_column_letter(i)].width = w

    # ── Fila 1: título entidad ────────────────────────────────────────────────
    ws.merge_cells(f"A1:{last_col}1")
    c = ws["A1"]
    c.value = "ENTIDAD CERTIFICADORA DE CONVERSION A GAS LICUADO DE PETROLEO-GLP"
    c.font      = Font(bold=True, color="FFFFFF", size=11)
    c.fill      = PatternFill("solid", fgColor=_HEADER_BG)
    c.alignment = _center()
    ws.row_dimensions[1].height = 20

    # ── Fila 2: razón social ──────────────────────────────────────────────────
    ws.merge_cells(f"A2:{last_col}2")
    c = ws["A2"]
    c.value = razon_social.upper()
    c.font      = Font(bold=True, color="FFFFFF", size=12)
    c.fill      = PatternFill("solid", fgColor=_HEADER_BG)
    c.alignment = _center()
    ws.row_dimensions[2].height = 22

    # ── Fila 3: subtítulo consolidado ─────────────────────────────────────────
    ws.merge_cells(f"A3:{last_col}3")
    c = ws["A3"]
    c.value = "CONSOLIDADO MENSUAL DE VEHICULOS APROBADOS DE GLP"
    c.font      = Font(bold=True, color="FFFFFF", size=10)
    c.fill      = PatternFill("solid", fgColor=_SUBHEAD_BG)
    c.alignment = _center()
    ws.row_dimensions[3].height = 18

    # ── Fila 4: período ───────────────────────────────────────────────────────
    if mes_label:
        period = mes_label.upper()
    elif fecha_desde and fecha_hasta and fecha_desde.month == fecha_hasta.month:
        period = f"MES DE {_MONTHS_ES[fecha_desde.month-1]} {fecha_desde.year}"
    elif fecha_desde:
        period = f"DESDE {fecha_desde.strftime('%d/%m/%Y')}"
        if fecha_hasta:
            period += f" AL {fecha_hasta.strftime('%d/%m/%Y')}"
    else:
        hoy = date.today()
        period = f"MES DE {_MONTHS_ES[hoy.month-1]} {hoy.year}"

    ws.merge_cells(f"A4:{last_col}4")
    c = ws["A4"]
    c.value     = period
    c.font      = Font(bold=True, color="FFFFFF", size=10)
    c.fill      = PatternFill("solid", fgColor=_SUBHEAD_BG)
    c.alignment = _center()
    ws.row_dimensions[4].height = 16

    # ── Fila 5: encabezados de columna ────────────────────────────────────────
    col_fill = PatternFill("solid", fgColor=_COL_HEAD_BG)
    for i, (name, _) in enumerate(COLUMNS, 1):
        c = ws.cell(row=5, column=i, value=name)
        c.font      = Font(bold=True, size=8, color="1A3A5C")
        c.fill      = col_fill
        c.alignment = _center(wrap=True)
        c.border    = _thin()
    ws.row_dimensions[5].height = 30

    # ── Filas de datos ────────────────────────────────────────────────────────
    for idx, cert in enumerate(certs, 1):
        row = 5 + idx
        v   = cert.vehicle
        user = cert.created_by_user

        tipo_label = "ANUAL" if getattr(cert, "tipo", None) == CertificateTipo.inspeccion else "CONVERSION"
        hora = cert.created_at.strftime("%H:%M") if cert.created_at else ""
        fecha_insp = cert.fecha_expedicion.strftime("%d/%m/%Y") if cert.fecha_expedicion else ""

        values = [
            idx,
            v.placa                    if v else "",
            v.marca                    if v else "",
            v.modelo                   if v else "",
            v.version                  if v else "",       # carroceria → version
            v.anio_fabricacion         if v else "",
            v.categoria                if v else "",
            user.full_name             if user else "",
            tipo_label,
            cert.taller_nombre         or "",
            fecha_insp,
            cert.numero,
            hora,
            _vigencia(cert),
        ]

        fill = PatternFill("solid", fgColor=_ALT_ROW_BG) if idx % 2 == 0 else None
        for col, val in enumerate(values, 1):
            c = ws.cell(row=row, column=col, value=val)
            c.font      = Font(size=8)
            c.alignment = _center() if col in (1, 6, 7, 11, 12, 13, 14) else _left()
            c.border    = _thin("C5D9E8")
            if fill:
                c.fill = fill
        ws.row_dimensions[row].height = 14

    # ── Fila totales ──────────────────────────────────────────────────────────
    total_row = 5 + len(certs) + 1
    ws.merge_cells(f"A{total_row}:{get_column_letter(n_cols-1)}{total_row}")
    c = ws.cell(row=total_row, column=1, value="TOTAL DE VEHÍCULOS APROBADOS")
    c.font      = Font(bold=True, size=9, color="FFFFFF")
    c.fill      = PatternFill("solid", fgColor=_HEADER_BG)
    c.alignment = _center()
    c.border    = _thin()
    tc = ws.cell(row=total_row, column=n_cols, value=len(certs))
    tc.font      = Font(bold=True, size=10, color="FFFFFF")
    tc.fill      = PatternFill("solid", fgColor=_HEADER_BG)
    tc.alignment = _center()
    tc.border    = _thin()
    ws.row_dimensions[total_row].height = 18

    # ── Freeze panes ──────────────────────────────────────────────────────────
    ws.freeze_panes = "A6"

    buf = io.BytesIO()
    wb.save(buf)
    buf.seek(0)
    return buf.read()
