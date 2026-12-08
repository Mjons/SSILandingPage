// The draw, exactly as docs/HANDOFF.md fixes it, so the unlock service and
// the viewer agree:
//
//   input  = blockhashHex + ":" + paymentTxid + ":" + counter   (UTF-8)
//   digest = SHA-256(input)
//   soul   = (first 8 bytes of digest, big-endian) mod 10,000,000,000 + 1
//
// If that number is already lit, the counter goes up by one and it draws
// again. The viewer carries the same function, written for the browser.
//
// Seal first (decision 42). Paid unlocks wait for a draw list: one child of
// the parent, inscribed per batch, whose metadata names every payment in
// it. The block that draws them is the one AFTER the list's block, so when
// the list was written nobody could know the hash that numbers it. A soul
// names its list; the viewer reads the list's height from the chain and
// accepts only a payment on that list, drawn from that next block.
import { createHash } from "node:crypto";

export const WHOLE = 10_000_000_000n;

// The block whose hash draws every payment on a list inscribed at listHeight.
export const drawHeightOf = (listHeight) => listHeight + 1;

// A draw list's metadata. Payments are kept as 32-byte strings, half the
// size of hex text: about 3.3 KB for a hundred payments.
export const drawListMeta = (batch, payments) => ({ kind: "drawlist", batch, payments: payments.map((txid) => Buffer.from(txid, "hex")) });

export function drawOnce(blockhash, txid, counter) {
  const digest = createHash("sha256").update(`${blockhash}:${txid}:${counter}`, "utf8").digest();
  return Number((digest.readBigUInt64BE(0) % WHOLE) + 1n);
}

// The first number not already lit, and the counter that reached it.
export function draw(blockhash, txid, isLit = () => false) {
  for (let counter = 0; ; counter++) {
    const n = drawOnce(blockhash, txid, counter);
    if (!isLit(n)) return { n, counter };
  }
}
