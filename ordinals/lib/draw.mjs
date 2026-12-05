// The draw, exactly as docs/HANDOFF.md fixes it, so the unlock service and
// the viewer agree:
//
//   input  = blockhashHex + ":" + paymentTxid + ":" + counter   (UTF-8)
//   digest = SHA-256(input)
//   soul   = (first 8 bytes of digest, big-endian) mod 10,000,000,000 + 1
//
// If that number is already lit, the counter goes up by one and it draws
// again. The viewer carries the same function, written for the browser.
import { createHash } from "node:crypto";

export const WHOLE = 10_000_000_000n;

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
