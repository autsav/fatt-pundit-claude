# Dubai page: blend plan (20 Dec 2026)

Goal: keep the live `/dubai/` page's hero and its strongest sections, add the best new pieces from the
design canvas ("Fatt Pundit Dubai — Top 8 components"), hide the unconfirmed address.
Branch: `redesign/premium-2026-12`. Preview only; no merge.

Decisions from Utsab (20 Dec): keep the existing hero; blend, don't replace; hide the address.

## Page order after the blend

| # | Section | Source | Change |
|---|---|---|---|
| 1 | Hero: dusk film grows on scroll, "New yet / familiar" | existing `DubaiHero` | none |
| 2 | Our story: Came / Met / Became | existing `DubaiStory` | add Living Lattice Shadow behind it (new #14) |
| 3 | Three screens, one window | NEW `DubaiLattice` | lattice morph (new #2): window lattice → jali → mashrabiya, scroll-driven |
| 4 | Two cities: Soho hands over to Dubai | existing `DubaiCities` | none |
| 5 | From our kitchens: tiffin stack | existing `DubaiKitchen` | none (replaces the design's new food section) |
| 6 | The meeting: technique and spice | existing `DubaiMeeting` | none |
| 7 | The room: lattice panes swing open | existing `DubaiRoom` | none |
| 8 | The route | NEW `DubaiRoute` | city names in their own script (new #8) as the heading line, then the map that unfolds and draws on to Dubai (new #39). Replaces `DubaiFind` |
| 9 | On the horizon | NEW `DubaiHorizon` | Mirage "Dubai." (new #3) + "Follow @fattpundit for the date" + "Book in London", both as Liquid Gold buttons (new #33). Replaces `NextStep` |

## Left out, and why

- New lattice-door hero (#1): the existing hero stays.
- New food section: the tiffin stack already does this, with real dishes.
- Lattice image accordion (#26): Two cities already shows London; a second London gallery repeats it.
- `DubaiFind`: it is the address, metro and hours. Address is unconfirmed (CLIENT-INPUTS #61), hours and phone are
  empty. File stays in the repo for opening day.

## Rules carried over

- Brand tokens and `fp-` classes only; no new fonts (city names use device fonts) and no new libraries.
- Motion is CSS scroll-driven where the browser supports it; still layout otherwise, and under reduced
  motion, Pause motion and Save-Data. Scrolling is never captured.
- No address, date, booking or menu for Dubai. Follow link uses `listCta()` from `src/lib/waitlist.ts`.
- Copy: reuse lines already in the site; new lines listed in `docs/CLIENT-INPUTS.md` for owner approval.

## Steps

1. `DubaiLattice.astro`: one SVG pattern, three equal-structure line sets, morph tied to `animation-timeline: view()`.
2. `DubaiRoute.astro`: names line + four-fold map (labels drawn once), route draw, Dubai pulse.
3. `DubaiHorizon.astro`: mirage title (SVG turbulence, settles once), gold buttons.
4. Lattice shadow layer on `DubaiStory`.
5. `src/pages/dubai/index.astro`: new order, chapter rail, drop `DubaiFind` and `NextStep`.
6. Update the Dubai page test; `npm run verify`; browser check at 1440 and 375; reviewer on the diff.

## Open

- Nine sections is long. First candidate to cut if it drags: The meeting, or Two cities.
- Arabic city name on the page: still awaiting approval (board question).
