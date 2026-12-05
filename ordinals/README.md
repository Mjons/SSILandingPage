# Ten Billion Souls on a simulated chain (Phase 2)

Every file that will be inscribed, built for real and served by a fake `ord` server. When RIG2's signet node is up, the same files go to signet. Only the inscription IDs change (see [To signet](#to-signet)).

Nothing here touches the live site. `public/souls/sheet.js` is copied byte for byte, and the build stops if the copy differs.

## Run it

```sh
node ordinals/build.mjs              # writes inscriptions/, mock-ord/fixtures.json, SIZES.md
node ordinals/mock-ord/server.js     # then open http://localhost:8080/
node ordinals/mock-ord/server.js --v2   # the same chain, with a test viewer v2 reinscribed on the parent's sat
```

`http://localhost:8080/` redirects to the parent's `/content/<ID>`, just as an explorer would open it. You can add these to that address:

| Add | Does |
|---|---|
| `#4203118557` | Flies to that soul |
| `?light` / `?full` | Forces the phone mode on or off (it switches on by itself on a touch screen under 820 px) |
| `?nogl` | Shows the still fallback, as a browser without WebGL2 would see it |

Node 22 or later, and Python with `fontTools` and `brotli` for the font subsets. Nothing is installed.

## What's real and what's simulated

| Real (will be inscribed as is) | Simulated |
|---|---|
| `inscriptions/library/`: `sheet.js` (byte-identical), `key.js`, four IM Fell faces cut down to the letters used, the font licence, `soul.css`, `soul.js`, `bestiary.json` | The chain: every inscription ID, sat, block height and block hash in `mock-ord/fixtures.json` is made up |
| `inscriptions/parent-loader.html` | The parent's sat (`1987654321098765`), until the real Dec 1, 2026 sat is bought |
| `inscriptions/viewer-v1.html` | The portraits: the Bestiary JPGs, served by the mock as stand-in inscriptions and never inscribed from here (the portrait engine is Phase 4) |
| `inscriptions/souls/<n>.html`: the first fifty, each with `.cbor` metadata and a readable `.json` copy | Five test souls (`souls/test-*`): two drawn, three fakes |
| | `viewer-v2-test.html`: a plain list, only there to prove that the loader picks up a newer viewer |

## How it fits together

1. **The parent** ([src/parent-loader.html](src/parent-loader.html), 0.5 KB) fetches `/r/sat/<its sat>/at/-1`, the newest inscription on its own sat, and runs it with `document.write`. If that newest inscription is the loader itself (no viewer yet), it says so and does not loop.
2. **Viewer v1** ([src/viewer-v1.html](src/viewer-v1.html)) is a fork of `public/souls/index.html`, reinscribed on the parent's sat. The parent's ID is written into it at build time, since the viewer is always inscribed after the parent. What it changes from the live page:
   - It lights souls from `/r/children/<PARENT>/<page>` plus each child's `/r/metadata`, not from `showcase.json`.
   - It reads each life from the child's own page (`/content/<child>`), not from `lives/<n>.md`.
   - It loads fonts, `sheet.js`, `key.js` and the bestiary list by inscription ID. There are no Google Fonts, no favicon and no relative paths. Portraits and thumbnails come from `/content/<ID>` too.
   - It adds the draw check, described below.
   - It adds a card link to the soul's own page.
   - It adds a phone mode. A cluster draws about one sealed soul in three, plus every lit one (121k of 400k points, drawn from an index buffer). The nearest shapes drop from 64 to 24, pixel density stays capped at 2, and the searches skip undrawn points.
   - It draws nothing while the tab is hidden.
   - It adds a still fallback when WebGL2 is missing: the whole drawn once in 2D, lit clusters ringed, and a list that leads to each soul's page.
3. **Soul pages** ([build.mjs](build.mjs) `soulPage`) put the portrait first, then the nine moments, then the nine weeks. Each page holds only its own words. Style, fonts, the share bar, "the one rule" and the depersonalization note come from `library/soul.css` and `library/soul.js`, so no soul pays for them. Line breaks inside a moment, as in letters and logbooks, survive through `white-space: pre-line`.

## The draw and the check

The same rule is in [lib/draw.mjs](lib/draw.mjs) (for the unlock service) and in the viewer:

```
input  = blockhashHex + ":" + paymentTxid + ":" + counter   (UTF-8; counter starts at 0)
soul   = (first 8 bytes of SHA-256(input), big-endian) mod 10,000,000,000 + 1
```

The viewer goes through the children in inscription order. A child stays dark when:

- its metadata has no valid number, or a `sheetVersion` other than 1
- its number is already lit
- its payment txid was already used. Without this rule, a copy of a real soul's payment would pass by claiming the number at counter 1.
- its block is unknown, or its number isn't what its draw gives

The viewer has its own SHA-256 (about 1 KB), because `crypto.subtle` doesn't exist on plain-http pages, such as an `ord` explorer on RIG2's LAN address.

**Genesis.** The first fifty never had a draw. They carry `season: "genesis"` with `drawHeight` and `paymentTxid` set to null, and the check is waived for them. The waiver applies only to the fifty numbers written into viewer v1, and each number only once, so nobody can claim "genesis" for a new number later.

Results on the mock: 52 lit (the fifty and test A and B), and 3 dark:

| Test soul | Why it stays dark |
|---|---|
| fake-1 | its number does not match its draw |
| fake-2 | a payment used twice |
| fake-3 | not one of the first fifty |

