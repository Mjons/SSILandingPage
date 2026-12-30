# python3 calendar/covers.py <folder of day-NN-*.png> : two web sizes of every
# cover for sealing, and a blurred one the closed card shows before its day.
# The files count from day-00, the calendar from day 1.
import glob, os, re, sys
from PIL import Image, ImageFilter

here = os.path.dirname(os.path.abspath(__file__))
out = os.path.join(here, "plain", "covers")
# The blurred ones are public from the start, so they are made too soft to
# read: 240 wide, blurred by a twentieth of that. Named by morning, as the
# open covers are.
blur = os.path.join(here, "..", "public", "tuesday", "blur")
FIRST_MORNING = 846
os.makedirs(out, exist_ok=True)
os.makedirs(blur, exist_ok=True)
for f in sorted(glob.glob(os.path.join(sys.argv[1], "day-*.png"))):
    n = int(re.match(r"day-(\d+)", os.path.basename(f)).group(1)) + 1
    im = Image.open(f).convert("RGB")
    for w in (480, 960):
        im.resize((w, round(im.height * w / im.width)), Image.LANCZOS).save(f"{out}/{n:02}-{w}.webp", quality=80, method=4)
    soft = im.resize((240, round(im.height * 240 / im.width)), Image.LANCZOS).filter(ImageFilter.GaussianBlur(12))
    soft.save(f"{blur}/{FIRST_MORNING + n - 1}.webp", quality=60, method=6)
    print(n, os.path.basename(f))
