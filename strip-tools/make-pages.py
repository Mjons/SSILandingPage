"""Makes the web pictures of the front page's strip, "Alone by Design".

    python strip-tools/make-pages.py "L:/Projects_claudecode/Comic-ProV2/comics/ssi-alone-by-design"

The comic is exported from Panel Haus as page-01.png, page-02.png and so on,
each 1350 by 4800. This writes every page into public/strip/ as WebP at three
widths, which the front page offers to the browser to choose from. Run it
again whenever the comic changes. If the number of pages changes, PAGES in
src/strip.js has to change with it.

It needs Python with Pillow.
"""

import sys
from pathlib import Path

from PIL import Image

WIDTHS = (1350, 900, 675)
QUALITY = 80

if len(sys.argv) != 2:
    sys.exit(__doc__)

source = Path(sys.argv[1])
out = Path(__file__).resolve().parent.parent / "public" / "strip"
out.mkdir(parents=True, exist_ok=True)

pages = sorted(source.glob("page-*.png"))
if not pages:
    sys.exit(f"No page-NN.png files in {source}")

for old in out.glob("p*.webp"):
    old.unlink()

total = 0
for page in pages:
    number = page.stem.split("-")[1]
    picture = Image.open(page).convert("RGB")
    for width in WIDTHS:
        height = round(picture.height * width / picture.width)
        sized = picture if width == picture.width else picture.resize((width, height), Image.LANCZOS)
        target = out / f"p{number}-{width}.webp"
        sized.save(target, "WEBP", quality=QUALITY, method=6)
        total += target.stat().st_size
    print(f"page {number}: {picture.width} by {picture.height}")

print(f"{len(pages)} pages, {total / 1e6:.1f} MB in {out}")