## Metadata (CBOR)

`n`, `season`, `drawHeight`, `paymentTxid`, `sheetVersion: 1`, `name`, `years`, `place`, `ages`, `painting`, `traits {century, region, kind, theme}`. The fifty also carry `sheet` and `look`, because their lives were written before the formula, and the viewer keeps the sheet a life was written from. The fields beyond the handoff's list are what the viewer needs to light and list a soul without fetching its page. Metadata averages 444 bytes.

## Sizes

Full table in [SIZES.md](SIZES.md), regenerated by every build.

| | Brotli |
|---|---:|
| Viewer v1 | 30.0 KB |
| Parent loader | 0.5 KB |
| Shared library: `sheet.js`, `key.js`, soul style and script, bestiary list, licence | 18 KB |
| Fonts (four faces, already compressed) | 227 KB |
| **Everything inscribed once** | **275 KB** |
| A soul page, average of the fifty | 5.3 KB |
| A soul page with its nine weeks (3 drafted) | 5.6 to 5.9 KB |

All fifty pages are within 6 KB. Projection: with nine weeks added to every life, the largest (#9,108,953,341) would be 6.16 KB, just over the target.

## Screenshots

| | |
|---|---|
| ![Soul page on a phone](screenshots/soul-phone.jpg) | ![The nine weeks on a phone](screenshots/soul-phone-weeks.jpg) |
| Soul page, 390 px: portrait, name and number on first paint, share and "a soul of your own" at the thumb | The nine weeks (Tordis, drafted) |
| ![Field in phone mode](screenshots/field-phone-light.jpg) | ![Still fallback](screenshots/field-phone-still.jpg) |
| The field in phone mode, inside Tordis | No WebGL2: the still field, lit clusters ringed |
| ![Field on desktop](screenshots/field-desktop.jpg) | ![Soul page on desktop](screenshots/soul-desktop.jpg) |
| Viewer v1 on desktop, reading a moment fetched from the soul's inscription | Soul page on desktop: the portrait stays beside the words |

![The loader running v2](screenshots/loader-v2.jpg)
With `--v2`, the same loader runs the test viewer instead. Nothing else changed.

## What I found that changes the architecture

1. **The check stops chosen numbers only if the payment is real.** Whoever holds the parent's key can make up a `paymentTxid` and try new ones until the draw gives the number they want. That takes about ten billion hashes: minutes on a GPU. The viewer can't see whether a txid exists. ARCHITECTURE.md's "a stolen key cannot light fakes" holds only against someone who doesn't bother. Possible fixes: check the payment through a recursive endpoint, if `ord` offers one for transactions (to confirm), or have the service publish payments in an almanac child signed some other way. **Decide before mainnet.**
2. **Fonts are most of the cost.** 227 of the 275 KB inscribed once are the four IM Fell faces. ASCII alone is 40 KB a face, because the outlines are detailed. Ways to cut:
   - Drop Latin Extended-A, about 9 KB a face. Names it covers, like Stanisław, then fall back to Georgia.
   - Drop the italic, 64 KB. Italics would be slanted by the browser.
   - Inscribe the English face only.

   I already dropped French Canon italic (45 KB): only the key's "?" used it, and the browser slants the roman instead.
3. **The counter depends on order.** "Already lit, draw again" means a soul's number depends on which souls came before it. The viewer replays children in inscription order, so the unlock service must inscribe souls in the order it drew them.
4. **The viewer knows its parent by ID**, written in at build time, not by reading its own URL. Explorers and marketplaces serve `/content/<ID>` under different paths. This works because the viewer is always inscribed after the parent.
5. **One request per soul for metadata.** At 50 souls the field lights in well under a second on the mock. At thousands it will need the almanacs ARCHITECTURE.md already plans. The viewer fetches eight at a time.
6. **Soul pages fit, barely.** The nine weeks add about 0.5 KB. If the curriculum grows (reflections, longer practices), the 6 KB target needs either shorter lives or the weeks moved into a child inscription.

## Left open (marked TODO in the code)

- **Seasons** (decision 8): test souls carry a made-up `season: "test"`.
- **Pace of the weeks** (decision 16): the page lists all nine weeks and marks none as this week's.
- **Where a shared link lands**: `soul.js` shares `https://ssi.design/souls/#<n>`.
- **The unlock flow** (Phase 5): "a soul of your own" links to the live field for now.
- **Traits**: `region` is the sheet's own words ("west Norway"). A coarser list may filter better on marketplaces.
- **The nine weeks** are drafted for three lives only: #1,162,087,612 (Kalu, with the three approved rows), #4,203,118,557 (Tordis) and #8,631,195,235 (Noelia). They're drafts for Michael's review, in `src/curriculum/`. The other 47 pages say "not drafted yet".

## To signet

Inscribe in this order, because each step needs the IDs before it:

1. The library files.
2. The portrait stand-ins (or the engine, after Phase 4).
3. The parent loader, on its sat.
4. Viewer v1, reinscribed on the same sat.
5. The souls, with `--parent`, `--compress` and `--cbor-metadata souls/<n>.cbor`.

After each step, put the real IDs in a JSON file keyed like `fixtures.json` (`"library/sheet.js": "<id>"`), then rebuild with `node ordinals/build.mjs --ids that.json`. The pages that reference those IDs then pick them up.
