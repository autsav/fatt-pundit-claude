# Home page: clean slide-over between sections

Date: 2026-12-02 · Status: approved 2026-12-02 · Approach chosen: A (clean slide-over)

## Intent

Every join between home-page sections is a soft colour fade (112–220px gradients, masks, a sand mist).
Stacked, they read as a muddy smear: "dirty, not professional, not clean". The owner rejected the
story-map fade and the hero→doors band for this reason. Replace every fade with one clean, consistent
move: **each section has a crisp edge, and the next one slides up over the last like a stacked card;
the one underneath holds still and dims a little.**

## Goals

- No colour fades or masks at any section join on the home page.
- One transition used at every join, so the page feels designed as a whole.
- Crisp edge: a 1px gold rule on top of each incoming section, plus a tight shadow cast down onto the
  section it covers (a shadow on an object, not a gradient band).
- The outgoing section holds still and dims; it does not shrink (no scale, so no gutter or backdrop
  to manage, and no origin problems on 300svh+ sections).
- Works with the sections that already pin and scrub (Doors walk-in, Voyage map).

## Non-goals

- No change to what happens inside a section (Doors clip, Voyage stops, menu book, bar, contact sheet).
  Their scroll-measuring code may change (see below) as long as behaviour stays identical.
- No new section order, copy or art.
- Other pages (branch, our-story, menus) are out of scope; the pattern can travel later.

## Anti-goals (fail even if it "works")

- Any visible blur, haze or gradient band at a join.
- Jank or dropped frames while a section is covered (the Doors canvas and Voyage map are heavy).
- Scroll-jacking: scroll speed and length stay exactly as now; no added scroll distance.
- Anchor links (#menu, #bar, chapter rail) landing in the wrong place, or clicks hitting a covered section.

## The joins (all get the same move)

| # | Outgoing → incoming | Fade(s) removed |
|---|---|---|
| 1 | Hero (rain window) → Doors | `.hero-mist`, `#top.hero::after` (global.css), `.hero-glass` mask (HomeHero.astro) |
| 2 | Doors → Voyage | none left (removed 2026-12-02); hard cut today |
| 3 | Voyage + `.story-more` → Plates | none (`.story-more` has no fade any more) |
| 4 | Plates → Menu book | `.plates::after` (ThePlates.astro) |
| 5 | Menu book → Bar | `#menu::after` (index.astro), `.bar-dark::before` (global.css ~614) |
| 6 | Bar → Room | `#room::before`, `#room::after` mask (index.astro; keep the halftone dots, drop the 15% fade-in mask) |
| 7 | Room → Tables | none |
| 8 | Tables → Footer | `#tables::after` melt + its extra `--melt` bottom padding (index.astro). Footer is shared and outside `main`: this join gets the crisp edge only, no hold (my call). |

Not seams, keep: `.plate-photo::after` (caption scrim on a card), menu tab-strip edge mask, `.walk-fade`.

## How it works (decided)

CSS for the motion, plus a small fix to how three scripts measure position.

- **Covering:** home sections stack in document order. Each gets `position: relative`, an increasing
  `z-index` (below the chapter rail at 30 and header at 40) and an opaque background, so the incoming
  one paints over the outgoing one.
- **Holding still:** the outgoing section runs a scroll-driven animation over its own *exit* range and
  translates down by exactly the distance scrolled, so it appears pinned while the next slides over.
  No sticky wrapper, no added scroll length, layout untouched.
  - Use `animation-timeline: view(block 0px)`: the default inset is html's `scroll-padding-top`
    (header + 16px, global.css ~64), which would make the range ~88px short and the section drift.
  - The translate must equal the real viewport height (phones: URL bar). Builder picks dvh vs a JS
    custom property and proves it on a 375×812 phone emulation; drift ≤ 1px is the bar.
- **Dim:** over the same range a flat ink overlay on the outgoing section goes 0 → ~0.4 opacity.
  No scale.
- **Edge:** incoming section gets a 1px gold top line and `box-shadow: 0 -18px 36px rgb(0 0 0 / 0.35)`.
- **Measuring fix (required):** code that reads `getBoundingClientRect()` for section progress would see
  the translate and rewind/jump. Switch these to layout offsets (offsetTop-based, unaffected by
  transforms): `Voyage.tsx` progress (~144) and `jump()` (~414), `Doors.astro` `secTop` (~325, ~467),
  and the Lenis anchor jump in `smooth-scroll.ts` (~169). Behaviour must be identical with the
  slide-over off.
- **Fallbacks:** no `animation-timeline` support, `prefers-reduced-motion: reduce`, or
  `html[data-motion='paused']`: no animation, just the crisp edge and plain scroll (clean hard cut).
- One shared rule set in `src/styles/global.css` (e.g. `.slide-section`) applied to each home
  section; per-join fade removals live in the files listed above.

## Constraints

- Header stays above everything; chapter rail and phone dock stay usable.
- `main { overflow-x: clip }` stays (clip, not hidden, so sticky inside Doors/Voyage keeps working).
- A transform on the outgoing section must start only in its exit range, after its inner sticky stage
  has finished; it must not affect pinning before that.
- Doors and Voyage are large compositing layers; `will-change` only while in the exit range, if needed.
- `npm run verify` passes; perf budget (audit/) not worse than today.

## Left to the builder

- Exact dim/shadow values, tuned in the browser preview at 1280×800, 1440×900 and 375×812.
- Whether the gold edge is a border or a pseudo-element (whatever survives transforms cleanly).
- How to target each section (shared class vs. selector list) and the z-index scale.
- Which element is "the section" when a component renders wrappers (e.g. Voyage + `.story-more`
  move as one unit).

## Done when

- Scrolling top to bottom shows 8 clean slide-overs, no fade bands anywhere.
- Reduced motion shows crisp hard cuts.
- Anchors and chapter rail land correctly; nothing covered is clickable.
- Verify passes; screenshots of each join (desktop + phone) attached to the PR.
