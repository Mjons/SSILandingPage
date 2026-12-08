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
| `inscriptions/souls/<n>.html`: the first fifty, each with `.cbor` metadata and a readable `.json` copy | Eight test souls (`souls/test-*`): two drawn, six fakes. Two draw lists (`draw-lists/`): the parent's, and a stray one for fake-6 |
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

**Seal first, with draw lists (decision 42).** Paid unlocks wait for a draw list: one child of the parent per batch, whose metadata names every payment in it (32-byte strings, about 35 bytes a soul). The block that draws them is the one *after* the list's block, so when the list was written nobody could know the hash that numbers it. Each soul names its list in its metadata (`list`). See [lib/draw.mjs](lib/draw.mjs).

The viewer first reads the parent's draw lists and asks the chain for each list's height (`/r/inscription/<ID>`). Then it goes through the children in inscription order. A child stays dark when:

- its metadata has no valid number, or a `sheetVersion` other than 1
- its number is already lit
- it names no draw list, or a list that is not a child of the parent
- its payment is not on its list
- its `drawHeight` is not the block after its list's block
- its payment txid was already used. Without this rule, a copy of a real soul's payment would pass by claiming the number at counter 1.
- its block is unknown, or its number isn't what its draw gives

The viewer has its own SHA-256 (about 1 KB), because `crypto.subtle` doesn't exist on plain-http pages, such as an `ord` explorer on RIG2's LAN address.

**Genesis.** The first fifty never had a draw. They carry `season: "genesis"` with `drawHeight` and `paymentTxid` set to null, and the check is waived for them. The waiver applies only to the fifty numbers written into viewer v1, and each number only once, so nobody can claim "genesis" for a new number later.

Results on the mock: 52 lit (the fifty and test A and B), and 6 dark. Run `node ordinals/mock-ord/check.mjs` with the mock up: it cuts the check out of the built viewer, runs it against the mock, and fails unless exactly these light.

| Test soul | Tries to | Why it stays dark |
|---|---|---|
| fake-1 | claim a number its draw doesn't give | its number does not match its draw |
| fake-2 | reuse A's payment | a payment used twice |
| fake-3 | pass as one of the first fifty | not one of the first fifty |
| fake-4 | the old hole: a made-up payment on no list, drawn from a block already mined. It was lit before draw lists | not on one of the parent's draw lists |
| fake-5 | get on a list, then pick a later block | drawn from the wrong block |
| fake-6 | use a draw list of its own, not under the parent | not on one of the parent's draw lists |

## Metadata (CBOR)

