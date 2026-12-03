"""Pull the fifty paintings' pictures and names out of The Impasto Bestiary.

Run again whenever the Bestiary file changes:
    python -I souls-tools/bestiary-extract.py "The Impasto Bestiary.html" public/souls/bestiary
"""
import base64
import io
import json
import sys

source, out = sys.argv[1], sys.argv[2]
page = io.open(source, encoding="utf-8", errors="replace").read()
start = page.index("const META = [") + len("const META = ")
end = page.index("}];", start) + 2
paintings = json.loads(page[start:end])
index = []
for n, painting in enumerate(paintings, 1):
    name = f"{n:02d}.jpg"
    with open(f"{out}/{name}", "wb") as picture:
        picture.write(base64.b64decode(painting["thumb"].split(",", 1)[1]))
    index.append({"id": painting["id"], "name": painting["name"], "what": painting["what"], "file": name})
with io.open(f"{out}/index.json", "w", encoding="utf-8", newline="\n") as listing:
    json.dump(index, listing, ensure_ascii=False, indent=1)
print(len(index), "paintings written to", out)
