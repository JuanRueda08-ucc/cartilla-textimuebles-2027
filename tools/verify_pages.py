"""Comprueba que cada public/pages/pNN.webp es idéntico, píxel a píxel, a la
página correspondiente del PDF renderizada como en tools/extract_pages.py.

Uso:
    python tools/verify_pages.py "cartilla ecuador 31 de agosto.pdf"

Sale con código 1 si alguna página difiere o falta.
"""

import sys
from pathlib import Path

import pymupdf
from PIL import Image, ImageChops

ROOT = Path(__file__).resolve().parent.parent
PAGES = ROOT / "public" / "pages"
NATIVE_HEIGHT_PX = 1890


def main(pdf_path: str) -> int:
    doc = pymupdf.open(pdf_path)
    bad = []
    for i, page in enumerate(doc, start=1):
        f = PAGES / f"p{i:02d}.webp"
        if not f.exists():
            bad.append(f"{f.name}: falta")
            continue
        zoom = NATIVE_HEIGHT_PX / page.rect.height
        pix = page.get_pixmap(matrix=pymupdf.Matrix(zoom, zoom), alpha=False)
        ref = Image.frombytes("RGB", (pix.width, pix.height), pix.samples)
        img = Image.open(f).convert("RGB")
        if ref.size != img.size:
            bad.append(f"{f.name}: tamaño {img.size} != {ref.size}")
        elif ImageChops.difference(ref, img).getbbox():
            bad.append(f"{f.name}: píxeles distintos")
    extra = len(list(PAGES.glob("p*.webp"))) - doc.page_count
    if extra > 0:
        bad.append(f"{extra} imagen(es) de más en public/pages")
    for b in bad:
        print("ERROR", b)
    print(f"{doc.page_count - len(bad)}/{doc.page_count} páginas idénticas al PDF")
    return 1 if bad else 0


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    sys.exit(main(sys.argv[1]))