`n`, `season`, `list` (its draw list's ID), `drawHeight`, `paymentTxid`, `sheetVersion: 1`, `name`, `years`, `place`, `ages`, `painting`, `traits {century, region, kind, theme}`. The fifty also carry `sheet` and `look`, because their lives were written before the formula, and the viewer keeps the sheet a life was written from. The fields beyond the handoff's list are what the viewer needs to light and list a soul without fetching its page. Metadata averages 444 bytes.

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

1. **Closed: the check used to stop chosen numbers only if the payment was real.** Whoever held the parent's key could make up a `paymentTxid` and try new ones until the draw gave the number they wanted. Draw lists close it: payments are fixed on chain before the block that numbers them exists (fake-4 and fake-5). A key holder can still put made-up payments on a list, but can't know what number any of them will get, so it buys nothing.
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

### RIG2 first

- **No pruning.** `bitcoin.conf` must not have a `prune=` line. `ord` needs every block since inscriptions began, and a pruned node has to download the whole chain again.
- **`txindex=1`.** If it was added after syncing started, Bitcoin Core builds the index in the background; nothing is downloaded again.
- **Signet cannot hold these files.** `ord` 0.29.1's wallet refuses any signet inscription over 1,024 bytes ("exceeds 1024 byte limit for signet inscriptions"), and no flag lifts it. Only `soul.js`, the parent loader and a draw list fit. The first real run was therefore on regtest (`bitcoind -regtest`, `ord --regtest`, coins from `generatetoaddress 101 <address>`, one mined block wherever these steps wait for one). Regtest and mainnet have no such limit. Read "signet" below as "regtest".
- **Signet is a separate chain:** `bitcoind -signet`, settings under `[signet]` in `bitcoin.conf`. It is small and syncs in hours.
- **`ord`:** the latest release from https://github.com/ordinals/ord/releases. Then `ord --signet --index-sats server --http-port 8080`. The sat index is needed on signet because the loader asks `/r/sat/<SAT>/at/-1`. Mainnet can skip it.
- **Check the flags** this plan uses against `ord wallet inscribe --help` on the installed version: `--parent`, `--compress`, `--cbor-metadata`, `--sat`, `--reinscribe`, `--fee-rate`.
- **Wallet:** `ord --signet wallet create`, the words on paper, then `ord --signet wallet receive` and test coins from a signet faucet.
- **Open it over HTTPS, or on the machine itself.** Chrome only accepts brotli over HTTPS or on localhost, and `ord` answers a compressed inscription with 406 otherwise ("content encoding `br` is not acceptable"). From another device, share the server with a certificate (`tailscale serve --https=443 http://127.0.0.1:8080`) or start `ord server` with `--decompress`.
- **Wallet commands need the server.** With the server on port 8080, every wallet command takes `--server-url http://127.0.0.1:8080` before its subcommand: `ord --signet wallet --server-url http://127.0.0.1:8080 inscribe ...`.

### Inscribing

Keep one file of real IDs, for example `signet-ids.json`, and add to it after every step:

```json
{
  "sat": 1234567890,
  "library/sheet.js": "<inscription id>",
  "library/fonts/fell-english.woff2": "<inscription id>"
}
```

`sat` is the sat the parent will sit on. Pick one the signet wallet owns before step 3, because the loader's own text names it.

After each step run `node ordinals/build.mjs --ids signet-ids.json` (give the path to wherever the file is kept). It rebuilds the files with the IDs it has, leaves the fake chain alone, and ends with a list of which files are still waiting on an ID. Everything not on that list is ready to inscribe. The build needs Python with `fontTools` and `brotli` as well as Node. In this mode it also removes the mock's test souls and draw lists from `inscriptions/`; a plain `node ordinals/build.mjs` brings them back.

If Bitcoin Core's data is not in the default folder, every `ord` command also takes `--bitcoin-data-dir <folder>`, and `--data-dir <folder>` if ord's own index is kept elsewhere. `ord` 0.29.1 needs Bitcoin Core 28 or newer.

1. The library files that need no IDs: `sheet.js`, `key.js`, `soul.js`, the four fonts, `OFL.txt`.
2. The portrait stand-ins (or the engine, after Phase 4). Then `soul.css` and `bestiary.json`, which now have their IDs.
   - All fifty paintings and their thumbnails are about 4.6 MB, which is more than a signet faucet usually gives. For a first run, inscribe one painting and one thumbnail (`public/souls/bestiary/04.jpg` and `thumb/04.jpg`) and put their IDs in the ids file as `"portrait/*"` and `"portrait/thumb/*"`. Every painting not listed by its own key (`"portrait/04.jpg"`) then uses those two.
3. The parent loader, on its sat (`--sat`).
4. Viewer v1, reinscribed on the same sat (`--sat`, `--reinscribe`).
5. The first fifty, with `--parent`, `--compress` and `--cbor-metadata souls/<n>.cbor`.
6. A batch, sealed first:
   - `node ordinals/draw-batch.mjs list <batch> <txid> [<txid> ...]` writes the list's text and metadata into `ordinals/batches/<batch>/`. On signet any transaction of yours will do as a payment.
   - Inscribe `draw-list.txt` with `--parent` and `--cbor-metadata draw-list.cbor`.
   - `node ordinals/draw-batch.mjs draw <batch> <list ID> --parent <parent ID> --ord http://<rig2>:8080` checks the list on chain, waits for the next block, draws every payment from that block's real hash, and writes `draws.json`.
   - `node ordinals/build.mjs --ids signet-ids.json --draws ordinals/batches/<batch>/draws.json` builds those souls (`souls/test-<batch>-<k>`). Inscribe them **in the order listed**, each with `--parent`, `--compress` and its `.cbor`.
7. Open the parent on RIG2's explorer. The fifty and the batch should light. To see a soul refused, inscribe one of the batch's souls a second time: the copy reuses a payment and should stay dark.
   - The other refusals: add `--fakes` to the `--draws` build. It writes six more souls, `souls/test-<batch>-fake-*`, each breaking one rule (no list, payment not on the list, wrong block, a payment reused, a false claim to the first fifty, a list that is not the parent's). Inscribe `draw-lists/stray.txt` with its `.cbor` and WITHOUT `--parent`, put its ID in the ids file as `"draw-lists/stray"`, rebuild, then inscribe the six with `--parent`. All six should stay dark.
8. A second viewer: inscribe `viewer-v2-test.html` on the parent's sat with `--reinscribe`. The parent should now show the plain list. Then inscribe `viewer-v1.html` on the sat again, and the field comes back: the newest inscription on the sat is always the one that runs.

`draw-batch.mjs` was tried against the mock: it draws the same numbers for A and B as the fixture build, and refuses a list that is not the parent's child. On 2026-12-08 it ran against a real `ord` 0.29.1 on regtest (RIG2): three of the first fifty and a batch of two lit, and a second copy of a batch soul stayed dark as "already lit". The viewer there is the one before the cap of one million was added.
