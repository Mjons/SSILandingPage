# python3 calendar/covers.py <folder of day-NN-*.png> : two web sizes of every cover.
# The files count from day-00, the calendar from day 1.
import glob, os, re, sys
from PIL import Image

out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "plain", "covers")
os.makedirs(out, exist_ok=True)
for f in sorted(glob.glob(os.path.join(sys.argv[1], "day-*.png"))):
    n = int(re.match(r"day-(\d+)", os.path.basename(f)).group(1)) + 1
    im = Image.open(f).convert("RGB")
    for w in (480, 960):
        im.resize((w, round(im.height * w / im.width)), Image.LANCZOS).save(f"{out}/{n:02}-{w}.webp", quality=80, method=4)
    print(n, os.path.basename(f))
