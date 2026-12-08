// Runs the viewer's own check, cut out of the built viewer-v1.html, against
// a running mock ord, and prints which children light and which stay dark.
//
//   node ordinals/mock-ord/server.js      (in another terminal)
//   node ordinals/mock-ord/check.mjs
//
// It fails (exit 1) unless the fifty and test souls A and B are lit and
// every fake stays dark, so it can guard the draw rule from now on.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import process from "node:process";
import vm from "node:vm";

const HERE = dirname(fileURLToPath(import.meta.url));
const BASE = process.env.ORD || "http://localhost:8080";
const html = readFileSync(join(HERE, "..", "inscriptions", "viewer-v1.html"), "utf8");
const from = html.indexOf("const PARENT ="), to = html.indexOf("const showcaseLoaded");
if (from < 0 || to < 0) throw new Error("Could not find the check in viewer-v1.html");
const code = html.slice(from, to);

async function runCheck(source) {
  const context = {
    MOTES: 400000,
    WHOLE: 10_000_000_000,
    sheetOf: () => ({ recipe: { ages: [] } }),
    light: () => {},
    fetch: (path, init) => fetch(BASE + path, init),
    console,
    TextEncoder,
    TextDecoder,
  };
  vm.createContext(context);
  vm.runInContext(`${source}\nthis.run = async () => { await lightChildren(); return { lit: SHOWCASE.map((e) => e.n), dark: DARK, lists: LISTS.size }; };`, context);
  return context.run();
}
const { lit, dark, lists } = await runCheck(code);

const fixtures = JSON.parse(readFileSync(join(HERE, "fixtures.json"), "utf8"));
const meta = (key) => JSON.parse(readFileSync(join(HERE, "..", "inscriptions", `${key}.json`), "utf8"));
const tests = fixtures.inscriptions.filter((x) => x.key.startsWith("souls/test-"));
let wrong = 0;
console.log(`${lit.length} lit, ${dark.length} dark, ${lists} draw list(s) read from the parent.\n`);
for (const t of tests) {
  const m = meta(t.key);
  const isLit = lit.includes(m.n);
  const why = dark.find((d) => d.id === t.id)?.why;
  const shouldLight = /^souls\/test-[AB]$/.test(t.key);
  const ok = isLit === shouldLight;
  if (!ok) wrong++;
  console.log(`${ok ? "ok  " : "FAIL"} ${t.key.replace("souls/test-", "").padEnd(7)} #${m.n.toLocaleString("en-US").padEnd(14)} ${isLit ? "lit" : `dark: ${why}`}`);
}
const fifty = fixtures.inscriptions.filter((x) => x.key.startsWith("souls/") && !x.key.startsWith("souls/test-")).length;
if (lit.length !== fifty + 2) {
  wrong++;
  console.log(`FAIL expected ${fifty + 2} lit (the fifty plus A and B), got ${lit.length}`);
}
// The cap: with room for only one more than the fifty, A is the last soul
// lit and B is turned away.
{
  const line = "const CAP = 1_000_000;";
  if (!code.includes(line)) throw new Error("Could not find the cap in viewer-v1.html");
  const capped = await runCheck(code.replace(line, `const CAP = ${fifty + 1};`));
  const full = capped.dark.filter((d) => d.why === "the million is full").length;
  const ok = capped.lit.length === fifty + 1 && full > 0;
  if (!ok) wrong++;
  console.log(`${ok ? "ok  " : "FAIL"} cap     with room for ${fifty + 1}: ${capped.lit.length} lit, ${full} turned away as full`);
}
console.log(wrong ? `\n${wrong} wrong.` : "\nAll as expected.");
process.exit(wrong ? 1 : 0);
