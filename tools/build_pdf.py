"""Genera la versión descargable (ligera) del PDF de la cartilla.

Uso:
    python tools/build_pdf.py "cartilla ecuador 31 de agosto.pdf" [calidad]

El PDF original pesa ~184 MB porque cada página es un PNG sin compresión
con pérdida; supera el límite de 100 MB por archivo de GitHub, así que no
puede publicarse desde el repo. Este script crea una copia con las mismas
58 páginas, el mismo tamaño de página y la misma resolución (1535 x 1890 px
por página), pero con las imágenes en JPEG de alta calidad.

Salida: public/descargas/catalogo-textimuebles-ecuador.pdf
Calidad JPEG por defecto: 85 (visualmente indistinguible al leer).
"""

import io
import sys
from pathlib import Path

import pymupdf
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "descargas" / "catalogo-textimuebles-ecuador.pdf"


def main(pdf_path: str, quality: int = 85) -> None:
    src = pymupdf.open(pdf_path)
    dst = pymupdf.open()
    for page in src:
        xref = page.get_images(full=True)[0][0]
        rect = page.get_image_rects(xref)[0]  # posición exacta de la imagen
        info = src.extract_image(xref)
        img = Image.open(io.BytesIO(info["image"])).convert("RGB")
        buf = io.BytesIO()
        img.save(buf, "JPEG", quality=quality, optimize=True, progressive=True, subsampling=0)
        new = dst.new_page(width=page.rect.width, height=page.rect.height)
        new.insert_image(rect, stream=buf.getvalue())
    dst.set_metadata({
        "title": "Catálogo Textimuebles de Colombia · Ecuador",
        "author": "Textimuebles de Colombia",
        "subject": "Líneas Hogar, Colchones, Oficina e Insumos",
    })
    OUT.parent.mkdir(parents=True, exist_ok=True)
    dst.save(OUT, garbage=4, deflate=True)
    mb = OUT.stat().st_size / 1024 / 1024
    print(f"{dst.page_count} páginas, calidad {quality} -> {OUT.name} ({mb:.1f} MB)")


if __name__ == "__main__":
    if len(sys.argv) not in (2, 3):
        sys.exit(__doc__)
    main(sys.argv[1], int(sys.argv[2]) if len(sys.argv) == 3 else 85)
