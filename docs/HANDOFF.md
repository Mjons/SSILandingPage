# Handoff: Ten Billion Souls on Bitcoin, Phase 2 prototype

For the next agent working in this repo. Read this first, then `docs/MASTER_CHECKLIST.md`. The checklist, the decisions log and the pricing page stay on Michael's machine (this repo is public), so look for them in the local `docs/` folder.

## Context in one paragraph

Ten Billion Souls (`public/souls/`, live at ssi.design/souls) is becoming a Bitcoin ordinals project: every unlocked soul is inscribed as a child of one parent inscription, with its written life, a nine-week curriculum and a portrait. Michael (the owner) has approved the plan and the price curve. The real Bitcoin node (RIG2) is not set up yet, so **your job is Phase 2: build every inscription file for real and prove it works against a simulated chain.** When RIG2 is ready, the same files go to signet unchanged.

## Read these

| File | What it gives you |
|---|---|
| `docs/souls-ordinals/ARCHITECTURE.md` | The inscription tree, the parent loader, the draw, verification, soul metadata |
| `docs/souls-ordinals/DECISIONS.md` | What's decided and what's **open** (don't decide open items yourself) |
| `docs/souls-ordinals/UNLOCK_PRICING_REFERRALS.md` | Flow, price curve, referrals |
| `docs/souls-ordinals/ECHOES_AND_CURRICULUM.md` | Curriculum shape (Echoes are season two: out of scope) |
| `docs/souls-ordinals/MOBILE.md` | Phone-first requirements |
| `souls-tools/briefs/HOUSE.md` | House rules for writing a life. Any generated text follows them. |
| Planning doc | https://claude.ai/artifact/XeXesMERTh12ucoQuqQT69 |

## The existing code

- `public/souls/index.html`: the field viewer (about 110 KB, WebGL2: 25,000 clusters × 400,000 motes). It loads data with `fetch("./showcase.json")`, `fetch("./lives/<n>.md")` and `fetch("./bestiary/index.json")`, plus `../key.js` and `./sheet.js`.
- `public/souls/sheet.js`: **the frozen v1 formula. Never change it.** Inscribe it byte for byte.
- `public/souls/showcase.json`, `lives/*.md`: the first fifty lit souls. `bestiary/`: 52 JPG paintings standing in as portraits.
- `souls-tools/`: briefs for the lives, `showcase.mjs`, `shot.mjs`, `tour/render.mjs`.

## What to build (all new, under `ordinals/`)

1. **`ordinals/mock-ord/`**: a small Node server that serves a fake chain from a fixtures file, with the same paths `ord` serves:
   - `GET /content/<ID>` (honours `content-encoding: br`)
   - `GET /r/children/<ID>/<PAGE>` (100 per page, `{ids, more, page}`)
   - `GET /r/blockhash/<HEIGHT>` (JSON string)
   - `GET /r/metadata/<ID>` (JSON string of hex CBOR)
   - `GET /r/sat/<SAT>/at/<INDEX>` (negative index = newest)
   - `GET /r/inscription/<ID>`
2. **`ordinals/inscriptions/`**, the files that will actually be inscribed:
   - `library/sheet.js`: a byte-identical copy.
   - `library/fonts`: the IM Fell faces the viewer uses, cut down to the letters used.
   - `parent-loader.html`: tiny; fetches `/r/sat/<OWN_SAT>/at/-1` and runs that viewer.
   - `viewer-v1.html`: `public/souls/index.html` adapted for the chain. Data comes from `/r/children/<PARENT>` plus each child's metadata, not from `showcase.json`. Every path is absolute (`/content/<ID>`, `/r/...`), with no external requests (no Google Fonts, no CDNs).
   - `soul.html` template plus a build script that writes one page per soul. Portrait first, then the nine moments, then the week's practice. Phone-first. Target **6 KB or less after brotli**.
   - A metadata builder (CBOR): `n`, `drawHeight`, `paymentTxid`, `season`, `sheetVersion: 1`, traits (century, region, kind, theme).
3. **The draw and its check.** Use exactly this, so the viewer and the service agree:
   ```
   input  = blockhashHex + ":" + paymentTxid + ":" + counter   (UTF-8; counter starts at 0)
   digest = SHA-256(input)
   soul   = (BigInt(first 8 bytes of digest, big-endian) mod 10,000,000,000) + 1
   ```
   If that number is already lit, add 1 to the counter and draw again. The viewer recomputes each child's number from `/r/blockhash/<drawHeight>` and **leaves a child dark when its number doesn't match.**
4. **Fixtures:** the first fifty as children of a fake parent, each with a valid draw, plus **one deliberately fake soul** whose number doesn't match its draw. Michael never had a real draw for the first fifty: give them a fixture season ("genesis") and document that the check is waived for that season.
5. **The phone pass:** the soul page reads well at 390 px wide. The viewer gets a lighter phone mode (fewer motes, pixel density capped at 2, pauses when the tab is hidden) and a static fallback when WebGL2 is missing.
6. **`ordinals/README.md`**: how to run it (`node mock-ord/server.js`, then which URL to open), what's real and what's simulated, and the byte size of each file raw and compressed.

## Definition of done

- The parent loader opens on the mock server, loads viewer v1 from its sat, and lights all fifty genesis souls.
- The fake soul stays dark.
- Swapping in a "v2" viewer on the parent's sat changes what the loader shows, with no other change.
- Each soul page is 6 KB or less compressed, and readable on a 390 px phone screen.
- No inscription file requests anything outside `/content` and `/r`.
- Screenshots of the phone and desktop views, and the size table, are in `ordinals/README.md`.

## Hard rules

- **No mainnet, no spending, no keys.** Never ask for or handle seed words, passwords or wallet files. Michael approves every spend himself.
- **Don't modify `public/souls/sheet.js`** or change how the live site behaves. Prototype work lives in `ordinals/`.
- **Don't decide open items** (seasons, curriculum pace, where reflections live, the selling entity). Leave a clearly marked TODO and keep going.
- **Generated text follows `souls-tools/briefs/HOUSE.md`:** no em or en dashes, never name the idea, concrete images.
- Work on a branch and open a PR. Don't push to `main`; it deploys the site.

## Out of scope for now

Echoes (season two), the portrait engine (Phase 4; use the bestiary JPGs as stand-ins, loaded by inscription ID), the payment and unlock service (Phase 5), and anything on mainnet.

## When you're done

Update `docs/MASTER_CHECKLIST.md` Phase 2 ticks, write what you learned into `ordinals/README.md`, and list anything you found that changes the architecture.
