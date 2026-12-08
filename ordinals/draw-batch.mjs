// A batch of unlocks, drawn for real against an ord server (signet first).
// Seal first (decision 42): the list is inscribed, then the block after it
// numbers everyone on it.
//
// 1. Make the list to inscribe:
//      node ordinals/draw-batch.mjs list <batch> <txid> [<txid> ...]
//    writes ordinals/batches/<batch>/draw-list.txt (the content) and
//    draw-list.cbor (the metadata). Inscribe them under the parent:
//      ord --signet wallet inscribe --parent <PARENT> --file draw-list.txt \
//        --cbor-metadata draw-list.cbor --fee-rate <N>
//
// 2. Draw, once the list is on chain:
//      node ordinals/draw-batch.mjs draw <batch> <list inscription ID> --parent <PARENT> [--ord http://rig2:8080]
//    reads the list's height and payments from ord, waits for the next
//    block, and writes ordinals/batches/<batch>/draws.json. The souls are
//    then built with `node ordinals/build.mjs --ids <ids.json> --draws
//    ordinals/batches/<batch>/draws.json` and inscribed in the order listed.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import process from "node:process";
import { encode, decode } from "./lib/cbor.mjs";
import { draw, drawHeightOf, drawListMeta } from "./lib/draw.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const flag = (name, fallback) => {
  const k = args.indexOf(name);
  if (k < 0) return fallback;
  const value = args[k + 1];
  args.splice(k, 2);
  return value;
};
const ORD = flag("--ord", process.env.ORD || "http://localhost:8080").replace(/\/$/, "");
const PARENT = flag("--parent", null);
const WAIT = Number(flag("--wait", "30")) * 1000;
const [command, batch, ...rest] = args;
const dir = join(HERE, "batches", String(batch || ""));
const isTxid = (s) => /^[0-9a-f]{64}$/.test(s);
const hex = (b) => Buffer.from(b).toString("hex");

async function get(path) {
  const r = await fetch(ORD + path, { headers: { accept: "application/json" } });
  if (!r.ok) throw Object.assign(new Error(`${path}: ${r.status}`), { status: r.status });
  return r.json();
}
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

if (command === "list") {
  if (!batch || !rest.length || !rest.every(isTxid)) throw new Error("Usage: list <batch> <txid> [<txid> ...] (txids as 64 lowercase hex)");
  if (new Set(rest).size !== rest.length) throw new Error("A payment is on the list twice");
  const meta = drawListMeta(String(batch), rest);
  const bytes = encode(meta);
  if (hex(encode(decode(bytes))) !== hex(bytes)) throw new Error("The list does not survive CBOR");
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "draw-list.txt"), `Ten Billion Souls, draw list ${batch}.\n${rest.length} payments, numbered by the hash of the block after this one.\n`);
  writeFileSync(join(dir, "draw-list.cbor"), bytes);
  writeFileSync(join(dir, "draw-list.json"), JSON.stringify({ kind: "drawlist", batch: String(batch), payments: rest }, null, 1));
  console.log(`Draw list ${batch}: ${rest.length} payments, ${bytes.length} bytes of metadata, in ${dir}`);
} else if (command === "draw") {
  const [listId] = rest;
  if (!batch || !/^[0-9a-f]{64}i\d+$/.test(listId || "") || !PARENT) throw new Error("Usage: draw <batch> <list inscription ID> --parent <PARENT ID> [--ord URL]");
  const info = await get(`/r/inscription/${listId}`);
  if (!Number.isSafeInteger(info.height)) throw new Error("That list is not in a block yet: wait for it to confirm");
  const parents = await get(`/r/parents/${listId}`);
  if (!(parents.ids || []).includes(PARENT)) throw new Error("That list is not a child of the parent: the viewer would ignore it");
  const meta = decode(Buffer.from(await get(`/r/metadata/${listId}`), "hex"));
  if (meta.kind !== "drawlist" || !Array.isArray(meta.payments)) throw new Error("That inscription is not a draw list");
  const payments = meta.payments.map(hex);
  const local = join(dir, "draw-list.json");
  if (existsSync(local)) {
    const mine = JSON.parse(readFileSync(local, "utf8")).payments;
    if (mine.join() !== payments.join()) throw new Error(`The list on chain is not the one in ${local}`);
  }
  const drawHeight = drawHeightOf(info.height);
  let hash = null;
  while (!hash) {
    hash = await get(`/r/blockhash/${drawHeight}`).catch((e) => (e.status === 404 ? null : Promise.reject(e)));
    if (!hash) {
      console.log(`List is in block ${info.height}; waiting for block ${drawHeight}…`);
      await sleep(WAIT);
    }
  }
  // Numbers already lit: every child of the parent that carries one, except
  // souls that name this list (a re-run). A rare clash with a dark fake only
  // moves a number on by one counter; the viewer agrees as long as souls
  // are inscribed in the order written here.
  const lit = new Set();
  for (let page = 0; ; page++) {
    const got = await get(`/r/children/${PARENT}/${page}`);
    for (const id of got.ids) {
      const m = await get(`/r/metadata/${id}`).then((h) => decode(Buffer.from(h, "hex"))).catch(() => null);
      if (m && Number.isSafeInteger(m.n) && m.list !== listId) lit.add(m.n);
    }
    if (!got.more) break;
  }
  const souls = payments.map((paymentTxid) => {
    const { n, counter } = draw(hash, paymentTxid, (x) => lit.has(x));
    lit.add(n);
    return { n, counter, paymentTxid };
  });
  const out = { batch: String(batch), list: listId, listHeight: info.height, drawHeight, blockhash: hash, souls };
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "draws.json"), JSON.stringify(out, null, 1));
  for (const s of souls) console.log(`#${s.n.toLocaleString("en-US")}  counter ${s.counter}  payment ${s.paymentTxid.slice(0, 12)}…`);
  console.log(`Drawn from block ${drawHeight}. Inscribe the souls in this order. Written to ${join(dir, "draws.json")}`);
} else {
  console.log("Commands: list <batch> <txid>..., draw <batch> <list ID> --parent <ID> [--ord URL]");
  process.exit(command ? 1 : 0);
}
