// node calendar/seal.mjs : locks every day listed in calendar/plain/days.json.
// Run it on your own computer after a cover or a link changed, then commit
// calendar/sealed/. Makes the key on its first run.
//
// calendar/plain/days.json   [{ "n": 1, "style": "Circuit noir", "link": "https://..." }]
// calendar/plain/covers/     01-480.webp and 01-960.webp, one pair per day
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { lock, unlock } from "./lock.mjs";
import { COUNT, sealedName } from "./schedule.mjs";

const at = (p) => new URL(p, import.meta.url);
const keyFile = at("./plain/key.txt");
if (!existsSync(keyFile)) {
  if (existsSync(at(`./sealed/${sealedName(1)}`)))
    throw new Error("Days are already sealed, but calendar/plain/key.txt is missing. A new key would not open them.");
  writeFileSync(keyFile, randomBytes(32).toString("hex"));
}
const key = readFileSync(keyFile, "utf8");

for (const { n, style, link } of JSON.parse(readFileSync(at("./plain/days.json"), "utf8"))) {
  if (!(n >= 1 && n <= COUNT)) throw new Error(`No day ${n}`);
  if (link && !/^https:\/\/panel\.haus\/read\//.test(link)) throw new Error(`Day ${n}: not a Panel Haus link`);
  const pic = (w) => readFileSync(at(`./plain/covers/${String(n).padStart(2, "0")}-${w}.webp`)).toString("base64");
  const data = Buffer.from(JSON.stringify({ style, link: link || null, small: pic(480), large: pic(960) }));
  const file = at(`./sealed/${sealedName(n)}`);
  // An unchanged day keeps its file, so a commit shows only what is new.
  if (existsSync(file) && unlock(n, readFileSync(file), key).equals(data)) continue;
  writeFileSync(file, lock(n, data, key));
  console.log("sealed day", n, link ? "" : "(no link yet)");
}
