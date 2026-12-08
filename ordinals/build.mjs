// Builds every file that will be inscribed, and the fake chain that serves
// them, from the live site's files and ordinals/src.
//
//   node ordinals/build.mjs              build with fixture inscription IDs
//   node ordinals/build.mjs --ids x.json build with real IDs (signet): no fake
//                                        chain, and a list of which files
//                                        are ready to inscribe next
//   ... --draws batches/<b>/draws.json   add the souls a real batch drew
//                                        (made by ordinals/draw-batch.mjs)
//
// Writes ordinals/inscriptions/ (the files to inscribe), ordinals/mock-ord/
// fixtures.json (the fake chain), and ordinals/SIZES.md (raw and brotli
// sizes). Nothing outside ordinals/ is written.
import { readFileSync, writeFileSync, mkdirSync, existsSync, rmSync, readdirSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { brotliCompressSync, constants } from "node:zlib";
import vm from "node:vm";
import { encode, decode } from "./lib/cbor.mjs";
import { draw, drawOnce, drawHeightOf, drawListMeta } from "./lib/draw.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..");
const SOULS = join(ROOT, "public", "souls");
const SRC = join(HERE, "src");
const OUT = join(HERE, "inscriptions");
// Text is read with Unix line endings, as the repo keeps it, whatever the
// checkout did: Git on Windows (core.autocrlf) hands out CRLF, and an
// inscription must be the same bytes on every machine.
const lf = (buf) => Buffer.from(buf.toString("utf8").replace(/\r\n/g, "\n"), "utf8");
const read = (p) => lf(readFileSync(p)).toString("utf8");
const sha = (s) => createHash("sha256").update(s).digest("hex");
const write = (p, data) => {
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, data);
};

// ── Inscription IDs ─────────────────────────────────────────────────────
// Every file is named by a key (its path under inscriptions/, or
// portrait/<file> for a stand-in painting). In the fixture chain its ID is
// made from that key. With --ids, real IDs are read from a file instead.
const idsArg = process.argv.indexOf("--ids");
const realIds = idsArg > 0 ? JSON.parse(read(process.argv[idsArg + 1])) : null;
// Inscribing goes in steps, each needing the IDs of the step before, so a
// missing ID is not an error: it leaves a mark in the file, and the build
// ends by listing which files are whole and which are still waiting.
const MISSING = (key) => `__NO_ID_YET(${key})__`;
const idOf = (key) => {
  // A cheap first run: "portrait/*" and "portrait/thumb/*" in the ids file
  // name one image that stands in for every painting not listed itself.
  if (realIds) return realIds[key] || realIds[key.startsWith("portrait/thumb/") ? "portrait/thumb/*" : key.startsWith("portrait/") ? "portrait/*" : key] || MISSING(key);
  return sha(`ssi-fixture:${key}`) + "i0";
};
const drawsArg = process.argv.indexOf("--draws");
const realDraws = drawsArg > 0 ? JSON.parse(read(process.argv[drawsArg + 1])) : null;
const fill = (text) =>
  text.replace(/\{\{id:([^}]+)\}\}/g, (_, key) => idOf(key)).replace(/\{\{(\w+)\}\}/g, (all, name) => {
    if (!(name in VALUES)) throw new Error(`Nothing to put in ${all}`);
    return VALUES[name];
  });

// The parent's sat: one mined on Dec 1, 2026 (decision 11). A made-up
// number until the real sat is bought.
// With --ids, the sat the parent will be inscribed on: "sat" in that file.
const SAT = realIds?.sat ?? 1_987_654_321_098_765;
// No "sat" in that file yet: the loader waits, like a file missing an ID.
const VALUES = { sat: realIds && realIds.sat == null ? MISSING("sat") : String(SAT), parent: idOf("parent-loader.html") };

rmSync(OUT, { recursive: true, force: true });

