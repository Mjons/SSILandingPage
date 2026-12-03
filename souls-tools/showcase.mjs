// The first fifty souls: the ones with a life anyone can read.
//
//   node souls-tools/showcase.mjs pick     choose the souls and write a brief for each
//   node souls-tools/showcase.mjs check    check every life that has been written
//   node souls-tools/showcase.mjs check 4203118557
//   node souls-tools/showcase.mjs build    write public/souls/showcase.json
//
// The sheets come from public/souls/sheet.js, the same file the page loads.

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const here = dirname(fileURLToPath(import.meta.url));
const site = resolve(here, "../public/souls");
const { sheetOf, mulberry32 } = vm.runInThisContext(readFileSync(join(site, "sheet.js"), "utf8") + "\n({ sheetOf, mulberry32 })");
const paintings = JSON.parse(readFileSync(join(site, "bestiary/index.json"), "utf8"));

const MOTES = 400000, CLUSTERS = 25000;
const TORDIS = 4203118557;
const number = (n) => n.toLocaleString("en-US");

// ── Which souls ────────────────────────────────────────────────────────
// Souls are given at random, so the first fifty are scattered: one to a
// cluster, picked by a fixed seed. Candidates in SKIP were passed over by
// hand; the reason is beside each.
const SKIP = new Set([]);
// A painting given to a particular soul by hand, where the pair was too
// good to leave to the shuffle: soul number → painting id.
const PAIRS = {};

function picks() {
  const rand = mulberry32(20261203);
  const souls = [];
  const clusters = new Set([Math.floor((TORDIS - 1) / MOTES)]);
  while (souls.length < 49) {
    const cluster = Math.floor(rand() * CLUSTERS);
    const index = Math.floor(rand() * MOTES);
    const n = cluster * MOTES + index + 1;
    if (clusters.has(cluster) || SKIP.has(n)) continue;
    clusters.add(cluster);
    souls.push(sheetOf(cluster, index));
  }
  // Each gets one of the forty-nine paintings that are not Tordis's.
  const left = paintings.filter((p) => p.id !== "pharos" && !Object.values(PAIRS).includes(p.id));
  for (let i = left.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [left[i], left[j]] = [left[j], left[i]];
  }
  for (const soul of souls) soul.painting = PAIRS[soul.number] ? paintings.find((p) => p.id === PAIRS[soul.number]) : left.pop();
  return souls;
}

// ── A brief for one life ───────────────────────────────────────────────
function brief(s) {
  const their = s.recipe.voice === "a woman" ? "her" : "his";
  const years = s.living ? `born ${s.born}` : `${s.born}–${s.born + s.years}`;
  return `# Brief for soul #${number(s.number)}

Read \`souls-tools/briefs/HOUSE.md\` first. It holds the rules for every life.

## The sheet

This is fixed. Do not change it.

- **Soul:** #${number(s.number)}
- **Whose life:** ${s.recipe.voice}. You choose ${their} name. It has to be a name a person of that place and time could have had.
- **Lived:** ${s.living ? `${s.born} to now. This person is alive in ${s.born + s.years}, aged ${s.years}.` : `${s.born} to ${s.born + s.years}. Died aged ${s.years}.`}
- **Where:** ${s.where}. Invent the name of the town or village. Do not use a real one.
- **Kind of life:** ${s.kind}. Nothing famous happens.
- **The difficulty that keeps returning:** ${s.returns}.
- **Three people who recur:** ${s.recurs}. Give each a name and decide who they are.
- **Work:** you decide, from the place and the time.
- **The nine moments, by age:**
${s.recipe.beats.map((beat, k) => `  ${k + 1}. Age ${s.recipe.ages[k]}: ${beat}.`).join("\n")}

## The portrait

Every life hangs beside a painting. This one's is \`public/souls/bestiary/${s.painting.file}\`:
**${s.painting.name}** (${s.painting.what}). Open the picture and look at it before you write.

## Where to save it

\`public/souls/lives/${s.number}.md\`, beginning exactly:

\`\`\`
# Soul #${number(s.number)}

<the name> · ${years} · <the place you invented>, <the region or country, in today's plain words>

## Age ${s.recipe.ages[0]} · <a title of two to five words>

With: <the recurring people who appear, by name, or "no one">

<the moment>
\`\`\`

Then check it: \`node souls-tools/showcase.mjs check ${s.number}\`
`;
}

