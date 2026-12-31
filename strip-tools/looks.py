# python strip-tools/looks.py <folder> : the pictures for "one shot, eight
# looks" on the rack (public/looks/). The folder holds one action shot of the
# ape drawn eight ways, lined up pixel for pixel (linocut.png, pixel.png ...),
# and ape-lift.png, the ape cut out of the shot.
#
# The page lays the eight looks over each other and shows each through a
# slanted strip, so they are all cut here to one shape: the inside of the panel
# and the parts of the ape that leave it. frame.webp goes under them: the red
# shadow, the cream frame, the cream edge round the ape where he is out of the
# panel, and black behind everything, which shows as the line between strips.
import os, sys
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

SRC = sys.argv[1]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "looks")
os.makedirs(OUT, exist_ok=True)

# Left to right on the page. The files are numbered, not named.
STYLES = ["linocut", "pixel", "manga", "pop", "clay", "neon", "glass", "woodblock"]
W, H = 3000, 1000                     # the drawing board; src/App.jsx knows these numbers too
PANEL = (60, 112, 2940, 900)          # left, top, right, bottom
FRAME = 10                            # the cream line round the panel, half in and half out
ART = (2592, 864)
LIFT_AT = (417, 4)                    # where ape-lift.png sits on the art
SHADOW = 22
CREAM, RED, INK = (243, 231, 207), (194, 42, 42), (12, 12, 12)
LOOK_WIDTH, FRAME_WIDTH = 1800, 2400

art_w = round(ART[0] * H / ART[1])

def on_board(img):
    out = Image.new(img.mode, (W, H))
    out.paste(img.resize((art_w, H), Image.LANCZOS), (0, 0))
    return out

px0, py0, px1, py1 = PANEL
half = FRAME // 2

# ---- the ape's outline, from the lift ----
alpha = Image.new("L", ART)
alpha.paste(Image.open(os.path.join(SRC, "ape-lift.png")).getchannel("A"), LIFT_AT)
solid = np.asarray(on_board(alpha)) > 128
labels, count = ndimage.label(solid)
if count > 1:   # keep the ape, drop the loose cups that came with him
    solid = labels == (1 + np.argmax(ndimage.sum(solid, labels, range(1, count + 1))))
solid = ndimage.binary_fill_holes(solid)
grow = lambda m, r: ndimage.binary_dilation(m, iterations=r)
shrink = lambda m, r: ndimage.binary_erosion(m, iterations=r)

def rect(x0, y0, x1, y1):
    m = np.zeros((H, W), bool)
    m[y0:y1, x0:x1] = True
    return m

def moved(m, d):
    out = np.zeros_like(m)
    out[d:, d:] = m[:-d, :-d]
    return out

inside = rect(px0 + half, py0 + half, px1 - half, py1 - half)
framed = rect(px0 - half, py0 - half, px1 + half, py1 + half)
picture = inside | shrink(solid, 4)               # what every look shows
edge = framed | (grow(solid, 13) & ~inside)       # cream: the frame, and round the ape outside it
black = inside | (grow(solid, 4) & ~inside)       # behind the looks

soft = lambda m: Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2))
full = lambda colour: Image.new("RGB", (W, H), colour)

# ---- the frame ----
frame = Image.new("RGBA", (W, H), (0, 0, 0, 0))
for colour, mask in ((RED, moved(edge, SHADOW)), (CREAM, edge), (INK, black)):
    frame.paste(full(colour), (0, 0), soft(mask))
frame.resize((FRAME_WIDTH, FRAME_WIDTH * H // W), Image.LANCZOS).save(
    os.path.join(OUT, "frame.webp"), lossless=True, method=6)

# ---- the looks ----
cut = soft(picture)
for i, name in enumerate(STYLES, 1):
    look = on_board(Image.open(os.path.join(SRC, f"{name}.png")).convert("RGB"))
    look = Image.composite(look, full(INK), cut)     # black under the see-through edge, so no pale fringe
    look.putalpha(cut)
    look.resize((LOOK_WIDTH, LOOK_WIDTH * H // W), Image.LANCZOS).save(
        os.path.join(OUT, f"{i}.webp"), quality=80, method=6)

for f in sorted(os.listdir(OUT)):
    print(f, os.path.getsize(os.path.join(OUT, f)) // 1024, "KB")
