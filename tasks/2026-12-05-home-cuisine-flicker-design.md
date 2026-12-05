# Home Cuisine scene: "The menu, in three words" (design)

Scene 4 only: `src/components/home3d/scenes/Cuisine.astro`. Base: proposal 1 (paper ground, engraved frame, CSS-only film).
Grafted: P2's underline state cue, sr-only link suffix pattern and `(hover:none)` touch rule; P3's frame-rate unit test and
`findIndex`-derived Desserts anchor. Rejected: tiger ground (new tokens + contrast pairs for one block; ink on tiger is
large-text-only), crops of one photo as fake frames (P3), `<template>` lazy frames (P2, extra JS for ~300KB below the fold).

## Intent
A guest scrolling the homepage sees three words: FOOD, DRINKS, DESSERTS. Each is a door into that part of the menu.
Pointing at a word plays a short hard-cut film of the real dishes in a small engraved menu card beside it. Nothing else:
no dish names, prices, diet marks, bar list, addresses or per-room menu links (Rooms cards and footer already hold those).

## The words and where they link
Order is meal order. Room = `rooms[0]` (Soho today; both open rooms list `a-la-carte` first and share the menus).
Build hrefs from the room id, never hard-code `soho`. HTML menus only, never PDFs.

| Word | href | Accessible name (visible word + sr-only suffix) |
|---|---|---|
| FOOD | `/${room}/menu/#a-la-carte` | "Food, à la carte menu at Soho" |
| DRINKS | `/${room}/menu/#drinks` | "Drinks, drinks menu at Soho" |
| DESSERTS | `/${room}/menu/#a-la-carte-s${i}` | "Desserts, à la carte menu at Soho" |

`i` = `findIndex` of the section titled `Desserts` in the `a-la-carte` menu (menus collection), today 6, so `#a-la-carte-s6`
(menu.astro builds section ids as `${menuId}-s${n}`, 0-based). Throw at build if not found. Suffix uses `room.shortName`.

## Photos per word (all verified present under `src/assets/images/`; first = poster/still)
- FOOD (9): `dishes/momo-kid-goat.jpg`, `dishes/bombay-chilly-prawns.jpg`, `dishes/crackling-spinach.jpg`,
  `dishes/hakka-chilly-paneer-lettuce-cups.jpg`, `dishes/lollypop-chicken.jpg`, `dishes/vegetable-hakka-noodles.jpg`,
  `dishes/crunchy-pepper-crab.jpg`, `dishes/szechuan-honey-duck.jpg`, `dishes/popcorn-cauliflower.jpg`
