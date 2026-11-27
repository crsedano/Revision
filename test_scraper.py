"""
Script de prueba local del scraper.
Uso: python test_scraper.py ABC123

NOTA: El browser se abre visible. Cuando aparezca el checkbox
"Verifique que es un ser humano", haz click en él para pasar el CAPTCHA.
El scraper continuará automáticamente al detectar el token.
"""
import asyncio
import sys
import json
from pathlib import Path

from scraper.browser import scrape_plate


async def main(placa: str):
    print(f"\nConsultando placa: {placa}")

    print("Paso 1: Scraping SUNARP...")
    image_bytes = await scrape_plate(placa)
    print(f"  Imagen obtenida: {len(image_bytes)} bytes")

    out_img = Path(f"resultado_{placa}.png")
    out_img.write_bytes(image_bytes)
    print(f"  Imagen guardada: {out_img}")

    # OCR — solo si Tesseract está instalado
    try:
        from scraper.ocr import process_image
        print("\nPaso 2: OCR...")
        result = process_image(image_bytes)
        print("\n=== TEXTO COMPLETO ===")
        print(result["texto_completo"])
        print("\n=== CAMPOS EXTRAÍDOS ===")
        print(json.dumps(result["campos"], ensure_ascii=False, indent=2))
    except Exception as e:
        if "TesseractNotFound" in str(type(e).__name__) or "tesseract" in str(e).lower():
            print("\n[OCR omitido] Tesseract no instalado en Windows.")
            print("Instalar desde: https://github.com/UB-Mannheim/tesseract/wiki")
            print(f"La imagen del resultado fue guardada en: {out_img}")
        else:
            raise


if __name__ == "__main__":
    placa = sys.argv[1] if len(sys.argv) > 1 else "ABC-123"
    asyncio.run(main(placa))
