"""
OCR pipeline: imagen bytes → texto → dict de campos vehiculares.

Preprocesamiento:
  - Escala de grises
  - Upscale (mejora precisión Tesseract en imágenes pequeñas)
  - Contraste CLAHE
  - Binarización adaptativa

Tesseract: psm=6 (bloque de texto uniforme), oem=3 (LSTM)
"""
import io
import logging
import re
from typing import Optional

import shutil
import sys

import pytesseract
from PIL import Image, ImageEnhance, ImageFilter, ImageOps

from config import settings

logger = logging.getLogger(__name__)


def _resolve_tesseract_cmd() -> str:
    cmd = settings.tesseract_cmd
    if shutil.which(cmd):
        return cmd
    # Rutas comunes en Windows
    win_paths = [
        r"C:\Program Files\Tesseract-OCR\tesseract.exe",
        r"C:\Program Files (x86)\Tesseract-OCR\tesseract.exe",
    ]
    for p in win_paths:
        if shutil.which(p):
            return p
    return cmd  # dejar que pytesseract falle con mensaje claro


pytesseract.pytesseract.tesseract_cmd = _resolve_tesseract_cmd()

# Mapeo de etiquetas en el certificado SUNARP → campo normalizado
_FIELD_PATTERNS: list[tuple[str, str]] = [
    # (regex para detectar el label, nombre del campo)
    (r"placa\s*registral", "placa"),
    (r"n[uú]mero\s+de\s+placa", "placa"),
    (r"placa", "placa"),
    (r"propietario|titular", "propietario"),
    (r"marca", "marca"),
    (r"modelo", "modelo"),
    (r"a[nñ]o\s+de\s+fabricaci[oó]n|a[nñ]o\s+fabric", "anio_fabricacion"),
    (r"a[nñ]o\s+modelo", "anio_modelo"),
    (r"color", "color"),
    (r"categor[ií]a", "categoria"),
    (r"clase", "clase"),
    (r"carrocer[ií]a", "carroceria"),
    (r"n[uú]mero\s+de\s+eje", "num_ejes"),
    (r"peso\s+neto|tara", "tara"),
    (r"carga\s+[uú]til", "carga_util"),
    (r"peso\s+bruto|p\.?b\.?v", "peso_bruto"),
    (r"n[uú]mero\s+de\s+asientos|asientos", "asientos"),
    (r"n[uú]mero\s+de\s+pasajeros|pasajeros", "pasajeros"),
    (r"motor|n[uú]mero\s+de\s+motor", "num_motor"),
    (r"vin|chasis|n[uú]mero\s+de\s+serie", "vin"),
    (r"combustible", "combustible"),
    (r"cilindrada", "cilindrada"),
    (r"cargas?\s+y?\s*grav[aá]menes?|grav[aá]men", "gravamenes"),
    (r"estado\s+del\s+veh[ií]culo|estado", "estado"),
    (r"clave\s+de\s+alerta|alerta\s+de\s+robo", "alerta_robo"),
    (r"departamento|ubigeo", "departamento"),
]


def process_image(image_bytes: bytes) -> dict:
    """
    Recibe bytes de imagen del certificado SUNARP.
    Retorna dict con texto_completo + campos extraídos.
    """
    img = _load_image(image_bytes)
    img = _preprocess(img)
    raw_text = _run_ocr(img)
    fields = _parse_fields(raw_text)

    return {
        "texto_completo": raw_text,
        "campos": fields,
    }


def _load_image(image_bytes: bytes) -> Image.Image:
    img = Image.open(io.BytesIO(image_bytes))
    # Convertir a RGB si tiene canal alpha u otros modos
    if img.mode not in ("RGB", "L"):
        img = img.convert("RGB")
    return img


def _preprocess(img: Image.Image) -> Image.Image:
    # Escala de grises
    img = img.convert("L")

    # Upscale — Tesseract funciona mejor con texto > 20px de altura
    w, h = img.size
    if w < 1200:
        scale = max(2.0, 1200 / w)
        img = img.resize((int(w * scale), int(h * scale)), Image.LANCZOS)

    # Aumentar contraste
    img = ImageEnhance.Contrast(img).enhance(2.0)
    img = ImageEnhance.Sharpness(img).enhance(1.5)

    # Suavizar ruido leve antes de binarizar
    img = img.filter(ImageFilter.MedianFilter(size=3))

    # Binarización (umbral adaptativo via autocontrast)
    img = ImageOps.autocontrast(img, cutoff=2)

    return img


def _run_ocr(img: Image.Image) -> str:
    config = (
        "--oem 3 "        # LSTM + Legacy
        "--psm 6 "        # Bloque uniforme de texto
        "-l spa "         # Español
        "--dpi 300"
    )
    text = pytesseract.image_to_string(img, config=config)
    return _clean_text(text)


def _clean_text(text: str) -> str:
    # Normalizar saltos de línea múltiples
    text = re.sub(r"\n{3,}", "\n\n", text)
    # Limpiar caracteres OCR espurios comunes
    text = re.sub(r"[|]{2,}", "", text)
    return text.strip()


# ── VIN checksum (ISO 3779) ────────────────────────────────────────────────
_VIN_WEIGHTS   = [8, 7, 6, 5, 4, 3, 2, 10, 0, 9, 8, 7, 6, 5, 4, 3, 2]
_VIN_TRANSLIT  = {
    'A':1,'B':2,'C':3,'D':4,'E':5,'F':6,'G':7,'H':8,
    'J':1,'K':2,'L':3,'M':4,'N':5,'P':7,'R':9,
    'S':2,'T':3,'U':4,'V':5,'W':6,'X':7,'Y':8,'Z':9,
}