- DRINKS (4): `journey/05-bar-guava-chilli-sour.jpg`, `journey/05-bar-cocktail.jpg`, `story/food/alchemist-cocktails.png`,
  `story/food/saffron-masala-tea.png` (PNG cutouts sit on the frame's paper-light mat, reading as plated)
- DESSERTS (3): `dishes/sizzling-brownie.jpg`, `dishes/lady-kenny.jpg`, `story/food/sizzling-brownie.png`
- Excluded: `unsorted/unlabelled-dessert.jpg` (unconfirmed by client), room/gallery shots (not food).
Data: `const reels = { food: [...], drinks: [...], desserts: [...] }` of imports in Cuisine.astro. More client photos = append.

## Markup
```
<ParallaxScene id="cuisine">  (keeps aria-labelledby="cuisine-title")
  <div class="wrap cuisine">
    <h2 id="cuisine-title" class="home-label">What to order</h2>   + gold rule under it (existing .home-label pattern)
    <ol class="menu-words">
      <li><a class="word" data-word="food" href=…>
            <span class="word-text">Food<span class="reel" aria-hidden="true">…N <Image alt=""> …</span></span>
            <span class="sr-only">, à la carte menu at Soho</span></a></li>  … ×3
```
Word text is title-case in HTML, uppercased by CSS (screen readers say "Food", not "F-O-O-D"). The reel lives inside the
link's `.word-text` so `.word:is(:hover,:focus-visible) .reel` needs no `:has()`; `.reel` has `pointer-events:none` so its
invisible box never triggers hover. Reel = engraved frame card: `aspect-ratio: 1845/2575`, `padding: 9%`,
`background: var(--color-paper-light)`, frame drawn by `::after` from `--frame` (keep `getImage(frameArt, 720, webp)`).
Images inside: `position:absolute; inset:9%; object-fit:cover`, DOM order = film order.

## Desktop layout (>= 1100px)
- Ground: existing `.home-block--cuisine` paper tokens. No new tokens. Padding-block `var(--space-9)`.
- `.menu-words`: no markers, centred, `text-align:center`. Between items a centred gold hairline (`::before`,
  `width: 12ch`, `var(--border-rule)` in `--color-gold`, decorative).
- `.word`: display face (`.home-display` family, 700, uppercase, `letter-spacing: var(--tracking-title)`), ink,
  `font-size: clamp(3.5rem, 1rem + 9vw, 10rem)`, `line-height: .95`, `display:block`, `padding-block: var(--space-3)`.
- `.word-text`: `position:relative; display:inline-block`. Reel `position:absolute; top:50%; translateY(-50%)`,
  `width: clamp(180px, 16vw, 280px)`. FOOD and DESSERTS: `left: calc(100% + var(--space-6))`, tilt +3deg / +2deg.
  DRINKS: `right: calc(100% + var(--space-6))`, tilt -3deg. Anchored to the word's own edge, so never over letters.
- Rest: all reels `opacity:0`. Clean words only.
- Active (hover/focus): reel `opacity:1` (180ms, `--curve-out`), film plays, word turns `--fp-accent` and gets an
  underline (`thickness .06em; offset .12em`) so state is not colour alone. Siblings: `.menu-words:has(.word:is(:hover,
  :focus-visible)) .word:not(:hover,:focus-visible) { opacity:.45 }` (graceful no-op without `:has`).
- Check 1100-1280px: DESSERTS reel must not leave the viewport; tune vw/clamp, don't add per-word offsets.

## Phone and tablet layout (< 1100px)
- Words centred, `font-size: clamp(2.5rem, 12vw, 5rem)`, `white-space:nowrap`; verify DESSERTS fits at 320px (drop to 11vw
  if not). Each link a full-width block, min-height 64px.
- `.word-text` goes `position:static`; `.menu-words` is `position:relative` with `padding-bottom` = stage height +
  `var(--space-6)`. All three reels share one stage: `position:absolute; bottom:0; inset-inline:0; margin-inline:auto;
  width: min(62vw, 260px)`, tilt -2deg, no transform-centring.
- Rest: FOOD reel visible on its poster (momo-kid-goat), the others `opacity:0`. Stage space always reserved: no CLS.
- No sticker (removed everywhere).

## Interaction
- Hover (mouse, `@media (hover:hover)`): reel fades in, film loops while hovered; leave = film stops, reel hides.
- Keyboard: `:focus-visible` matches hover exactly. Ring `var(--fp-ring)`, 2px, offset 6px. Tab order FOOD → DRINKS →
  DESSERTS. Enter follows the link.
- Touch (`hover:none`): a tap follows the link at once. No preventDefault, no preview tap. Hover styles stay inside
  `@media (hover:hover)` so iOS shows no sticky state. Plays once on scroll-in (see timing).
- No JS: words are plain `<a href>`. Desktop hover/focus film still plays (pure CSS). Phones show the FOOD still.

## Motion timing and the still
- Frame step `--step: 450ms` (2.2 changes/s, under WCAG 2.3.1's 3/s). Hard cuts (`step-end`), no crossfade.
- Desktop loop: poster (img 1) always `opacity:1`; imgs 2..N `opacity:0` and, when active, run
  `animation: film-N calc(N * var(--step)) step-end infinite; animation-delay: calc(var(--i) * var(--step))` with `--i`
  set inline. Keyframes must be literal (no `var()` in keyframe selectors): hand-write `film-9` (`0%{opacity:1}
  11.111%{opacity:0}`), `film-4` (25%), `film-3` (33.333%). Later DOM images paint over the poster in their slot.
- Phone tour: inline module script (~15 lines) in Cuisine.astro. Bail if `matchMedia('(hover:hover)')`,
  `(prefers-reduced-motion: reduce)` or `html[data-motion="paused"]`, or no IntersectionObserver. Observe `.menu-words`
  at threshold 0.6, once (unobserve). On hit set `data-play` for 4.05s then remove it. Under `[data-play]`: each reel shows
  for 1.35s (delays 0 / 1.35s / 2.7s) and cuts its first 3 frames at 450ms; the matching word gets the accent + underline.
  9 cuts × 450ms = 4.05s, played once, under 5s (2.2.2 needs no pause control). Rests on the FOOD poster.
- Reduced motion and Pause motion: `@media (prefers-reduced-motion: reduce)` and `:global(html[data-motion='paused'])`
  set `.reel img { animation:none !important }`, `.reel { transition:none }`, and neutralise `[data-play]`. Hover/focus
  still shows that word's poster instantly (one change per user action, no flicker). Phones show the FOOD still.

## Accessibility
- Contrast: ink words and tiger-deep accent on paper already pass `scripts/check-contrast.ts`; no text on a photo
  (ParallaxScene house rule). Gold rules decorative. Dimmed siblings at .45 are still links and regain full opacity on
  their own hover/focus.
- Semantics: one h2, an `<ol>` of three links, reels `aria-hidden`, every img `alt=""`. No live region.
- Target size: 64px rows. Reflow holds at 320px / 200% zoom.

## Performance
- 16 `<Image>`: `widths={[240, 360]}`, `sizes="(min-width: 1100px) 16vw, 62vw"`, `quality={60}`, webp, `loading="lazy"`,
  `decoding="async"`, width/height from import. ~20KB each, ~320KB total, all below the fold (Lighthouse does not scroll).
- Fixed aspect-ratio boxes + absolute images: CLS 0. Opacity only, no `will-change`. JS ~0.3KB, no library, no GSAP.
- Net saving: sticker image and its parallax layer go; frame.png stays (one getImage, reused via `--frame`).
- Verify: `npm run verify`, then `PAGES=/ node scripts/perf-budget.mjs`.

## Removed from the current section
Dish stack (names, prices, diet `abbr`s, descriptions), "From the bar", "Something sweet", per-room menu links,
the 4-photo `.plates` grid, `.plate`/`.plates-sticker` CSS and data-depth parallax, the stamp sticker, imports of
`priceOf`/`tagName`/`Dish`. In `src/lib/home3d/beats.ts`: `CUISINE_DISH_IDS`, `DRINK_IDS`, `DESSERT_ID`, their loads and
the `cuisine` key (and `HomeBeats.cuisine`). `src/pages/index.astro`: `<Cuisine rooms={rooms} />`; drop `cuisine` from
the destructure. Props become `{ rooms: Branch[] }`.

## Test changes
- `tests/unit/home3d-page.test.ts`:
  - "prints each cuisine dish with its price…" → "links FOOD, DRINKS and DESSERTS to the room's HTML menu sections":
    exactly three `a.word` in that order with hrefs `/soho/menu/#a-la-carte`, `#drinks`, `#a-la-carte-s6`; no `.pdf`;
    each target id exists in the built `/soho/menu/` HTML.
  - "prints no empty price" → "repeats no menu or room detail": no `£`, no `stack-`, no `<abbr`, no address street.
  - will-change test: drop `plate|plates-sticker` from the regex; the rest still needs `[data-px]`.
  - New: each reel is `aria-hidden="true"` with ≥3 imgs, all `alt=""`, `loading="lazy"`, width and height.
  - New: built CSS `--step` ≥ 334ms, and an `animation:none` rule for `.reel img` under `html[data-motion=paused]`.
- `tests/unit/home3d-beats.test.ts`: remove the dish-id import and asserts (lines 5, 22-23, 27-29); keep the rest.

## Out of scope / risks (owner decides)
- Tiger-orange ground like SiSi: needs a new surface token set + contrast pairs; paper kept for brand and AA at all sizes.
- Room-neutral `/menu/` chooser; Covent Garden guests use the menu banner's "Covent Garden menus →" (drops the hash).
- Desserts landing: menu.astro's pre-paint style hides every block except `#a-la-carte-s6` (a section, not a block)
  until its second inline script runs; verify in the browser that the page lands on Desserts under the sticky bars.
  If it does not, the only allowed out-of-file fix is in menu.astro: resolve a section hash to `closest('[data-menu-block]')`.
- Few drinks (4) and desserts (3) photos versus SiSi's ~11: ask the client for 6-8 bar and 4-6 dessert shots
  (`docs/CLIENT-INPUTS.md`); add `unlabelled-dessert.jpg` once named and moved to `dishes/`.
- Never touch or commit `.claude/launch.json` or `audit/` images.
