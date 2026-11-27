"""
Certificado de Conformidad de Conversión a GLP — diseño para hoja membretada.
Una sola hoja A4; sin bordes de página; sin encabezado institucional (ya está en el membrete).
"""
import io
from datetime import date
from typing import Optional

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_RIGHT, TA_JUSTIFY
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import cm
from reportlab.platypus import (
    BaseDocTemplate, Frame, PageTemplate,
    Paragraph, Spacer, Table, TableStyle,
)
from reportlab.lib.colors import HexColor

from db.models import Certificate, CertificateTipo

W, H   = A4
LM = RM = 1.8 * cm   # márgenes laterales
TM = 3.3 * cm        # margen superior — espacio para el membrete pre-impreso
BM = 1.5 * cm

_ACCENT     = HexColor("#0f3460")
_HEADER_BG  = HexColor("#1a3a5c")
_ROW_ALT    = HexColor("#f0f6fa")
_BORDER     = HexColor("#2d6a9f")
_NUM_BG     = HexColor("#dce8f0")
_GRID       = HexColor("#c5d9e8")


# ── Estilos ───────────────────────────────────────────────────────────────────

def _styles():
    b = getSampleStyleSheet()
    def st(name, **kw):
        return ParagraphStyle(name, parent=b["Normal"], **kw)

    return dict(
        normal    = st("N",  fontName="Helvetica",           fontSize=7,   leading=8.5),
        bold      = st("B",  fontName="Helvetica-Bold",      fontSize=7,   leading=8.5),
        italic    = st("I",  fontName="Helvetica-Oblique",   fontSize=7,   leading=8.5),
        small     = st("S",  fontName="Helvetica",           fontSize=6.5, leading=8),
        small_j   = st("SJ", fontName="Helvetica",           fontSize=6.5, leading=8,   alignment=TA_JUSTIFY),
        normal_j  = st("NJ", fontName="Helvetica",           fontSize=7,   leading=8.5, alignment=TA_JUSTIFY),
        section   = st("SL", fontName="Helvetica-Bold",      fontSize=7.5, leading=9),
        title     = st("T",  fontName="Helvetica-BoldOblique", fontSize=12, leading=14, alignment=TA_CENTER),
        cert_num  = st("CN", fontName="Helvetica-Bold",      fontSize=8,   leading=10,  alignment=TA_RIGHT, textColor=_ACCENT),
        company   = st("CO", fontName="Helvetica",           fontSize=8,   leading=10,  alignment=TA_CENTER),
        num_cell  = st("NC", fontName="Helvetica-Bold",      fontSize=7,   leading=8.5, alignment=TA_CENTER),
    )


# ── Helpers ───────────────────────────────────────────────────────────────────

def _v(value, default="S/V") -> str:
    return str(value).strip() if value and str(value).strip() else default

def _f(value: Optional[float], default="S/V") -> str:
    return f"{value:g}" if value is not None else default

def _date(d) -> str:
    if not d: return "S/V"
    M = ["enero","febrero","marzo","abril","mayo","junio",
         "julio","agosto","septiembre","octubre","noviembre","diciembre"]
    return f"{d.day} días del mes de {M[d.month-1]} del año {d.year}"

def _pad(tp=1.5, bp=1.5, lp=3, rp=3):
    return [
        ("TOPPADDING",    (0,0),(-1,-1), tp),
        ("BOTTOMPADDING", (0,0),(-1,-1), bp),
        ("LEFTPADDING",   (0,0),(-1,-1), lp),
        ("RIGHTPADDING",  (0,0),(-1,-1), rp),
        ("FONTSIZE",      (0,0),(-1,-1), 7),
        ("VALIGN",        (0,0),(-1,-1), "MIDDLE"),
    ]

def _grid():
    return [
        ("BOX",       (0,0),(-1,-1), 0.5, colors.black),
        ("INNERGRID", (0,0),(-1,-1), 0.3, colors.black),
    ]


# ── Generador principal ───────────────────────────────────────────────────────

def _draw_correlativo(canvas, doc, numero: str):
    seq = numero.replace("SA-44-", "").replace("-CIV-GLP", "")
    box_w = 4.5 * cm
    box_h = 28
    x = W - RM - box_w
    y = 2 * cm
    canvas.saveState()
    canvas.setStrokeColor(HexColor("#2d6a9f"))
    canvas.setLineWidth(1.2)
    canvas.rect(x, y, box_w, box_h, fill=0)
    canvas.setFont("Helvetica-Bold", 12)
    canvas.setFillColor(HexColor("#0f3460"))
    canvas.drawCentredString(x + box_w / 2, y + 9, f"SA-44-{seq}")
    canvas.restoreState()


