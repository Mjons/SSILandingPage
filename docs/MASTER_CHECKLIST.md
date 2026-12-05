# Master checklist: Ten Billion Souls on Bitcoin

The foundation, in order. Tick items as they land. Live planning doc: https://claude.ai/artifact/XeXesMERTh12ucoQuqQT69

Legend: **[You]** only you can do it (keys, money, accounts) · **[Claude]** I build it · **[Ian]** accountant

---

## Phase 0. Decisions and people (today, 30 min)

- [x] Price curve approved (the Cascade, see `souls-ordinals/UNLOCK_PRICING_REFERRALS.md`)
- [x] 21 of 32 planning decisions answered (see `souls-ordinals/DECISIONS.md`)
- [ ] **[Ian]** Who sells: 2711984 Ontario Inc. or you personally
- [ ] **[Ian]** How referral payouts and free-tier fees are booked
- [ ] **[You]** Seasons: open-ended or seasons (#8)
- [ ] **[You]** Curriculum pace, where reflections live, tenth moment public or private (#16 to #18)

## Phase 1. RIG2 becomes a Bitcoin node (start first: it syncs for days)

Hardware
- [ ] **[You]** Confirm RIG2 has about 2 TB free on an SSD (Bitcoin Core with `txindex` plus the `ord` index with sat index). NVMe strongly preferred.
- [ ] **[You]** Confirm RIG2's OS (Windows, or Linux / WSL) and tell Claude, so the exact commands match.

Bitcoin Core
- [ ] **[You]** Download Bitcoin Core from https://bitcoincore.org/en/download/ (the only official source).
- [ ] **[You]** Verify the download against `SHA256SUMS` (and its signatures) before running it.
- [ ] **[You]** Create `bitcoin.conf` with at least:
  ```
  server=1
  txindex=1
  ```
  (`ord` needs `txindex`. Keep RPC on localhost or Tailscale only.)
- [ ] **[You]** Start **signet** first (small, syncs fast): `bitcoind -signet`
- [ ] **[You]** Start **mainnet** sync in parallel: `bitcoind` (days of wall clock; leave it running)

ord
- [ ] **[You]** Download `ord` from https://github.com/ordinals/ord/releases (latest release for RIG2's OS).
- [ ] **[You]** Signet index with sats: `ord --signet --index-sats server` (keep running; explorer at http://localhost)
- [ ] **[You]** Signet wallet: `ord --signet wallet create`, then write the 12 words **on paper**. Never type them into a chat, doc or Vaultwarden on the same machine.
- [ ] **[You]** Signet address: `ord --signet wallet receive`, then get test coins from a signet faucet.

Safety
- [ ] **[You]** RPC and the ord server reachable only on localhost or Tailscale.
- [ ] **[You]** A hardware wallet for the **grandparent** (the book), kept cold. A separate **minting wallet** (ord) that will hold only the parent plus a small fee float.

## Phase 2. Prototype (Claude, starts now in parallel)

- [x] **[Claude]** Simulated chain: a small local server answering the same lookups `ord` serves (`/content`, `/r/children`, `/r/blockhash`, `/r/metadata`, `/r/sat`).
- [x] **[Claude]** Inscription files, built for real:
  - [x] `sheet.js` v1 as a library inscription (unchanged formula)
  - [x] Typeface: IM Fell, cut down to the letters used
  - [x] Parent **loader** (runs the newest viewer reinscribed on its own sat)
  - [x] Viewer v1: the field, lit from the parent's children, with the number check
  - [x] Soul page (portrait first, life, this week's practice), compressed with brotli
  - [x] Soul metadata: number, draw height, payment ID, season, traits
- [x] **[Claude]** Block-hash draw + verification: fake souls stay dark.
- [x] **[Claude]** Mobile pass on the soul page; the field's lighter phone mode, plus a fallback when WebGL2 is missing.
- [ ] **[You]** Look at it on your phone and desktop; say what to change.
- [ ] **[You]** Review the drafted nine weeks for three lives (`ordinals/src/curriculum/`) and the findings in `ordinals/README.md` (the draw check can be gamed by a key holder; fonts are most of the inscription cost).

Built in `ordinals/`: run `node ordinals/build.mjs`, then `node ordinals/mock-ord/server.js`. Sizes in `ordinals/SIZES.md`.

## Phase 3. Signet run (when RIG2's signet node and ord are up)

- [ ] **[Claude + You]** Inscribe on signet, same files as Phase 2: library, a test grandparent, parent, viewer, 3 souls with `--parent`, 1 Echo.
- [ ] **[You]** Open them on your signet explorer and on a phone; confirm the field lights itself.
- [ ] **[Claude]** Test reinscribing viewer v2 on the parent's sat; confirm the loader picks it up.

## Phase 4. Portrait engine (a few sessions)

- [ ] **[Claude]** One deterministic impasto engine: `paint(soul number)`; the first fifty are the test set.
- [ ] **[You]** Approve the look. The engine is inscribed once and can never change.

## Phase 5. Unlock service (about half a day)

- [ ] **[Claude]** Wallet payment (Xverse, UniSat) with the referral output in the same transaction
- [ ] **[Claude]** Block-hash draw → life + curriculum written → **review queue** → inscribe → send
- [ ] **[Claude]** Free tier gate: one per wallet + a short question about the reader's own life + your approval
- [ ] **[Claude]** Referral Echoes; share cards (1:1 and 9:16); gift links
- [ ] **[Claude]** Phone flow: deep link into the wallet app; QR code on desktop
- [ ] **[You]** Review and approve test lives end to end on signet

## Phase 6. Mainnet genesis (needs your spend approval)

- [ ] **[You]** Approve the budget: setup about $50 to $400 at today's fees, plus the free tier (about $300 to $700 for 100 souls)
- [ ] **[You]** Source a sat mined on Dec 1, 2026 for the parent (optional, cheap)
- [ ] **[Claude + You]** Inscribe: the book (grandparent), library, parent on its sat, viewer v1
- [ ] **[You]** Move the grandparent to cold storage
- [ ] **[Claude + You]** Inscribe the first fifty for the gated readers

## Phase 7. Open the doors

- [ ] Free tier (souls 1 to 100) to proven readers
- [ ] Open unlocks on ssi.design/souls along the Cascade curve
- [ ] List on UniSat, Gamma, Ordinals Wallet (OpenSea if it ships)
- [ ] Decide and announce the burn milestone (the Birth)

## Site and book cleanups (any time)

- [ ] Remove the "87%" stat from the landing page
- [ ] Align the landing page tone: the book says "not to test it"
- [ ] Send two-sentence author beats for Chapters 5 and 6
