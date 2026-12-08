# Inscription sizes

Made by `node ordinals/build.mjs`. Brotli at quality 11, as `ord wallet inscribe --compress` does it; fonts are already compressed.

| File | Raw | Brotli |
|---|---:|---:|
| `library/sheet.js` | 9.1 KB | 3.2 KB |
| `library/key.js` | 21.9 KB | 5.8 KB |
| `library/fonts/fell-english.woff2` | 63.8 KB | 63.8 KB |
| `library/fonts/fell-english-italic.woff2` | 64.5 KB | 64.5 KB |
| `library/fonts/fell-english-sc.woff2` | 57.2 KB | 57.2 KB |
| `library/fonts/fell-french-canon.woff2` | 41.2 KB | 41.2 KB |
| `library/fonts/OFL.txt` | 4.3 KB | 1.4 KB |
| `library/soul.css` | 4.3 KB | 1.5 KB |
| `library/soul.js` | 2.3 KB | 0.9 KB |
| `library/bestiary.json` | 12.0 KB | 5.1 KB |
| `parent-loader.html` | 1.0 KB | 0.5 KB |
| `viewer-v1.html` | 127.2 KB | 30.5 KB |
| **library + parent + viewer, in all** | 408.8 KB | **275.6 KB** |

## Soul pages (50)

Target: 6 KB or less after brotli.

| | Raw | Brotli | CBOR metadata |
|---|---:|---:|---:|
| average, all fifty | 14.9 KB | 5.3 KB | 444 B |
| average, the 3 with their nine weeks | 16.3 KB | 5.8 KB | 426 B |
| largest: #8,631,195,235 (with weeks) | 16.7 KB | 5.9 KB | 395 B |
| #4,203,118,557, with weeks | 16.2 KB | 5.8 KB | 461 B |
| #8,631,195,235, with weeks | 16.7 KB | 5.9 KB | 395 B |
| #1,162,087,612, with weeks | 16.0 KB | 5.6 KB | 423 B |

All fifty are within 6 KB.

## Draw lists

One per batch: a line of text, and the batch's payments as 32-byte strings in its metadata.

| Payments in the batch | Bytes | Bytes per soul |
|---:|---:|---:|
| 10 | 473 | 47 |
| 50 | 1,834 | 37 |
| 100 | 3,534 | 35 |
| 250 | 8,634 | 35 |
