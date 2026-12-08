// A small CBOR encoder (RFC 8949), enough for soul metadata: maps with
// text keys, text, whole numbers (up to 2^53), byte strings (a draw list's
// payments), arrays, true, false, null.
// ord stores metadata as CBOR and /r/metadata/<ID> hands it back as hex.

function head(major, n) {
  if (n < 24) return [(major << 5) | n];
  if (n < 0x100) return [(major << 5) | 24, n];
  if (n < 0x10000) return [(major << 5) | 25, n >> 8, n & 0xff];
  if (n < 0x100000000) return [(major << 5) | 26, n >>> 24, (n >> 16) & 0xff, (n >> 8) & 0xff, n & 0xff];
  const hi = Math.floor(n / 0x100000000), lo = n >>> 0;
  return [(major << 5) | 27, hi >>> 24, (hi >> 16) & 0xff, (hi >> 8) & 0xff, hi & 0xff, lo >>> 24, (lo >> 16) & 0xff, (lo >> 8) & 0xff, lo & 0xff];
}

export function encode(value) {
  const out = [];
  const put = (v) => {
    if (v === null || v === undefined) return out.push(0xf6);
    if (v === false) return out.push(0xf4);
    if (v === true) return out.push(0xf5);
    if (typeof v === "number") {
      if (!Number.isSafeInteger(v)) throw new Error(`CBOR: only whole numbers, got ${v}`);
      return out.push(...(v >= 0 ? head(0, v) : head(1, -1 - v)));
    }
    if (typeof v === "string") {
      const bytes = Buffer.from(v, "utf8");
      out.push(...head(3, bytes.length), ...bytes);
      return;
    }
    if (v instanceof Uint8Array) {
      out.push(...head(2, v.length), ...v);
      return;
    }
    if (Array.isArray(v)) {
      out.push(...head(4, v.length));
      v.forEach(put);
      return;
    }
    if (typeof v === "object") {
      const keys = Object.keys(v).filter((k) => v[k] !== undefined);
      out.push(...head(5, keys.length));
      for (const k of keys) {
        put(k);
        put(v[k]);
      }
      return;
    }
    throw new Error(`CBOR: cannot encode ${typeof v}`);
  };
  put(value);
  return Buffer.from(out);
}

// The same decoder the viewer carries, for checking round trips.
export function decode(bytes) {
  let at = 0;
  const take = () => {
    const first = bytes[at++];
    const major = first >> 5, info = first & 31;
    let n = info;
    if (info >= 24 && info <= 27) {
      n = 0;
      for (let k = 0; k < 1 << (info - 24); k++) n = n * 256 + bytes[at++];
    }
    if (major === 0) return n;
    if (major === 1) return -1 - n;
    if (major === 2) return bytes.slice(at, (at += n));
    if (major === 3) return new TextDecoder().decode(bytes.slice(at, (at += n)));
    if (major === 4) return Array.from({ length: n }, take);
    if (major === 5) {
      const o = {};
      for (let k = 0; k < n; k++) o[take()] = take();
      return o;
    }
    if (major === 7) return info === 21 ? true : info === 20 ? false : null;
    throw new Error("CBOR: unsupported item");
  };
  return take();
}