// ── The library: inscribed once, read by every page through /content ──
// sheet.js, byte for byte. It is the specification and never changes.
// It must match the copy Git keeps (the one the live site serves), so it
// is checked against Git's own hash of that file when Git is there.
const sheetBytes = lf(readFileSync(join(SOULS, "sheet.js")));
write(join(OUT, "library/sheet.js"), sheetBytes);
if (!readFileSync(join(OUT, "library/sheet.js")).equals(sheetBytes)) throw new Error("sheet.js changed on the way");
{
  const blob = (buf) => createHash("sha1").update(`blob ${buf.length}\0`).update(buf).digest("hex");
  let kept = null;
  try {
    kept = execFileSync("git", ["rev-parse", "HEAD:public/souls/sheet.js"], { cwd: ROOT, encoding: "utf8" }).trim();
  } catch {
    console.warn("Git is not here: sheet.js not checked against the repo's copy.");
  }
  if (kept && blob(sheetBytes) !== kept) throw new Error("library/sheet.js is not byte for byte the sheet.js in the repo");
}
write(join(OUT, "library/key.js"), lf(readFileSync(join(ROOT, "public", "key.js"))));

// The paintings stand in for portraits until the portrait engine (Phase
// 4). They are only fixtures: each is served by the mock as an
// inscription, full size and thumbnail, and never inscribed from here.
const bestiary = JSON.parse(read(join(SOULS, "bestiary/index.json")));
const portraitKey = (file) => `portrait/${file}`;
const thumbKey = (file) => `portrait/thumb/${file}`;
write(
  join(OUT, "library/bestiary.json"),
  JSON.stringify(bestiary.map((p) => ({ id: p.id, name: p.name, what: p.what, full: idOf(portraitKey(p.file)), thumb: idOf(thumbKey(p.file)) }))),
);

// The sheet formula, run here the way the browser runs it.
const sheetContext = vm.createContext({});
const { sheetOf } = vm.runInContext(read(join(SOULS, "sheet.js")) + "\n;({ sheetOf })", sheetContext);
const MOTES = 400_000;
const sheetFor = (n) => sheetOf(Math.floor((n - 1) / MOTES), (n - 1) % MOTES);

