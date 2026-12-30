"""Rasterize the actual Phantom export for the last shot."""
from pathlib import Path
import pypdfium2 as pdfium

root = Path("node_modules/.studio/frames")
doc = pdfium.PdfDocument(root / "audit.pdf")
for index, page in enumerate(doc):
    page.render(scale=2.5).to_pil().save(root / f"page{index}.png")
    print(index, page.get_size())
