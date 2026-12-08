// A fake ord server: the recursive endpoints the inscriptions use, served
// from fixtures.json (made by ordinals/build.mjs) instead of a chain.
//
//   node ordinals/mock-ord/server.js          the parent, viewer v1, the souls
//   node ordinals/mock-ord/server.js --v2     the same, with viewer v2 on the sat
//   PORT=8090 node ordinals/mock-ord/server.js
//
// Then open http://localhost:8080/ (it leads to the parent's /content page).
// Like ord, every /content response carries a Content-Security-Policy that
// lets a page load only from this server, so a stray request to anywhere
// else fails in the browser console.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import process from "node:process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const ROOT = path.join(__dirname, "..", "..");
const fixtures = JSON.parse(fs.readFileSync(path.join(__dirname, "fixtures.json"), "utf8"));
const V2 = process.argv.includes("--v2");
const PORT = Number(process.env.PORT) || 8080;

const all = fixtures.inscriptions.filter((x) => V2 || !x.onlyWithV2);
const byId = new Map(all.map((x) => [x.id, x]));
const bySat = new Map();
const children = new Map();
for (const x of all) {
  if (!bySat.has(x.sat)) bySat.set(x.sat, []);
  bySat.get(x.sat).push(x.id);
  if (x.parent) {
    if (!children.has(x.parent)) children.set(x.parent, []);
    children.get(x.parent).push(x.id);
  }
}

// Text is kept brotli-compressed, as `ord wallet inscribe --compress` keeps
// it, and sent that way to any browser that says it takes br.
const bodies = new Map();
function bodyOf(x) {
  if (!bodies.has(x.id)) {
    const raw = fs.readFileSync(path.join(ROOT, x.file));
    const packable = !/^(image|font)\//.test(x.contentType);
    const packed = packable ? zlib.brotliCompressSync(raw, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11 } }) : null;
    bodies.set(x.id, packed && packed.length < raw.length ? { raw, packed } : { raw, packed: null });
  }
  return bodies.get(x.id);
}

// The same policy ord sends with /content: nothing from anywhere else.
const CSP = "default-src 'self' 'unsafe-eval' 'unsafe-inline' data: blob:";

function send(res, status, body, headers = {}) {
  res.writeHead(status, { "access-control-allow-origin": "*", "cache-control": "no-store", ...headers });
  res.end(body);
}
const json = (res, value, status = 200) => send(res, status, JSON.stringify(value), { "content-type": "application/json" });
const notFound = (res, what) => send(res, 404, `${what} not found`, { "content-type": "text/plain" });

const routes = [
  // The raw file, brotli if the browser takes it.
  [/^\/content\/([0-9a-f]{64}i\d+)$/, (req, res, id) => {
    const x = byId.get(id);
    if (!x) return notFound(res, "inscription");
    const { raw, packed } = bodyOf(x);
    const takesBr = /\bbr\b/.test(req.headers["accept-encoding"] || "");
    const headers = { "content-type": x.contentType, "content-security-policy": CSP };
    if (packed && takesBr) send(res, 200, packed, { ...headers, "content-encoding": "br" });
    else send(res, 200, raw, headers);
  }],
  // Children, a hundred to a page, oldest first.
  [/^\/r\/children\/([0-9a-f]{64}i\d+)(?:\/(\d+))?$/, (req, res, id, page = "0") => {
    const list = children.get(id) || [];
    const at = Number(page) * 100;
    json(res, { ids: list.slice(at, at + 100), more: list.length > at + 100, page: Number(page) });
  }],
  // A block's hash, as a JSON string.
  [/^\/r\/blockhash\/(\d+)$/, (req, res, height) => {
    const hash = fixtures.blockhashes[height];
    hash ? json(res, hash) : notFound(res, "block");
  }],
  // Metadata: the CBOR as a JSON string of hex.
  [/^\/r\/metadata\/([0-9a-f]{64}i\d+)$/, (req, res, id) => {
    const x = byId.get(id);
    x && x.metadata ? json(res, x.metadata) : notFound(res, "metadata");
  }],
  // The inscriptions on a sat, by index; a negative index counts from the newest.
  [/^\/r\/sat\/(\d+)\/at\/(-?\d+)$/, (req, res, sat, index) => {
    const list = bySat.get(Number(sat)) || [];
    const k = Number(index) < 0 ? list.length + Number(index) : Number(index);
    json(res, { id: list[k] ?? null });
  }],
  [/^\/r\/inscription\/([0-9a-f]{64}i\d+)$/, (req, res, id) => {
    const x = byId.get(id);
    if (!x) return notFound(res, "inscription");
    json(res, {
      id: x.id,
      number: x.number,
      height: x.height,
      sat: x.sat,
      content_type: x.contentType,
      content_length: bodyOf(x).raw.length,
      timestamp: 1_796_083_200 + x.number * 600,
    });
  }],
  // Parents, as real ord gives them: not a field of /r/inscription.
  [/^\/r\/parents\/([0-9a-f]{64}i\d+)(?:\/(\d+))?$/, (req, res, id, page = "0") => {
    const x = byId.get(id);
    if (!x) return notFound(res, "inscription");
    json(res, { ids: x.parent && page === "0" ? [x.parent] : [], more: false, page_index: Number(page) });
  }],
  // Not ord: the front door, which leads to the parent.
  [/^\/$/, (req, res) => send(res, 302, "", { location: `/content/${fixtures.parent}` })],
];

http
  .createServer((req, res) => {
    const url = new URL(req.url, "http://localhost");
    for (const [pattern, handle] of routes) {
      const m = url.pathname.match(pattern);
      if (m) return handle(req, res, ...m.slice(1));
    }
    notFound(res, url.pathname);
  })
  .listen(PORT, () => {
    console.log(`mock ord on http://localhost:${PORT}/  (${all.length} inscriptions, viewer ${V2 ? "v2" : "v1"} newest on the parent's sat)`);
  });
