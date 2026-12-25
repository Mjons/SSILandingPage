// Fetches the covers and opening pages of The Debugger for the front page.
//
//   node strip-tools/get-debugger.mjs
//
// Panel Haus moves a comic's pictures to a new address every time the comic is
// published again, and the old address stops working. So the front page keeps
// its own copies in public/debugger/. Run this after an issue is republished,
// or after ISSUES below changes. It prints each issue's page count and picture
// size, which ISSUES in src/App.jsx has to agree with.
//
// It needs Node 22 or later. It installs nothing.

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

// The key each issue has in src/App.jsx, and its page on Panel Haus.
const ISSUES = {
  one: "the-debugger-issue-one-hold-on-new-edition",
  two: "the-debugger-issue-two-let-go-new-edition",
  three: "the-debugger-issue-three-same-again-new-edition",
};

// The cover at two widths, and the three pages after it small.
const PICTURES = [
  ["p0", 480],
  ["p0", 960],
  ["p1", 480],
  ["p2", 480],
  ["p3", 480],
];

const out = resolve(dirname(fileURLToPath(import.meta.url)), "../public/debugger");
mkdirSync(out, { recursive: true });
const headers = { "user-agent": "Mozilla/5.0 (front page picture fetch)" };

// Width and height from a WebP file's own header.
function sizeOf(bytes) {
  const kind = bytes.toString("latin1", 12, 16);
  if (kind === "VP8X") return [1 + bytes.readUIntLE(24, 3), 1 + bytes.readUIntLE(27, 3)];
  if (kind === "VP8 ") return [bytes.readUInt16LE(26) & 0x3fff, bytes.readUInt16LE(28) & 0x3fff];
  if (kind === "VP8L") {
    const bits = bytes.readUInt32LE(21);
    return [1 + (bits & 0x3fff), 1 + ((bits >> 14) & 0x3fff)];
  }
  return [0, 0];
}

for (const [key, slug] of Object.entries(ISSUES)) {
  const page = await fetch(`https://panel.haus/read/comic/${slug}`, { headers });
  if (!page.ok) throw new Error(`${slug}: the reader page answered ${page.status}`);
  const html = await page.text();

  // The share picture's address names this comic's own folder of pictures.
  const media = html.match(/og:image" content="(https:\/\/media\.panel\.haus\/pub\/[^/]+\/v\d+)\//)?.[1];
  if (!media) throw new Error(`${slug}: could not find where its pictures are kept`);
  const folder = media.split("/pub/")[1];
  const pages = new Set(html.match(new RegExp(`${folder}/p\\d+-`, "g")) ?? []).size;

  let size = [0, 0];
  for (const [name, width] of PICTURES) {
    const picture = await fetch(`${media}/${name}-${width}.webp`, { headers });
    if (!picture.ok) throw new Error(`${media}/${name}-${width}.webp answered ${picture.status}`);
    const bytes = Buffer.from(await picture.arrayBuffer());
    writeFileSync(resolve(out, `${key}-${name}-${width}.webp`), bytes);
    if (name === "p0" && width === 960) size = sizeOf(bytes);
  }
  console.log(`${key}: ${pages} pages, cover ${size[0]} by ${size[1]}, from ${media}`);
}