def generate_certificate_pdf(cert: Certificate) -> bytes:
    buf = io.BytesIO()
    doc = BaseDocTemplate(
        buf, pagesize=A4,
        leftMargin=LM, rightMargin=RM, topMargin=TM, bottomMargin=BM,
        title=f"Certificado {cert.numero}",
    )
    frame = Frame(LM, BM, doc.width, doc.height, id="main")
    doc.addPageTemplates([PageTemplate(
        id="cert", frames=frame,
        onPage=lambda c, d: _draw_correlativo(c, d, cert.numero),
    )])

    s   = _styles()
    cw  = doc.width
    story = []
    v   = cert.vehicle

    es_inspeccion = getattr(cert, "tipo", None) == CertificateTipo.inspeccion

    # ── Título ────────────────────────────────────────────────────────────────
    if es_inspeccion:
        story.append(Paragraph("CERTIFICADO DE INSPECCIÓN DEL VEHÍCULO A GLP", s["title"]))
        story.append(Spacer(1, 1))
        story.append(Paragraph(f"<b>CERTIFICADO N°{cert.numero}</b>", s["cert_num"]))
        story.append(Paragraph("TIPO DE CERTIFICADO: INSPECCION ANUAL", s["company"]))
        story.append(Paragraph(f"La Empresa: <b>RTV CENTRO PERU S.A.C.</b>", s["company"]))
    else:
        story.append(Paragraph("CERTIFICADO DE CONFORMIDAD DE CONVERSIÓN A GLP", s["title"]))
        story.append(Spacer(1, 2))
        story.append(Paragraph(f"<b>CERTIFICADO N° {cert.numero}</b>", s["cert_num"]))
        story.append(Paragraph(f"La Empresa <b>RTV CENTRO PERU S.A.C.</b>", s["company"]))
    story.append(Spacer(1, 4))

    # ── CERTIFICA ─────────────────────────────────────────────────────────────
    story.append(Paragraph("<b>CERTIFICA</b>", s["section"]))
    if es_inspeccion:
        story.append(Paragraph(
            "Haber efectuado la evaluación de las condiciones de seguridad del sistema de combustión "
            "a Gas Licuado de Petróleo GLP del siguiente vehículo:",
            s["small_j"],
        ))
    else:
        taller = _v(cert.taller_nombre, "SERVICIO EXPERT E.I.R.L.")
        story.append(Paragraph(
            "Haber efectuado la evaluación de las condiciones de seguridad respecto de la conversión del sistema de "
            "combustión a Gas Licuado de Petróleo – GLP efectuadas por el taller de Conversión a GLP autorizado "
            f"<b>{taller}</b> del siguiente vehículo:",
            s["small_j"],
        ))
    story.append(Spacer(1, 3))

    # ── Datos del vehículo ────────────────────────────────────────────────────
    if v:
        dim   = "/".join(x for x in [_f(v.largo,None),_f(v.ancho,None),_f(v.alto,None)] if x) or "S/V"
        ejes  = "/".join(x for x in [_v(v.num_ejes,None),_v(v.num_ruedas,None)] if x) or "S/V"
        asit  = "/".join(x for x in [_v(v.num_asientos,None),_v(v.num_pasajeros,None)] if x) or "S/V"
        cil   = "/".join(x for x in [_v(v.num_cilindros,None),_v(v.cilindrada,None)] if x) or "S/V"

        def n(t): return Paragraph(t, s["normal"])
        def b(t): return Paragraph(f"<b>{t}</b>", s["bold"])
        def i(t): return Paragraph(t, s["italic"])
        def num(t): return Paragraph(f"<b>{t}</b>", s["num_cell"])

        rows = [
            [num("1"),  b("PROPIETARIO"),                      b(_v(v.propietario)),
             num("10"), i("N° Cilindros / Cilindrada (cm3)"),  n(cil)],
            [num("2"),  i("Placa de rodaje"),                  b(_v(v.placa)),
             num("11"), i("Combustible"),                      n(_v(v.combustible_original))],
            [num("3"),  i("Categoría"),                        n(_v(v.categoria)),
             num("12"), i("N° Ejes / N° Ruedas"),              n(ejes)],
            [num("4"),  i("Marca"),                            n(_v(v.marca)),
             num("13"), i("N° Asientos / N° Pasajeros"),       n(asit)],
            [num("5"),  i("Modelo"),                           n(_v(v.modelo)),
             num("14"), i("Largo / Ancho / Alto (m)"),         n(dim)],
            [num("6"),  i("Versión"),                          n(_v(v.version)),
             num("15"), i("Peso Neto (Kg)"),                   n(_f(v.peso_neto))],
            [num("7"),  i("Año de Fabricación"),               n(_v(v.anio_fabricacion)),
             num("16"), i("Peso Bruto Vehicular (Kg)"),        n(_f(v.peso_bruto))],
            [num("8"),  i("VIN / N° de Serie"),
             Paragraph(_v(v.vin), ParagraphStyle("vin", parent=s["normal"], fontSize=6)),
             num("17"), i("Carga Útil (Kg)"),                  n(_f(v.carga_util))],
            [num("9"),  i("N° de Motor"),                      n(_v(v.num_motor)),
             Paragraph("",s["normal"]), Paragraph("",s["normal"]), Paragraph("",s["normal"])],
        ]
    else:
        rows = [[Paragraph("Sin datos de vehículo", s["normal"])]]

    veh_tbl = Table(rows, colWidths=[
        cw*.055, cw*.160, cw*.230, cw*.055, cw*.230, cw*.270,
    ])
    veh_tbl.setStyle(TableStyle([
        ("LINEAFTER",      (2,0),(2,-1),  0.7, colors.black),
        *_grid(), *_pad(),
        ("ALIGN", (0,0),(0,-1), "CENTER"),
        ("ALIGN", (3,0),(3,-1), "CENTER"),
    ]))
    story.append(veh_tbl)
    story.append(Spacer(1, 4))

    # ── Componentes ───────────────────────────────────────────────────────────
    if es_inspeccion:
        story.append(Paragraph(
            "Que cuenta con los siguientes componentes que permiten la combustión a GLP:",
            s["small_j"],
        ))
    else:
        story.append(Paragraph(
            "Habiéndose instalado al mismo los siguientes componentes que permiten que la combustión a GLP:",
            s["small_j"],
        ))
    story.append(Spacer(1, 2))

    comp_rows = [[
        Paragraph("<b>ITEM</b>",      s["bold"]),
        Paragraph("<b>Componente</b>",s["bold"]),
        Paragraph("<b>Marca</b>",     s["bold"]),
        Paragraph("<b>Modelo (*)</b>",s["bold"]),
        Paragraph("<b>N° de Serie</b>",s["bold"]),
    ]]
    for c in (cert.components or []):
        comp_rows.append([
            Paragraph(str(c.item),   s["normal"]),
            Paragraph(_v(c.componente), s["normal"]),
            Paragraph(_v(c.marca),   s["normal"]),
            Paragraph(_v(c.modelo),  s["normal"]),
            Paragraph(_v(c.num_serie),s["normal"]),
        ])
    if len(comp_rows) == 1:
        comp_rows.append([Paragraph("S/V",s["normal"])]*5)

    comp_tbl = Table(comp_rows, colWidths=[cw*x for x in [.07,.23,.20,.30,.20]])
    comp_tbl.setStyle(TableStyle([
        ("ALIGN", (0,0),(0,-1), "CENTER"),
        *_grid(), *_pad(),
    ]))
    story.append(comp_tbl)
    story.append(Spacer(1, 1))
    story.append(Paragraph(
        "(*) En caso de cilindro de almacenamiento de GLP, indicar su capacidad en litros y año de fabricación.",
        s["small"],
    ))
    story.append(Spacer(1, 3))

    # ── Modificaciones (solo conversión) ─────────────────────────────────────
    if not es_inspeccion:
        story.append(Paragraph(
            "Como consecuencia de la conversión del sistema de combustión a GLP, las características originales "
            "del vehículo se han modificado de la siguiente manera:",
            s["small_j"],
        ))
        story.append(Spacer(1, 2))
        mod_rows = [
            [Paragraph("<b>11</b>",s["bold"]), Paragraph("<b><i>Combustible</i></b>",   s["bold"]), Paragraph(_v(cert.combustible_convertido), s["bold"])],
            [Paragraph("<b>15</b>",s["bold"]), Paragraph("<b><i>Peso Neto(Kg)</i></b>", s["bold"]), Paragraph(_f(cert.peso_neto_convertido),   s["normal"])],
            [Paragraph("<b>17</b>",s["bold"]), Paragraph("<b><i>Carga Útil(Kg)</i></b>",s["bold"]), Paragraph(_f(cert.carga_util_convertido),  s["normal"])],
        ]
        mod_tbl = Table(mod_rows, colWidths=[cw*.07, cw*.38, cw*.55])
        mod_tbl.setStyle(TableStyle([
            ("ALIGN", (0,0),(0,-1), "CENTER"),
            *_grid(), *_pad(),
        ]))
        story.append(mod_tbl)
        story.append(Spacer(1, 4))

    # ── Verificaciones ────────────────────────────────────────────────────────
    verifs = [
        "El sistema de combustión a GLP (Cilindro y Kit de conversión) responde a las características originales "
        "recomendadas por el fabricante del vehículo y/o el Proveedor de Equipos Completos de Conversión a GLP (PEC-GLP), "
        "cumple con la Norma Técnica Peruana NTP 321.115.2003 y su montaje cumple las exigencias sobre verificación "
        "en las distintas zonas de la instalación.",
        "El vaporizador / Regulador cuenta con un sistema de corte automático, en el caso que el motor deje de funcionar.",
        "El tanque de almacenamiento de GLP ha sido fabricado bajo normas ASME Sección VIII y cumple con las normas dictadas para recipientes a presión.",
        "El tanque de almacenamiento de GLP cuenta con los siguientes componentes:<br/>"
        "4.1. Válvula check en la entrada de gas.<br/>"
        "4.2. Limitador automático de carga al 80%.<br/>"
        "4.3. Válvula de exceso de presión.  4.4. Válvula de exceso de flujo.<br/>",
        "Los accesorios e insumos (mangueras, tuberías y válvulas) utilizados en la instalación han sido certificados para el uso de GLP.",
        "No existen fugas en los empalmes o uniones y los elementos de cierre actúan herméticamente.",
        "Los controles ubicados en el tablero del vehículo responden a las exigencias para los cuales fueron montados.",
    ]
    story.append(Paragraph("Habiéndose verificado que:", s["small"]))
    for i, text in enumerate(verifs, 1):
        story.append(Table(
            [[Paragraph(f"{i}.", s["small"]), Paragraph(text, s["small_j"])]],
            colWidths=[0.5*cm, cw - 0.5*cm],
            style=TableStyle([
                ("VALIGN",        (0,0),(-1,-1), "TOP"),
                ("LEFTPADDING",   (0,0),(-1,-1), 0),
                ("RIGHTPADDING",  (0,0),(-1,-1), 0),
                ("TOPPADDING",    (0,0),(-1,-1), 0.5),
                ("BOTTOMPADDING", (0,0),(-1,-1), 0.5),
            ]),
        ))
    story.append(Spacer(1, 4))

    # ── Declaración ───────────────────────────────────────────────────────────
    venc_str = (f"<b>hasta el {_date(cert.fecha_vencimiento)}</b>"
                if cert.fecha_vencimiento else "<b>según normativa vigente</b>")
    story.append(Paragraph(
        f"Conste por el presente documento que el sistema de combustión a Gas Licuado de Petróleo – GLP del "
        f"vehículo antes referido, no afecta negativamente la seguridad del mismo, el tránsito terrestre, "
        f"el medio ambiente o incumple con las condiciones técnicas establecidas en la normativa vigente en la "
        f"materia, según consta en el expediente técnico N° <b>{cert.numero}</b>, "
        f"habilitándose el mismo para cargar Gas Licuado de Petróleo – GLP {venc_str}.",
        s["small_j"],
    ))
    story.append(Spacer(1, 3))

    # ── Observaciones ─────────────────────────────────────────────────────────
    story.append(Paragraph("<b>OBSERVACIONES:</b>", s["section"]))
    obs_items = [
        "Este documento no es válido en caso de presentar cualquier tipo de alteración o enmendadura.",
        "Este documento es válido únicamente en original, con firma y sello del ingeniero supervisor.",
        "Los datos de los numerales 1 al 17, proviene de la tarjeta de propiedad del vehículo y/o han sido "
        "suministrados por el cliente, por tal motivo deberán ser verificados por el cliente antes de iniciar "
        "cualquier trámite con este certificado.",
        "Las abreviaturas: S/V significa «Sin Versión», NE significa «No Especificado en los documentos presentados».",
        "Las condiciones técnicas y de seguridad verificadas en el vehículo, corresponden a las expuestas en "
        "la directiva No. 005-2007-MTC/15.",
    ]
    if cert.observaciones:
        obs_items.append(cert.observaciones)

    for obs in obs_items:
        story.append(Table(
            [[Paragraph("•", s["small"]), Paragraph(obs, s["small_j"])]],
            colWidths=[0.28*cm, cw - 0.28*cm],
            style=TableStyle([
                ("VALIGN",        (0,0),(-1,-1), "TOP"),
                ("LEFTPADDING",   (0,0),(-1,-1), 0),
                ("RIGHTPADDING",  (0,0),(-1,-1), 0),
                ("TOPPADDING",    (0,0),(-1,-1), 0.5),
                ("BOTTOMPADDING", (0,0),(-1,-1), 0.5),
            ]),
        ))
    story.append(Spacer(1, 4))

    # ── Fecha ─────────────────────────────────────────────────────────────────
    story.append(Paragraph(
        f"Se expide el presente Certificado en la ciudad de Huancayo a los {_date(cert.fecha_expedicion)}.",
        s["small"],
    ))
    doc.build(story)
    buf.seek(0)
    return buf.read()