// ── The first fifty and their lives ────────────────────────────────────
const showcase = JSON.parse(read(join(SOULS, "showcase.json")));
const parseLife = (md) =>
  md
    .replace(/\r\n/g, "\n")
    .split(/^## /m)
    .slice(1)
    .map((block) => {
      const lines = block.split("\n");
      const [, age, title] = lines[0].match(/^Age (\d+) · (.+)$/) || [];
      const body = lines.slice(1).join("\n").trim();
      const withLine = (body.match(/^With: (.+)$/m) || [])[1] || "";
      const paras = body
        .replace(/^With: .+$/m, "")
        .split(/\n\s*\n/)
        .map((t) => t.replace(/^[>#]+\s*/gm, "").replace(/[*_]/g, "").trim())
        .filter(Boolean);
      return { age: +age, title, with: withLine, paras };
    })
    .filter((m) => m.age);

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const attr = (s) => esc(s).replace(/"/g, "&quot;");
const commas = (n) => n.toLocaleString("en-US");

// One soul's page: its portrait first, then its nine moments, then its
// nine weeks. Everything shared is in library/soul.css and soul.js.
function soulPage({ n, name, years, place, painting, moments, weeks }) {
  const p = bestiary.find((b) => b.id === painting) || bestiary[0];
  const life = moments
    .map(
      (m) =>
        `<section><h2><small>Age ${m.age}</small>${esc(m.title)}</h2>` +
        (m.with && m.with !== "no one" ? `<p class=w>with ${esc(m.with)}` : "") +
        m.paras.map((t) => `<p>${esc(t)}`).join("") +
        `</section>`,
    )
    .join("");
  // TODO(open): weekly or own pace (decision 16). Until it is settled the
  // page lists all nine weeks and marks none as this one.
  const practice = weeks
    ? `<section class=c><h2>Nine weeks</h2><p>one moment a week · a question · a small thing to do</p><ol>` +
      weeks.map((w) => `<li><h3>age ${w.age} · ${esc(w.title)}</h3><p class=q>${esc(w.prompt)}<p class=d>${esc(w.practice)}`).join("") +
      `</ol></section>`
    : `<section class=c><h2>Nine weeks</h2><p>not drafted yet · prototype</p></section>`;
  return (
    `<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1">` +
    `<title>${esc(name)} · #${commas(n)}</title>` +
    `<link rel=stylesheet href=/content/${idOf("library/soul.css")}><script src=/content/${idOf("library/soul.js")} defer></script>` +
    `<body data-n=${n}>` +
    `<figure class=p><img src=/content/${idOf(portraitKey(p.file))} alt="${attr(`${p.name}: ${p.what}, painted in thick brush strokes`)}"></figure>` +
    `<header><p class=k>#${commas(n)}</p><h1>${esc(name)}</h1><p class=y>${esc(years)} · ${esc(place)}</p></header>` +
    `<article>${life}</article>${practice}`
  );
}

// Marketplace filters. TODO(Michael): regions are the sheet's own words
// for now ("west Norway"); a coarser list may filter better.
const traitsOf = (sheet, born) => ({
  century: `${Math.floor(born / 100) * 100}s`,
  region: sheet.where.split(", ").slice(1).join(", "),
  kind: sheet.kind,
  theme: sheet.returns,
});
const bornOf = (years) => Number((String(years).match(/\d{4}/) || [0])[0]);

const curriculumOf = (n) => {
  const file = join(SRC, "curriculum", `${n}.json`);
  return existsSync(file) ? JSON.parse(read(file)).weeks : null;
};

const souls = []; // { key, n, meta, html }
for (const entry of showcase) {
  const moments = parseLife(read(join(SOULS, "lives", `${entry.n}.md`)));
  if (moments.length !== 9) throw new Error(`Life ${entry.n} has ${moments.length} moments`);
  const weeks = curriculumOf(entry.n);
  if (weeks) weeks.forEach((w, k) => {
    if (w.age !== moments[k].age || w.title !== moments[k].title) throw new Error(`Curriculum ${entry.n} week ${k + 1} does not match its moment`);
  });
  const formula = sheetFor(entry.n);
  const sheet = { lived: formula.lived, where: formula.where, kind: formula.kind, returns: formula.returns, recurs: formula.recurs, ...entry.sheet };
  souls.push({
    key: `souls/${entry.n}`,
    n: entry.n,
    html: soulPage({ ...entry, moments, weeks }),
    meta: {
      n: entry.n,
      // The first fifty were written before any chain: no block, no
      // payment, no draw. The viewer accepts this season only for their
      // fifty numbers. See README.
      season: "genesis",
      drawHeight: null,
      paymentTxid: null,
      sheetVersion: 1,
      name: entry.name,
      years: entry.years,
      place: entry.place,
      ages: entry.ages,
      painting: entry.painting,
      // A life written before the formula keeps the sheet it was written from.
      sheet: entry.sheet,
      look: entry.look,
      traits: traitsOf(sheet, bornOf(entry.years)),
    },
  });
}
const GENESIS = showcase.map((e) => e.n);

// ── Draw lists, and souls that test the draw ───────────────────────────
// One batch, drawn the way the unlock service will draw it (decision 42):
// a draw list naming its payments, inscribed at LIST_HEIGHT as a child of
// the parent, then souls A and B numbered by the next block. Six fakes
// that must stay dark, one for each way to cheat. TODO(open): season names.
// Decision 8 says seasons until 10,000 souls are lit, then open forever;
// these carry the made-up season "test".
const HEIGHT = 925_000;
const LIST_HEIGHT = HEIGHT;
const blockhashes = {};
const blockAt = (h) => (blockhashes[h] ||= sha(`ssi-fixture-block:${h}`));
const isLit = new Set(GENESIS);
const pay = (k) => sha(`ssi-fixture-payment:${k}`);
const lists = [];
function drawList(tag, { height, payments, child = true }) {
  const meta = drawListMeta(tag, payments);
  lists.push({
    key: `draw-lists/${tag}`,
    height,
    child,
    text: `Ten Billion Souls, draw list ${tag}.\n${payments.length} payments, numbered by the hash of block ${drawHeightOf(height)}.\n`,
    meta,
    readable: { ...meta, payments },
  });
  return idOf(`draw-lists/${tag}`);
}
function testSoul(tag, { n, season = "test", list, drawHeight, paymentTxid, label }) {
  const formula = sheetFor(n);
  const moments = formula.recipe.ages.map((age, k) => ({
    age,
    title: `Moment ${k + 1}`,
    with: "no one",
    paras: [`${label} No life is written here: this page only tests the draw.`],
  }));
  const painting = bestiary[Math.floor(formula.portrait * bestiary.length)].id;
  const name = `Test ${tag}`;
  souls.push({
    key: `souls/test-${tag}`,
    n,
    test: label,
    html: soulPage({ n, name, years: formula.lived.replace(" to ", "–"), place: formula.where, painting, moments, weeks: null }),
    meta: { n, season, list, drawHeight, paymentTxid, sheetVersion: 1, name, years: formula.lived.replace(" to ", "–"), place: formula.where, ages: formula.recipe.ages, painting, traits: traitsOf(formula, formula.born) },
  });
}
const drawn = [];
// A real batch, drawn by draw-batch.mjs from a list already on chain.
if (realDraws)
  realDraws.souls.forEach((s, k) => {
    isLit.add(s.n);
    testSoul(`${realDraws.batch}-${k + 1}`, { n: s.n, list: realDraws.list, drawHeight: realDraws.drawHeight, paymentTxid: s.paymentTxid, label: `On draw list ${realDraws.batch}, drawn from block ${realDraws.drawHeight}, counter ${s.counter}: this one should be lit.` });
  });
// The same tricks as the fake chain's, built against a real batch, so a real
// ord can be seen to refuse them: --fakes with --draws. Inscribe each with
// --parent like any soul; all of them should stay dark. The stray list is
// inscribed WITHOUT --parent, and its ID goes in the ids file as
// "draw-lists/stray" before its soul is built.
if (realDraws && process.argv.includes("--fakes")) {
  const { batch: b, blockhash: hash, drawHeight, list } = realDraws;
  const made = (tag) => sha(`ssi-fake:${b}:${tag}`);
  const fresh = (paymentTxid) => draw(hash, paymentTxid, (x) => isLit.has(x)).n;
  const spare = (paymentTxid) => {
    for (let counter = 1; ; counter++) {
      const n = drawOnce(hash, paymentTxid, counter);
      if (!isLit.has(n)) return n;
    }
  };
  const fake = (tag, more, label) => testSoul(`${b}-fake-${tag}`, { list, drawHeight, ...more, label: `${label}: this one should stay dark.` });
  fake("nolist", { n: fresh(made("nolist")), list: null, paymentTxid: made("nolist") }, "Its payment is on no draw list, so its number could have been chosen");
  fake("offlist", { n: fresh(made("offlist")), paymentTxid: made("offlist") }, "It names the batch's list, but its payment is not on it");
  fake("wrongblock", { n: spare(realDraws.souls[0].paymentTxid), drawHeight: drawHeight + 1, paymentTxid: realDraws.souls[0].paymentTxid }, "It chose its own block instead of the one after its list");
  const last = realDraws.souls[realDraws.souls.length - 1].paymentTxid;
  fake("reuse", { n: spare(last), paymentTxid: last }, "It reuses another soul's payment for a second number");
  fake("genesis", { n: 1_234_567_890, season: "genesis", list: null, drawHeight: null, paymentTxid: null }, "It claims to be one of the first fifty");
  const own = drawList("stray", { height: 0, payments: [made("stray")], child: false });
  fake("stray", { n: fresh(made("stray")), list: own, paymentTxid: made("stray") }, "Its draw list is not one of the parent's");
}
// The rest is for the fake chain only.
if (!realIds) {
// The batch: A and B were paid for; fake-1 and fake-5 sneak onto the same
// list to try other tricks.
const LIST = drawList("1", { height: LIST_HEIGHT, payments: ["A", "B", "fake-1", "fake-5"].map(pay) });
const DRAW_HEIGHT = drawHeightOf(LIST_HEIGHT);
// A and B: real draws, in the order they are inscribed.
for (const tag of ["A", "B"]) {
  const paymentTxid = pay(tag);
  const { n, counter } = draw(blockAt(DRAW_HEIGHT), paymentTxid, (x) => isLit.has(x));
  isLit.add(n);
  drawn.push({ tag, n, drawHeight: DRAW_HEIGHT, paymentTxid, counter });
  testSoul(tag, { n, list: LIST, drawHeight: DRAW_HEIGHT, paymentTxid, label: `On draw list 1, drawn from block ${DRAW_HEIGHT}, counter ${counter}: this one should be lit.` });
}
// Fake 1: on the list, but a number its draw does not give.
{
  const paymentTxid = pay("fake-1");
  const n = (drawOnce(blockAt(DRAW_HEIGHT), paymentTxid, 0) % 10_000_000_000) + 1;
  testSoul("fake-1", { n, list: LIST, drawHeight: DRAW_HEIGHT, paymentTxid, label: "Its number is not the one its draw gives: this one should stay dark." });
}
// Fake 2: A's payment again, with the number A's draw gives at counter 1.
{
  const a = drawn[0];
  const n = drawOnce(blockAt(a.drawHeight), a.paymentTxid, 1);
  testSoul("fake-2", { n, list: LIST, drawHeight: a.drawHeight, paymentTxid: a.paymentTxid, label: "It reuses another soul's payment: this one should stay dark." });
}
// Fake 3: claims the first fifty's season without being one of them.
testSoul("fake-3", { n: 1_234_567_890, season: "genesis", list: null, drawHeight: null, paymentTxid: null, label: "It claims to be one of the first fifty: this one should stay dark." });
// Fake 4: the old hole. A made-up payment on no list, drawn honestly from a
// block already mined. The key holder could try made-up payments until one
// gave the number they wanted. Before the draw list this one was lit.
{
  const drawHeight = HEIGHT + 7, paymentTxid = pay("fake-4");
  const { n } = draw(blockAt(drawHeight), paymentTxid, (x) => isLit.has(x));
  testSoul("fake-4", { n, list: null, drawHeight, paymentTxid, label: "Its payment is on no draw list, so its number could have been chosen: this one should stay dark." });
}
// Fake 5: on the list, but drawn from a later block, picked after the fact.
{
  const drawHeight = DRAW_HEIGHT + 4, paymentTxid = pay("fake-5");
  const { n } = draw(blockAt(drawHeight), paymentTxid, (x) => isLit.has(x));
  testSoul("fake-5", { n, list: LIST, drawHeight, paymentTxid, label: "It chose its own block instead of the one after its list: this one should stay dark." });
}
// Fake 6: a draw list of its own, not inscribed under the parent.
{
  const height = HEIGHT + 2, paymentTxid = pay("fake-6");
  const own = drawList("stray", { height, payments: [paymentTxid], child: false });
  const { n } = draw(blockAt(drawHeightOf(height)), paymentTxid, (x) => isLit.has(x));
  testSoul("fake-6", { n, list: own, drawHeight: drawHeightOf(height), paymentTxid, label: "Its draw list is not one of the parent's: this one should stay dark." });
}
}

for (const l of lists) {
  write(join(OUT, `${l.key}.txt`), l.text);
  write(join(OUT, `${l.key}.json`), JSON.stringify(l.readable, null, 1));
  const bytes = encode(l.meta);
  if (JSON.stringify(decode(bytes)) !== JSON.stringify(l.meta)) throw new Error(`Draw list ${l.key} does not survive CBOR`);
  write(join(OUT, `${l.key}.cbor`), bytes);
}

for (const s of souls) {
  write(join(OUT, `${s.key}.html`), s.html);
  write(join(OUT, `${s.key}.json`), JSON.stringify(s.meta, null, 1));
  const bytes = encode(s.meta);
  if (JSON.stringify(decode(bytes)) !== JSON.stringify(s.meta)) throw new Error(`Metadata for ${s.n} does not survive CBOR`);
  write(join(OUT, `${s.key}.cbor`), bytes);
}

// ── The fonts, cut down to the letters used ────────────────────────────
// Every letter in the lives, the names, the pages and the viewer, plus all
// of Latin-1 and Latin Extended-A for names not written yet.
const FONTS = {
  "fell-english": "IMFeENrm28P.ttf",
  "fell-english-italic": "IMFeENit28P.ttf",
  "fell-english-sc": "IMFeENsc28P.ttf",
  "fell-french-canon": "IMFeFCrm28P.ttf",
};
{
  let text = readdirSync(join(SOULS, "lives")).map((f) => read(join(SOULS, "lives", f))).join("");
  text += read(join(SOULS, "showcase.json")) + read(join(SOULS, "bestiary/index.json"));
  text += read(join(SRC, "viewer-v1.html")) + read(join(ROOT, "public", "key.js")) + read(join(SRC, "soul.js")) + read(join(SRC, "soul.css"));
  for (const f of readdirSync(join(SRC, "curriculum"))) text += read(join(SRC, "curriculum", f));
  const chars = [...new Set(text)].filter((c) => c >= " ").join("");
  const charsFile = join(HERE, ".chars.txt");
  writeFileSync(charsFile, chars);
  for (const [name, file] of Object.entries(FONTS)) {
    const out = join(OUT, "library/fonts", `${name}.woff2`);
    mkdirSync(dirname(out), { recursive: true });
    execFileSync("python", ["-m", "fontTools.subset", join(SRC, "fonts", file), `--text-file=${charsFile}`, "--unicodes=U+0020-007E,U+00A0-017F", "--flavor=woff2", `--output-file=${out}`]);
  }
  rmSync(charsFile);
  write(join(OUT, "library/fonts/OFL.txt"), lf(readFileSync(join(SRC, "fonts", "OFL.txt"))));
}

// ── Pages that use the IDs ─────────────────────────────────────────────
VALUES.genesis = GENESIS.join(",");
for (const f of ["soul.css", "soul.js"]) write(join(OUT, "library", f), fill(read(join(SRC, f))));
write(join(OUT, "parent-loader.html"), fill(read(join(SRC, "parent-loader.html"))));
write(join(OUT, "viewer-v1.html"), fill(read(join(SRC, "viewer-v1.html"))));
write(join(OUT, "viewer-v2-test.html"), fill(read(join(SRC, "viewer-v2-test.html"))));

// ── The fake chain ─────────────────────────────────────────────────────
// In the order they would be inscribed: the library, the parent on its
// sat, viewer v1 reinscribed on the same sat, then the souls, each a child
// of the parent on a sat of its own. v2 is there only when the mock is
// started with --v2.
const library = ["library/sheet.js", "library/key.js", ...Object.keys(FONTS).map((f) => `library/fonts/${f}.woff2`), "library/fonts/OFL.txt", "library/soul.css", "library/soul.js", "library/bestiary.json"];
if (!realIds) {
const TYPES = { html: "text/html;charset=utf-8", js: "text/javascript", css: "text/css", json: "application/json", woff2: "font/woff2", txt: "text/plain;charset=utf-8", jpg: "image/jpeg" };
const typeOf = (file) => TYPES[file.split(".").pop()];
const chain = [];
let nextSat = 1_900_000_000_000_000;
let height = HEIGHT - 400;
const add = (key, file, more = {}) =>
  chain.push({ id: idOf(key), key, file: relative(ROOT, file).replace(/\\/g, "/"), contentType: typeOf(file), sat: nextSat += 7919, height: height++, ...more });
for (const key of library) add(key, join(OUT, key));
for (const p of bestiary) {
  add(portraitKey(p.file), join(SOULS, "bestiary", p.file), { standIn: true });
  add(thumbKey(p.file), join(SOULS, "bestiary/thumb", p.file), { standIn: true });
}
add("parent-loader.html", join(OUT, "parent-loader.html"), { sat: SAT });
add("viewer-v1.html", join(OUT, "viewer-v1.html"), { sat: SAT });
// The first fifty, then the draw lists at their own heights, then the
// drawn souls, each in a block after the one that drew it.
let listed = false;
for (const s of souls) {
  if (s.test && !listed) {
    for (const l of lists) {
      height = l.height;
      add(l.key, join(OUT, `${l.key}.txt`), { ...(l.child ? { parent: VALUES.parent } : {}), metadata: encode(l.meta).toString("hex") });
    }
    listed = true;
  }
  height = Math.max(height, (s.meta.drawHeight || 0) + 1);
  add(s.key, join(OUT, `${s.key}.html`), { parent: VALUES.parent, metadata: encode(s.meta).toString("hex") });
}
add("viewer-v2-test.html", join(OUT, "viewer-v2-test.html"), { sat: SAT, onlyWithV2: true });
chain.forEach((x, number) => (x.number = number));
for (let h = HEIGHT - 400; h <= height; h++) blockAt(h);
write(join(HERE, "mock-ord/fixtures.json"), JSON.stringify({ note: "Made by ordinals/build.mjs. A fake chain: every ID, sat, height and block hash here is made up.", sat: SAT, parent: VALUES.parent, blockhashes, inscriptions: chain }, null, 1));
console.log(`Built ${chain.length} fixture inscriptions into ordinals/inscriptions and ordinals/mock-ord/fixtures.json.`);
}

// ── Sizes ──────────────────────────────────────────────────────────────
// What each file costs to inscribe: raw, and with brotli the way
// `ord wallet inscribe --compress` does it (quality 11, the largest window).
const br = (buf) => brotliCompressSync(buf, { params: { [constants.BROTLI_PARAM_QUALITY]: 11, [constants.BROTLI_PARAM_LGWIN]: 24, [constants.BROTLI_PARAM_SIZE_HINT]: buf.length } }).length;
const kb = (n) => (n / 1024).toFixed(1);
const rows = [];
const sizeRow = (label, buf, compressible = true) => {
  const c = compressible ? br(buf) : buf.length;
  rows.push([label, buf.length, Math.min(c, buf.length)]);
  return Math.min(c, buf.length);
};
for (const key of [...library, "parent-loader.html", "viewer-v1.html"]) sizeRow(key, readFileSync(join(OUT, key)), !key.endsWith(".woff2"));
const soulSizes = souls.filter((s) => !s.test).map((s) => ({ n: s.n, raw: Buffer.byteLength(s.html), br: br(Buffer.from(s.html)), meta: encode(s.meta).length, weeks: !!curriculumOf(s.n) }));
const over = soulSizes.filter((s) => s.br > 6144);
const avg = (list, k) => Math.round(list.reduce((sum, s) => sum + s[k], 0) / list.length);
const withWeeks = soulSizes.filter((s) => s.weeks);
let md = "# Inscription sizes\n\nMade by `node ordinals/build.mjs`. Brotli at quality 11, as `ord wallet inscribe --compress` does it; fonts are already compressed.\n\n";
md += "| File | Raw | Brotli |\n|---|---:|---:|\n" + rows.map(([l, r, c]) => `| \`${l}\` | ${kb(r)} KB | ${kb(c)} KB |`).join("\n") + "\n";
md += `| **library + parent + viewer, in all** | ${kb(rows.reduce((s, r) => s + r[1], 0))} KB | **${kb(rows.reduce((s, r) => s + r[2], 0))} KB** |\n\n`;
md += `## Soul pages (${soulSizes.length})\n\nTarget: 6 KB or less after brotli.\n\n| | Raw | Brotli | CBOR metadata |\n|---|---:|---:|---:|\n`;
const line = (label, list) => `| ${label} | ${kb(avg(list, "raw"))} KB | ${kb(avg(list, "br"))} KB | ${avg(list, "meta")} B |\n`;
md += line("average, all fifty", soulSizes);
md += line(`average, the ${withWeeks.length} with their nine weeks`, withWeeks);
const largest = [...soulSizes].sort((a, b) => b.br - a.br)[0];
md += `| largest: #${commas(largest.n)}${largest.weeks ? " (with weeks)" : ""} | ${kb(largest.raw)} KB | ${kb(largest.br)} KB | ${largest.meta} B |\n`;
for (const s of withWeeks) md += `| #${commas(s.n)}, with weeks | ${kb(s.raw)} KB | ${kb(s.br)} KB | ${s.meta} B |\n`;
md += `\n${over.length ? `**Over 6 KB:** ${over.map((s) => `#${commas(s.n)} (${kb(s.br)} KB)`).join(", ")}` : "All fifty are within 6 KB."}\n`;
// One draw list per batch, shared by every soul in it (decision 42).
const listText = Buffer.byteLength("Ten Billion Souls, draw list 100.\n100 payments, numbered by the hash of the block after this one.\n");
const listBytes = (k) => listText + encode(drawListMeta("100", Array.from({ length: k }, (_, j) => pay(`size-${j}`)))).length;
md += `\n## Draw lists\n\nOne per batch: a line of text, and the batch's payments as 32-byte strings in its metadata.\n\n| Payments in the batch | Bytes | Bytes per soul |\n|---:|---:|---:|\n`;
for (const k of [10, 50, 100, 250]) md += `| ${k} | ${listBytes(k).toLocaleString("en-US")} | ${Math.round(listBytes(k) / k)} |\n`;
write(join(HERE, "SIZES.md"), md);

console.log(md);
if (drawn.length) console.log(`Draws: ${drawn.map((d) => `${d.tag} → #${commas(d.n)} (block ${d.drawHeight}, counter ${d.counter})`).join("; ")}`);

// With real IDs: which files are whole, and which wait on an ID.
if (realIds) {
  const waiting = new Map();
  const walk = (d) => {
    for (const f of readdirSync(d, { withFileTypes: true })) {
      const p = join(d, f.name);
      if (f.isDirectory()) walk(p);
      else if (/\.(html|css|js|json|txt)$/.test(f.name)) {
        const need = [...new Set([...read(p).matchAll(/__NO_ID_YET\(([^)]+)\)__/g)].map((m) => m[1]))].filter((key) => key !== "..."); // "..." is from a comment, not a file
        if (need.length) waiting.set(relative(OUT, p).split("\\").join("/"), need);
      }
    }
  };
  walk(OUT);
  const short = (need) => (need.length > 4 ? `${need.slice(0, 4).join(", ")} and ${need.length - 4} more` : need.join(", "));
  const groups = new Map();
  for (const [file, need] of waiting) {
    const group = file.startsWith("souls/") ? "souls/* (every soul page)" : file;
    if (!groups.has(group)) groups.set(group, need);
  }
  console.log(`\nWith the IDs in ${process.argv[idsArg + 1]}:`);
  console.log(groups.size ? [...groups].map(([f, need]) => `  waiting  ${f}\n           needs: ${short(need)}`).join("\n") : "  every file is whole.");
  console.log("  Everything not listed is ready to inscribe. The fake chain was left as it was.");
}
