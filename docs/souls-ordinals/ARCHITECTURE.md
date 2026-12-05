# On-chain architecture

Every lit soul is a child of one parent inscription. Everything a soul needs to render is inscribed once and shared.

```
SSI book (grandparent, cold storage)
└─ Ten Billion Souls (parent: the field viewer, a loader)
   ├─ Lit soul #N  (one child per sat)
   │   ├─ Echo     (child of a soul, season two)
   │   └─ Tenth moment (child of a soul, holder's own words)
   └─ Almanac      (periodic child listing recent souls)

Shared library (inscribed once, read through recursion, not children):
   sheet.js v1 (the specification) · portrait engine · IM Fell typeface subset

Sealed souls: never inscribed; computed from sheet.js on demand.
```

## Lore mapping

| Mechanic | Lore |
|---|---|
| Grandparent: the SSI book | The whole, before it fragmented |
| Parent: Ten Billion Souls | The incubator; only its holder can light a soul |
| Shared library via recursion | Chapter 2's asset library, "authored once, installed everywhere" |
| A lit soul on one sat | One consciousness, one sealed room |
| Sealed souls | Potential, readable only as a sheet |
| Commit, then reveal | The reveal transaction is "break the seal" |
| Number drawn from a block hash | Souls are given, not chosen |
| The field reads its own children | The whole watching its pieces light |
| Echo: a child of a soul | Another soul's pattern, rendered in your life |
| Burning the parent | The Birth: nothing new can be lit |

## The parent inscription

- **Content:** a small loader. It runs the newest viewer reinscribed on the parent's own sat (`/r/sat/<SAT>/at/-1`). Viewer v1 is about 26 KB compressed.
- **Lighting:** the viewer reads `/r/children/<PARENT_ID>/<PAGE>` (100 per page) and lights each soul.
- **Custody:** every unlock spends the parent, so it lives in a dedicated minting wallet on RIG2 holding only the parent and a fee float. The grandparent stays cold.
- **Verification:** each soul's metadata names the block height and payment ID it was drawn from. The viewer recomputes the number from `/r/blockhash/<HEIGHT>`; a mismatch stays dark, so a stolen key cannot light fakes.
- **Almanacs:** at scale the parent inscribes children listing recent souls (inscription ID to number), so the viewer avoids one lookup per soul.
- **Sat:** one mined on Dec 1, 2026, the day the book went public.
- **Burn:** burning the parent closes the collection forever and freezes the last viewer version.

## The draw

```
soul = (SHA-256(blockhash(height of the confirming block) || payment txid) mod 10,000,000,000) + 1
```

If the number is already lit, hash again with a counter. Anyone can recompute it from the chain.

## Soul inscription contents

- HTML page: portrait first, the nine moments, the curriculum; loads the library by inscription ID.
- Brotli-compressed (`content-encoding: br`), about 5 KB per soul.
- CBOR metadata: `n` (number), `drawHeight`, `paymentTxid`, `season`, `sheetVersion: 1`, traits (century, region, kind, theme) for marketplace filters.

## Recursive endpoints used

`/content/<ID>`, `/r/children/<ID>/<PAGE>`, `/r/blockhash/<HEIGHT>`, `/r/metadata/<ID>`, `/r/sat/<SAT>/at/<INDEX>`. Docs: https://docs.ordinals.com/inscriptions/recursion.html
