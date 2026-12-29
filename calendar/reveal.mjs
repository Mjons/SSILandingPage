// Runs before the site is built. Unlocks the days whose time has come and
// writes them to public/tuesday/. A day that is still ahead, or not drawn
// yet, never leaves its lock.
//
//   CALENDAR_KEY  the key (a secret of the GitHub repository)
//   CALENDAR_NOW  a pretend time, for trying it out
//   --wait        a build that started a little early waits for 12:47
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { unlock } from "./lock.mjs";
import { COUNT, morning, releaseAt, sealedName } from "./schedule.mjs";

const at = (p) => new URL(p, import.meta.url);
const numbers = Array.from({ length: COUNT }, (_, i) => i + 1);
let now = process.env.CALENDAR_NOW ? Date.parse(process.env.CALENDAR_NOW) : Date.now();
if (Number.isNaN(now)) throw new Error("CALENDAR_NOW is not a time");

if (process.argv.includes("--wait")) {
  const next = numbers.map(releaseAt).find((t) => t > now);
  if (next && next - now < 25 * 60 * 1000) {
    console.log(`waiting ${Math.ceil((next - now) / 1000)}s for the next morning`);
    await new Promise((r) => setTimeout(r, next - now + 1000));
    now = Date.now();
  }
}

const key = process.env.CALENDAR_KEY;
const out = at("../public/tuesday/covers/");
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

const days = numbers.map((n) => {
  const day = { n, morning: morning(n), at: new Date(releaseAt(n)).toISOString() };
  const file = at(`./sealed/${sealedName(n)}`);
  if (releaseAt(n) > now) return day;
  if (!existsSync(file) || !key) {
    console.log(`::warning::Tuesday calendar: day ${n} is due but ${key ? "has no cover yet" : "CALENDAR_KEY is not set"}`);
    return day;
  }
  const { style, link, small, large } = JSON.parse(unlock(n, readFileSync(file), key));
  for (const [w, pic] of [[480, small], [960, large]])
    writeFileSync(new URL(`${morning(n)}-${w}.webp`, out), Buffer.from(pic, "base64"));
  return { ...day, open: true, style, link };
});
writeFileSync(at("../public/tuesday/days.json"), JSON.stringify(days));
console.log(`tuesday calendar: ${days.filter((d) => d.open).length} of ${COUNT} open`);
