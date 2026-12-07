# Living Canvas: visual asset production plan

**Rules**
- Only official brand artwork and approved colours.
- No Green Rebel assets.
- No stock produce cut-outs.
- Every asset has one top-left key light and a baked contact shadow.

## 1. Existing brand assets (in `src/assets/images/brand/`)

| File | Use in Living Canvas | Status |
|---|---|---|
| `namemark-stack.svg`, `namemark-line.svg` | Hero logo, header | Ready (vector) |
| `tiger-head-left.png` / `-right.png` | Ch 1 corner tigers | Check resolution ≥ 1600px tall for 2×; needs a baked shadow |
| `token-tiger.png`, `token-tigers.png` | Ch 5 card corner; header crest | Ready |
| `logo-tiger-namemark-left/right.png` | Footer / Ch 6 | Ready |
| `stamp-gold.png`, `stamp-orange.png`, `logo-stamp-distressed-*.png` | Ch 2 stamps | Need per-city versions (Calcutta, London, Dubai): **open (Q2)** |
| `greaseproof-gold.png`, `greaseproof-orange.png` | Ch 4 sheets | 300×300px tiles [V]. Fine as a repeat; need torn-edge alpha versions for sheets |
| `tiger-head-left/right.png` (measured) | Ch 1 | 643×967px [V]. Enough for about 480px rendered at 2× |
| `map.webp`, `world-land.svg`, `menu-back-map.png` | Ch 3 ground | Ready |
| `ship.png`, `compass.png` | Ch 3 mid | **Too small:** `ship.png` is 196×190px [V]. Needs a vector or ≥ 800px master |
| `mountains-b.png`, `mountains-c.png` | Ch 3 ground and mid | **Too small:** `mountains-b.png` is 355×208px [V]. Needs a ≥ 2000px master |
| `frame.png` | Print frames, Ch 4 | Ready |
| `voyage-sea.png/.svg` | Ch 3 sea band | Ready |

## 2. New assets required (subject to approval, Q2 and Q3)

| # | Asset | Chapter | Source | Spec |
|---|---|---|---|---|
| N1 | Three city stamps | Ch 2 | Drawn from the existing stamp artwork | SVG, one colour each (gold / tiger) |
| N2 | Torn greaseproof sheets ×3 | Ch 4 | Scan of the real greaseproof | PNG → AVIF with alpha, 2400px long edge |
| N3 | Dish cut-outs ×6 (signature dishes) | Ch 4 | New shoot: overhead, top-left key, neutral ground for clean masking | AVIF/WebP with alpha, 1600px, ≤ 120 KB |
| N4 | Steam wisps ×2 | Ch 4 mid | Shot on black, screen-blended into an alpha PNG | ≤ 60 KB |
| N5 | Paper texture grounds (sand, paper) | All | Scan of the brand stock | Tileable 1024px, ≤ 80 KB |
| N6 | Bill holder object | Ch 6 | Exists in the current footer; re-shoot with a top-left light if needed | AVIF with alpha |
| N7 | Room photos ×3 (postcards) | Ch 5 | Existing room photography | 4:3 crop, AVIF/WebP via `<Picture>` |

## 3. Technical spec for every cut-out
- **Master:** a layered TIFF or PSD stored outside the repo. Delivery: AVIF with an 8-bit alpha, plus a WebP fallback through `astro:assets`.
- **Sizes:** generated at 1× / 2× by `<Picture widths>`. Max 2× width equals the largest rendered width × 2.
- **Weight budget:**
  - mid-layer cut-out ≤ 120 KB;
  - ground ≤ 200 KB;
  - total above the fold (excluding the film poster) ≤ 250 KB.
- **Edges:** a clean 1px feather; no halo on the `night` ground (check on `#0d0b09`).
- **Shadow:** baked into the alpha as a soft contact shadow at about 30% ink. No CSS `drop-shadow`, because `filter` is banned on moving layers.
- **Alt text:**
  - decorative cut-outs get `alt=""` plus `aria-hidden`;
  - dishes and rooms get descriptive alt text from data (`src/data`).
- **Colour:** grade to the brand palette; tiger orange and gold must match the tokens within ΔE < 3.

## 4. Production order
1. Approve the stills on the design canvas: one still per chapter.
2. Audit the existing PNGs against the resolution and edge specs; fix the shortfalls.
3. N1 stamps and N5 textures, which are cheap and unblock Ch 2 and all grounds.
4. N3 dish shoot and N4 steam (needs a client booking).
5. N2 greaseproof scans.
6. Encode and test in the perf budget per chapter.

## 5. Open items
- Licence and source files for the B3 artwork. Are layered masters available, or only flattened PNGs?
- Has the dish shoot been approved and booked?
- American Typewriter Semi Bold licence: an existing launch blocker (`docs/HANDOVER.md:35`).
