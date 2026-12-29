// Locks and unlocks one day (AES-256-GCM). The day's number is part of the
// lock, so a file cannot be moved to another day.
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

const keyBytes = (hex) => {
  const key = Buffer.from(hex.trim(), "hex");
  if (key.length !== 32) throw new Error("The calendar key must be 64 hex characters");
  return key;
};

export function lock(n, data, key) {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", keyBytes(key), iv);
  c.setAAD(Buffer.from(`tuesday-${n}`));
  const body = Buffer.concat([c.update(data), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), body]);
}

export function unlock(n, sealed, key) {
  const d = createDecipheriv("aes-256-gcm", keyBytes(key), sealed.subarray(0, 12));
  d.setAAD(Buffer.from(`tuesday-${n}`));
  d.setAuthTag(sealed.subarray(12, 28));
  return Buffer.concat([d.update(sealed.subarray(28)), d.final()]);
}