// ── Reading a life back ────────────────────────────────────────────────
const BANNED = /\b(simulat\w*|incubator\w*|souls?|echo\w*|directors?|sealed|design\w*)\b/gi;
function readLife(n) {
  const path = join(site, "lives", `${n}.md`);
  if (!existsSync(path)) return null;
  const text = readFileSync(path, "utf8").replace(/\r\n/g, "\n");
  const lines = text.split("\n");
  const head = (lines.find((line, k) => k > 0 && line.trim()) || "").split(" · ").map((part) => part.trim());
  const moments = text
    .split(/^## /m)
    .slice(1)
    .map((block) => {
      const [first, ...rest] = block.split("\n");
      const [, age, title] = first.match(/^Age (\d+) · (.+)$/) || [];
      const body = rest.join("\n").trim();
      const withLine = (body.match(/^With: (.+)$/m) || [])[1];
      const prose = body.replace(/^With: .+$/m, "").trim();
      return { age: +age, title: (title || "").trim(), with: withLine, prose, words: (prose.match(/\S+/g) || []).length };
    });
  return { text, title: lines[0], head, moments };
}

function check(n, sheet) {
  const life = readLife(n);
  if (!life) return ["not written yet"];
  const wrong = [];
  if (life.title !== `# Soul #${number(n)}`) wrong.push(`the first line should be "# Soul #${number(n)}"`);
  if (life.head.length !== 3) wrong.push("the line under the title needs three parts: name · years · place");
  if (life.moments.length !== 9) wrong.push(`${life.moments.length} moments, not nine`);
  life.moments.forEach((m, k) => {
    const at = `moment ${k + 1}`;
    if (!m.age) return wrong.push(`${at}: its heading is not "## Age N · Title"`);
    if (sheet && m.age !== sheet.recipe.ages[k]) wrong.push(`${at}: age ${m.age}, but the sheet says ${sheet.recipe.ages[k]}`);
    const titleWords = m.title.split(/\s+/).length;
    if (titleWords < 2 || titleWords > 5) wrong.push(`${at}: the title "${m.title}" is ${titleWords} words, not two to five`);
    if (!m.with) wrong.push(`${at}: no "With:" line`);
    if (m.words < 190 || m.words > 320) wrong.push(`${at}: ${m.words} words, not 200 to 300`);
  });
  const prose = life.moments.map((m) => m.title + "\n" + m.prose).join("\n");
  if (/[—–]/.test(prose)) wrong.push("a dash (— or –) in the writing");
  const banned = [...new Set((prose.match(BANNED) || []).map((w) => w.toLowerCase()))];
  if (banned.length) wrong.push(`words the house rules keep out: ${banned.join(", ")}`);
  return wrong;
}

// ── Commands ───────────────────────────────────────────────────────────
const [command, only] = process.argv.slice(2);
const souls = picks();

if (command === "pick") {
  for (const s of souls) writeFileSync(join(here, "briefs", `${s.number}.md`), brief(s));
  for (const s of souls) console.log(`${String(s.number).padStart(10)} | ${s.lived.padEnd(12)} | ${s.where} | ${s.kind} | ${s.returns} | ${s.recurs} | ${s.recipe.voice} | ${s.painting.name}`);
} else if (command === "check") {
  let bad = 0, missing = 0;
  for (const s of souls) {
    if (only && String(s.number) !== only.replace(/\D/g, "")) continue;
    const wrong = check(s.number, s);
    if (wrong[0] === "not written yet") missing++;
    else if (wrong.length) bad++;
    if (wrong.length) console.log(`#${number(s.number)}\n  ${wrong.join("\n  ")}`);
  }
  if (!only) console.log(`${souls.length - bad - missing} of ${souls.length} pass, ${bad} need work, ${missing} not written.`);
  else if (!bad && !missing) console.log("It passes.");
  process.exitCode = bad ? 1 : 0;
} else if (command === "build") {
  const entry = (n, sheet, painting, look) => {
    const life = readLife(n);
    if (!life) throw new Error(`No life for #${number(n)}.`);
    const [name, years, place] = life.head;
    return {
      n,
      name,
      years,
      place,
      painting: painting.id,
      ages: life.moments.map((m) => m.age),
      sheet: { lived: sheet.lived, where: sheet.where, kind: sheet.kind, returns: sheet.returns, recurs: sheet.recurs },
      ...(look ? { look } : {}),
    };
  };
  // Tordis was written before the formula was fixed, so her sheet is kept
  // as it was written and not worked out again.
  const tordis = entry(
    TORDIS,
    { lived: "1951 to 2020", where: "a ferry town, west Norway", kind: "quiet", returns: "things left unsaid until it is too late", recurs: "a brother, a husband, a stranger on the ferry" },
    paintings.find((p) => p.id === "pharos"),
    { family: 0, second: 7, pigment: 1 },
  );
  const list = [tordis, ...souls.filter((s) => readLife(s.number)).map((s) => entry(s.number, s, s.painting))];
  writeFileSync(join(site, "showcase.json"), JSON.stringify(list, null, 1) + "\n");
  console.log(`${list.length} souls in public/souls/showcase.json`);
} else {
  console.log("Commands: pick, check [number], build");
}