def _vin_valid(vin: str) -> bool:
    if len(vin) != 17:
        return False
    total = 0
    for i, c in enumerate(vin):
        if c.isdigit():
            val = int(c)
        elif c in _VIN_TRANSLIT:
            val = _VIN_TRANSLIT[c]
        else:
            return False
        total += val * _VIN_WEIGHTS[i]
    rem = total % 11
    expected = 'X' if rem == 10 else str(rem)
    return vin[8] == expected


def _clean_vin(raw: str) -> str:
    """Uppercase, normaliza O→0 / I→1 (VINs no usan esas letras), valida checksum."""
    s = re.sub(r'[^A-Z0-9]', '', raw.upper().replace('O', '0').replace('I', '1'))
    if len(s) == 17:
        return s
    # Buscar substring de 17 con checksum válido
    for start in range(max(0, len(s) - 17)):
        candidate = s[start:start + 17]
        if _vin_valid(candidate):
            return candidate
    # Sin checksum válido — retornar primeros 17 o completo
    return s[:17] if len(s) > 17 else s


# ── Limpieza post-extracción por tipo de campo ─────────────────────────────
def _post_process(field_name: str, value: str) -> Optional[str]:
    value = value.strip()
    if not value:
        return None

    if field_name in ("vin", "chasis"):
        return _clean_vin(value) or None

    if field_name == "placa":
        # Uppercase, quitar guiones/espacios OCR noise
        cleaned = re.sub(r'[^A-Z0-9]', '', value.upper())
        return cleaned if len(cleaned) >= 5 else None

    if field_name == "anio_fabricacion" or field_name == "anio_modelo":
        # Extraer año de 4 dígitos en rango razonable
        m = re.search(r'\b(19[5-9]\d|20[0-3]\d)\b', value)
        return m.group(1) if m else value

    if field_name in ("tara", "carga_util", "peso_bruto"):
        # Quitar texto ("kg", letras espurias), dejar número
        cleaned = re.sub(r'[^0-9.,]', '', value).replace(',', '.')
        return cleaned if cleaned else None

    if field_name == "num_motor":
        # Uppercase, quitar espacios internos
        return re.sub(r'\s+', '', value.upper()) or None

    # Por defecto: limpiar espacios múltiples, uppercase para campos alfanuméricos cortos
    return re.sub(r'\s{2,}', ' ', value).strip() or None


def _parse_fields(text: str) -> dict:
    """
    Parsea el texto del certificado buscando pares label: valor.
    Estrategia: por cada línea que contenga un label conocido,
    extrae el valor en la misma línea o la siguiente.
    """
    fields: dict[str, Optional[str]] = {}
    lines = [l.strip() for l in text.splitlines() if l.strip()]

    for i, line in enumerate(lines):
        line_lower = line.lower()

        for pattern, field_name in _FIELD_PATTERNS:
            if field_name in fields:
                continue
            if re.search(pattern, line_lower):
                if field_name == "propietario":
                    value = _extract_owners(lines, i)
                else:
                    value = _extract_value(line, lines, i)
                if value:
                    cleaned = _post_process(field_name, value)
                    if cleaned:
                        fields[field_name] = cleaned
                break

    return fields


def _extract_owners(lines: list[str], label_idx: int) -> Optional[str]:
    """
    Recolecta nombres de propietarios en líneas consecutivas tras el label.
    Formato SUNARP: cada línea = "APELLIDOS, NOMBRE" (una persona).
    La coma separa apellidos de nombres dentro de la misma persona.
    """
    owners = []
    label_line = lines[label_idx]

    # Valor inline después de ':' (raro pero posible)
    if ":" in label_line:
        inline = label_line.split(":", 1)[1].strip()
        if inline and re.match(r"^[A-ZÁÉÍÓÚÜÑ\s,\.]+$", inline) and len(inline) > 3:
            owners.append(inline)

    # Líneas siguientes: cada una es un propietario
    for i in range(label_idx + 1, min(label_idx + 7, len(lines))):
        candidate = lines[i].strip()
        if not candidate:
            break
        if any(re.search(pat, candidate.lower()) for pat, _ in _FIELD_PATTERNS):
            break
        # Solo mayúsculas, espacios, comas, puntos, letras con tilde
        if re.match(r"^[A-ZÁÉÍÓÚÜÑ\s,\.]+$", candidate) and len(candidate) > 3:
            owners.append(candidate)
        else:
            break

    return " / ".join(owners) if owners else None


def _extract_value(line: str, lines: list[str], idx: int) -> Optional[str]:
    """
    Intenta extraer el valor de un campo:
    1. Después de ':' en la misma línea
    2. En la línea siguiente (si es un valor standalone)
    """
    # Valor en la misma línea después de ':'
    if ":" in line:
        parts = line.split(":", 1)
        value = parts[1].strip()
        if value and len(value) > 1:
            return value

    # Valor en la siguiente línea
    if idx + 1 < len(lines):
        next_line = lines[idx + 1].strip()
        # La siguiente línea no debe ser otro label
        is_another_label = any(
            re.search(pat, next_line.lower()) for pat, _ in _FIELD_PATTERNS
        )
        if not is_another_label and len(next_line) > 1:
            return next_line

    return None
