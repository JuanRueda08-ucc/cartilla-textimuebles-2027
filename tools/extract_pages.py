"""Extrae las páginas del PDF de la cartilla a imágenes WebP para el visor web.

Uso:
    python tools/extract_pages.py "cartilla ecuador 31 de agosto.pdf"

Genera:
    public/pages/pNN.webp   página completa, WebP SIN PÉRDIDA (pixel perfect)
    public/thumbs/pNN.webp  miniatura (solo navegación, con pérdida)

Cada página del PDF es una única imagen aplanada (exportada desde Illustrator)
de 1535x1890 px colocada sobre una página de 548x680.4 pt. Se renderiza la
página a la densidad nativa de esa imagen (1890 px de alto), de modo que el
resultado es exactamente lo que muestra un visor de PDF, sin escalar de más
ni de menos.
"""

import sys
from pathlib import Path

import pymupdf
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
PAGES = ROOT / "public" / "pages"
THUMBS = ROOT / "public" / "thumbs"
NATIVE_HEIGHT_PX = 1890  # alto en px de la imagen embebida en cada página
THUMB_WIDTH = 480


def main(pdf_path: str) -> None:
    PAGES.mkdir(parents=True, exist_ok=True)
    THUMBS.mkdir(parents=True, exist_ok=True)
    doc = pymupdf.open(pdf_path)
    for i, page in enumerate(doc, start=1):
        zoom = NATIVE_HEIGHT_PX / page.rect.height
        pix = page.get_pixmap(matrix=pymupdf.Matrix(zoom, zoom), alpha=False)
        img = Image.frombytes("RGB", (pix.width, pix.height), pix.samples)
        name = f"p{i:02d}.webp"
        img.save(PAGES / name, "WEBP", lossless=True, method=6)
        th_h = round(img.height * THUMB_WIDTH / img.width)
        img.resize((THUMB_WIDTH, th_h), Image.LANCZOS).save(
            THUMBS / name, "WEBP", quality=85, method=6
        )
        print(f"{name}  {img.width}x{img.height}")
    print(f"{doc.page_count} páginas -> {PAGES}")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
