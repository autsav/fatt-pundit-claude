# The Living Canvas: Phase 02 implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task by task. Steps use checkbox (`- [ ]`) syntax for tracking. Per `CLAUDE.md`:
> - the implementer is our `builder` agent (or `editor` for data-only tasks);
> - the per-task check is `runner`;
> - `reviewer` runs once on the diff before each commit to `src/`.

**Goal:** Layer Fatt Pundit's brand cut-outs over the six existing homepage scenes, as a still collage that drifts on three depths, without changing the scene order, copy or booking flow.

**Architecture:** Reuse the parallax system that already exists:
- `[data-depth]` attributes, read by `src/components/home3d/parallax-runtime.ts`;
- the pure maths in `src/lib/home3d/parallax.ts` (`layerOffset`);
- the scene wrapper `ParallaxScene.astro`.

We add two opt-in attributes:
- **`data-cap`:** a pixel ceiling on travel.
- **`data-counter`:** drift against the scroll; off on phones.

Then each scene gains one or two decorative cut-out layers in its `art` slot. There is no new runtime and no new dependency.

**Tech stack:** Astro 7.4, TypeScript, GSAP ScrollTrigger (already loaded when idle), `astro:assets` `<Image>`, Vitest, Playwright.

**Spec:**
- `tasks/2026-12-07-living-canvas/living-canvas-creative-direction.md`
- `tasks/2026-12-07-living-canvas/motion-system-spec.md`
- `tasks/2026-12-07-living-canvas/visual-asset-production.md`

## Corrections to the spec, found while reading the code

Read these before any task.

1. **Driver.**
   - **Spec said:** CSS `animation-timeline: view()` first.
   - **Code reality:** the GSAP runtime already drives every `[data-depth]` layer, already handles reduced motion and Pause motion, and already restores the static layout.
   - **Plan:** reuse it. Do not add a second (CSS) driver.
2. **Ch 2, Stamps.**
   - **Spec said:** three city stamps on a tilted sheet.
   - **Code reality:** the scene is "One name, two worlds", the Fatt and Pundit logo stamps. `Stamps.astro:6` records the brand rule that logo artwork is **never rotated, cropped or laid on imagery**.
   - **Plan:** the client dropped the passport idea (canvas comment, 7 Dec 2026) and picked **direction C, "The wrap"**:
     - a greaseproof ground;
     - the two stamps on square, unrotated labels;
     - the luggage tags tilted, one of them counter-drifting.
   - No city stamps; asset N1 is dropped.
3. **Ch 4, Cuisine.**
   - **Spec said:** pinned dish prints with tickets.
   - **Code reality:** the scene shipped in PR 40 as Food, Drinks and Desserts words with a flicker film.
   - **Plan:** keep it exactly as it is. The client confirmed on 7 Dec 2026 that this section is not to change. Task 5 is a no-op.
4. **Ch 5, Rooms.**
   - **Spec said:** add Hoppers-style hours and Book per room.
   - **Code reality:** already shipped (`Rooms.astro:44,52`).
   - **Plan:** the client picked direction **M, "Three strips"** (7 Dec 2026); see Task 6a. Hours and Book stay always visible.
5. **Travel caps.** The existing pinned scenes travel further than 40px on purpose; Stamps uses "meet". So `data-cap` is **opt-in** for the new cut-outs only, and existing layers are untouched.

## Global constraints
- Colours: brand tokens only (`global.css:19-40`). No new hues.
- Fonts: American Typewriter and Lora Medium Italic only.
- Moving layers animate `transform` and `opacity` only.
- New cut-outs: `alt=""` plus `aria-hidden="true"`. They never cover text, the Book button, hours or links.
- Caps for new layers: **40px** desktop, **30px** under 600px (the runtime's existing `narrow` query is `max-width: 599px`).
- At most **one** `data-counter` layer per scene, and at most **8** `[data-depth]` elements per scene.
- Reduced motion or Pause motion: every new layer sits at its layout position, which the runtime's existing `clear()` ensures.
- Logo artwork (stamps, namemark, tigers in the logo) is never rotated, cropped or laid on photos or video.
- Gates:
  - `npm run verify` passes;
  - `node scripts/perf-budget.mjs`: LCP < 2.5s, CLS < 0.05.

## Review focus
1. **Reduced motion or Pause motion** toggled live mid-scroll: every new layer returns to its rest position with no inline `transform` left. Covered by the Task 7 e2e test.
2. **Phone width (375px):** the corner tigers and sheets must not cause horizontal overflow. Covered by the Task 7 e2e test, `scrollWidth === clientWidth`.
3. **Counter on phones:** `data-counter` layers must not move under 600px. Covered by the Task 1 runtime test, via the `depthFor` helper.
4. **A cut-out over the hero h1 or Book button:** a tap must still reach the button. The new layers get `pointer-events: none`; asserted in Task 2's CSS test.
5. **Non-finite cap** (`data-cap=""` or `"abc"`): the layer falls back to the default cap and never jumps to NaN. Covered by a Task 1 unit test.

---

### Task 1: Cap and counter-drift in the parallax maths and runtime

**Files:**
- Modify: `src/lib/home3d/parallax.ts`
- Modify: `src/components/home3d/parallax-runtime.ts:20-45` (`Layer` type and `collect`) and `:68-75` (`apply`)
- Modify: `src/components/home3d/ParallaxScene.astro:1-14` (doc comment: two new attributes)
- Test: `tests/unit/home3d-parallax.test.ts`

**Interfaces:**
- Produces:
  - `LayerOpts.cap?: number`: clamps the x and y shift to `[-cap, cap]` (px). Leave it undefined for no cap.
  - `export function capFor(attr: string | undefined, narrow: boolean): number | undefined`:
    - `undefined` attribute → `undefined`;
    - `""` or non-finite → default (40, or 30 when `narrow`);
    - a number → `min(number, narrow ? 30 : number)`.
  - `export function depthFor(depth: number, counter: boolean, narrow: boolean): number`: returns `0` when `counter && narrow`, `-Math.abs(depth)` when `counter`, otherwise `depth`.
  - **HTML attributes** used by Tasks 2–6:
    - `data-cap` (px; the empty string means the default);
    - `data-counter` (boolean presence).

- [ ] **Step 1: Write the failing tests** in `tests/unit/home3d-parallax.test.ts`:
  - `layerOffset(1, 1, 500, { cap: 40 }).y === 40` and `layerOffset(0, 1, 500, { rest: 1, cap: 40 }).y === -40`.
  - `layerOffset(1, 1, 20, { cap: 40 }).y === 20` (under the cap: unchanged).
  - `capFor(undefined, false) === undefined`; `capFor('', false) === 40`; `capFor('', true) === 30`; `capFor('abc', true) === 30`; `capFor('80', false) === 80`; `capFor('80', true) === 30`.
  - `depthFor(0.5, true, false) === -0.5`; `depthFor(0.5, true, true) === 0`; `depthFor(0.5, false, true) === 0.5`.
- [ ] **Step 2:** `npx vitest run tests/unit/home3d-parallax.test.ts`. Expected: FAIL (`capFor` is not exported).
- [ ] **Step 3: Implement** `cap` in `layerOffset` (clamp `shift` after computing it), plus `capFor` and `depthFor` in `parallax.ts`.
  - In the runtime's `collect`, read `d.cap` and `'counter' in d` into `Layer`.
  - In `apply`, pass `{ ...l, cap: capFor(l.capAttr, narrow.matches) }` and use `depthFor(l.depth, l.counter, narrow.matches)` in place of `l.depth`.
- [ ] **Step 4:** `npx vitest run tests/unit/home3d-parallax.test.ts`. Expected: PASS, including the existing tests, which are unchanged.
- [ ] **Step 5:** `npm run verify` (via `runner`). Expected: PASS. Then commit: `feat(home): opt-in travel cap and counter-drift for parallax layers`.

### Task 2: Ch 1 Arrival, corner tiger cut-outs

**Files:**
- Modify: `src/components/home3d/scenes/Hero.astro` (art slot plus scoped CSS)
- Test: `tests/unit/home3d-page.test.ts`

**Interfaces:** consumes Task 1's `data-cap`.
**Blocked by Q8** (below): confirm that `tiger-head-left/right.png` are illustrations, not logo artwork, since they sit over the film.

- [ ] **Step 1: Write the failing test** `it('hero has two decorative corner tigers that drift out, capped')`.
  - The `hero` scene holds exactly 2 `<img class="hero-corner …">`.
  - Each has `alt=""`, `aria-hidden="true"`, `data-depth="0.5"`, `data-axis="x"` and `data-cap=""`.
  - Also assert that the built CSS contains `.hero-corner` with `pointer-events:none`.
- [ ] **Step 2:** `npm run build && npx vitest run tests/unit/home3d-page.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** two `<Image>` elements (`tiger-head-left.png` and `tiger-head-right.png`), with:
  - `widths={[240, 480]}`, `sizes="(min-width: 640px) 22vw, 28vw"`, `loading="lazy"`;
  - absolute position at the bottom corners, half off-canvas, above the scrim and below the text (`z-index` under `.hero-title`);
  - `data-travel="-6"` for the left tiger and `"6"` for the right, so they drift outward;
  - `overflow: clip` on the stage, so there is no horizontal scroll.
- [ ] **Step 4:** Re-run Step 2's command. Expected: PASS.
- [ ] **Step 5:** Check in the browser preview at 375, 768 and 1440: tigers in the corners, no overlap with the h1 or buttons. Then `npm run verify` and commit: `feat(home): corner tiger cut-outs on the hero`.

### Task 3: Ch 2 Stamps, "The wrap" (direction C, client-picked 7 Dec 2026)

Reference: design canvas artboard `NameWrap.dc.html` ("C · The wrap").
- Greaseproof-gold paper covers the whole scene.
- The two logo stamps sit on square, unrotated paper labels: `paper-light` with `--lift-2`, the name in Bold caps and the meaning underneath.
- The luggage tags (not logos) keep their tilt, and one of them counter-drifts.
- The title and the "Read the tale" link sit on paper plates, so the text never sits directly on the pattern.

**Files:**
- Modify: `src/components/home3d/scenes/Stamps.astro`
- Test: `tests/unit/home3d-page.test.ts`

- [ ] **Step 1: Write the failing test** `it('stamps use the greaseproof wrap: tiled ground, square labels, one counter tag')`.
  - `scenes.stamps` holds one `.stamps-wrap` art layer with `aria-hidden="true"`, `data-depth="0.2"` and `data-cap=""`.
  - Its inline style sets `--tile:url(` (the greaseproof-gold tile).
  - Exactly one element carries `data-counter`, and it is inside `.sticker--r`.
  - The built CSS has no `rotate`/`transform` on `.plate-mount` (the logo stamps are never rotated).
  - `.plate-words`, `.stamps-title` and `.stamps-more a` have a `paper` or `paper-light` background, never transparent over the tile.
- [ ] **Step 2:** Build and run the test. Expected: FAIL.
- [ ] **Step 3: Implement.**
  - **Art slot:** `<div class="stamps-wrap" aria-hidden="true" data-depth="0.2" data-cap="" style={`--tile:url(${tile.src})`}>`. The tile comes from `getImage({ src: greaseproof-gold.png, width: 300, format: 'webp' })`, the same pattern as `Book.astro:10-18`. Size it at `inset: -40px` so the drift never shows an edge.
  - **Labels:** each `.plate` becomes the square label: a `paper-light` surface with `--lift-2`, the stamp, then the name and meaning in `.plate-words`.
  - **Counter:** add `data-counter` to `.sticker--r`.
  - **Keep as they are:**
    - the existing `meet` travel on `.plate-mount` (the stamps slide together);
    - the luggage-tag copy.
- [ ] **Step 4:** Re-run. Expected: PASS.
- [ ] **Step 5:** Run `npm run test:contrast` (text on paper-light: ink 13.43:1). Check the preview at 375 and 1440: the labels stack on phones and the tags step aside (existing rule, `Stamps.astro:92`). Then `npm run verify` and commit: `feat(home): greaseproof wrap for the name scene`.

### Task 4: Ch 3 Route, "Four dates" (direction E, client-picked 7 Dec 2026)

Reference: design canvas artboard `RouteDates.dc.html` ("E · Four dates"). It is minimal and premium.
- A `surface-deep` ground (#1a1714).
- **Left column:** a "The route" label in gold, the h2 "Guangdong to Calcutta", one Lora italic line, then "Read our story →".
- **Right column:** a thin gold vertical rule holding the four real dated stops. The last dot (1924) is tiger orange.
- No map, no ship, no paintings.

**The italic line** is the existing story caption `p.atSea.caption` ("Weeks at sea, sailing for India.", `src/data/story.ts:131`), which is real copy already on the site. The draft line on the canvas is **not** used.

**This removes shipped work:**
- the raised-relief map and the sailing ship (PR 48);
- the Daniell paintings gallery (PR 49).

The four stops, their `story.ts` truth backing and the `/our-story/` link stay. The route stops being pinned. `world-route.json` stays, because `/our-story/` may use it (check with `grep`); delete only what nothing else imports.

**Files:**
- Modify: `src/components/home3d/scenes/Route.astro` (rewrite the markup and scoped CSS; keep the `ParallaxScene id="route"` wrapper without `pin`)
- Modify: `tests/unit/home3d-page.test.ts`:
  - `:60-62`: route is no longer pinned;
  - `:72-76`: the ship test is removed;
  - `:241-257`: the history test is updated.
- Delete, only if unused elsewhere: the assets imported by Route alone, such as the Daniell paintings and `world-land-top`.

- [ ] **Step 1: Update the tests first.**
  - `it('route is the four-dates layout: deep ground, title, caption, gold timeline')`:
    - `scenes.route` contains `surface-deep`.
    - The h2 text is `Guangdong to Calcutta`.
    - The text contains `Weeks at sea, sailing for India.`
    - Exactly 4 `<li>` inside an `<ol class="route-stops">`, with the years `1770s`, `1800s`, `Early 1900s`, `1924`, in that order.
    - Exactly one `.stop-dot--now`, in the last item.
    - `href="/our-story/"` is present.
    - There is no `data-ship`, no `data-route` and no `history-art`.
  - **Pins:** only `stamps` keeps a `scene-track`.
  - **Reveals:** the stops keep `fp-reveal` with `--i` steps (24px rise, 60ms stagger, ≤ 6). The h2 has no reveal.
- [ ] **Step 2:** `npm run build && npx vitest run tests/unit/home3d-page.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.**
  - A two-column grid at ≥ 1024px, stacked below that (title first, then the timeline).
  - The rule is `1px solid var(--color-gold)`. The dots are 13px, gold; the last one is `--color-tiger`.
  - Years use `--step-h3` Bold with 0.06em tracking. The "what" lines use `--step-body`, muted.
  - No `data-depth` layers: this chapter is still by design. The motion is the one-shot row reveals only.
- [ ] **Step 4:** Re-run. Expected: PASS.
- [ ] **Step 5:**
  - `npm run test:contrast`: gold on deep is 7.39:1, muted on deep 9.49:1.
  - Preview at 375, 768 and 1440.
  - `node scripts/perf-budget.mjs`: the page gets lighter (no map or paintings).
  - `npm run verify`, then commit: `feat(home): the route as four dates on a deep ground`.

### Task 5: Ch 4 Cuisine: no change (client decision, 7 Dec 2026)

The client wants this section to stay **exactly as it is live now**: the Food, Drinks and Desserts words with the flicker film (PR 40). There is no greaseproof ground, no counter sheet, and no edit to `Cuisine.astro`. G, H and I on the canvas stay as unused ideas.

### Task 6a: Ch 5 Rooms, "Three strips" (direction M, client-picked 7 Dec 2026)

Reference: design canvas "Find us — three more Rooms directions", artboard `Main.dc.html` ("M · Three strips").
- A `night` ground.
- Three full-height vertical photo strips, separated by 1px gold rules:
  - Soho: the Berwick Street front;
  - Covent Garden: the turban-tiger wall;
  - Dubai: a dark `ink` strip with the token tiger and "Opening soon".
- Room names are set vertically (`writing-mode: vertical-rl` turned 180°).
- Pointing at or focusing a strip widens it (flex-grow 1 → 2.2, `--dur-panel` 260ms, `--curve-panel`), and the other two photos dim to 0.55 opacity.

**Brand rule that shapes this design.** The Book button, the address and the hours are **never** hidden or animated in (`DESIGN.md` §4).
- Every strip **always** shows a solid `ink-deep` plate at its foot with:
  - the name;
  - the address;
  - the `[data-open-now]` status;
  - the Book button (or the Dubai list link).
- Widening only gives the **photo** more room; the plate's content is the same whether a strip is wide or narrow. On a narrow strip the plate's text wraps.
- The Book button sits inside the plate as its own `<a>`. The strip itself is an `<article>`, not a link, so there are no nested links. The room name links to `/{id}/`.

**Files:**
- Modify: `src/components/home3d/scenes/Rooms.astro` (rewrite the markup and scoped CSS).
  - Keep the existing data flow:
    - `photos` map;
    - `listCta(dubai)`;
    - `[data-open-now]` badges, painted by `index.astro`;
    - `b.booking` links with `data-book={b.id}`.
  - Keep the title "Find us".
  - Remove the full-width `rooms-photo` parallax layer (`Rooms.astro:30-31`).
- Test: `tests/unit/home3d-page.test.ts`

- [ ] **Step 1: Write the failing tests.**
  - `it('rooms are three strips, each with its name, address, status and booking always in the markup')`:
    - `scenes.rooms` has exactly 3 `<article class="room-strip …">` elements, in the order soho, covent-garden, dubai.
    - Each holds a `.room-plate` that contains the room name, its street from `branches.json`, and one `[data-open-now]` (the London rooms) or the `listCta(dubai)` label (Dubai).
    - The London rooms each have exactly one `a[data-book="<id>"]` with the text `Book <shortName>`.
    - No `<a>` contains another `<a>`.
  - **CSS:**
    - The built CSS has `.room-strip:hover` and `.room-strip:focus-within` rules that change `flex-grow`.
    - `.room-plate` has no `opacity` or `transform` rule, so the plate is never animated.
    - The flex-grow transition sits inside `@media (prefers-reduced-motion: no-preference)`.
  - **Phones:** below 640px the strips stack as bands; assert the `flex-direction: column` rule.
- [ ] **Step 2:** `npm run build && npx vitest run tests/unit/home3d-page.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.**
  - **Layout:**
    - `display:flex` on the strip row, with `min-height: 100svh` at ≥ 1024px.
    - Strips use `flex: 1 1 0` (Soho starts at 2.2 so the first view is not empty).
    - Images are `<Image widths={[600, 1200]} sizes="(min-width: 1024px) 50vw, 100vw" loading="lazy">` with `object-fit: cover`.
    - Names are `--step-display` Bold caps.
  - **Phones (< 640px):** a column of 3 bands, each 60svh tall. The name sits horizontally in the plate. There is no widening.
  - **Dubai strip:** `token-tiger.png` at `widths={[140, 280]}`, `alt=""` with `aria-hidden="true"`, and a gold "Opening soon" label.
- [ ] **Step 4:** Re-run. Expected: PASS.
- [ ] **Step 5: Check and commit.**
  - Run `npm run test:contrast`: the plate text is cream on `ink-deep`, 15.63:1.
  - Check the browser preview at 375, 768 and 1440: keyboard Tab moves into each strip's links and widens that strip, and nothing overflows.
  - `node scripts/perf-budget.mjs`; `npm run verify`.
  - Commit: `feat(home): rooms as three full-height strips`.

### Task 6b: Ch 6 Book, approved-only FAQ

**Files:**
- Create: `src/data/faq.json`, a list of `{ "q": string, "a": string, "approved": boolean }`, shipped as `[]`
- Modify: `src/components/home3d/scenes/Book.astro`
- Test: `tests/unit/home3d-page.test.ts`

**Interfaces:** `faq.json` entries render as `<dl class="book-faq">`, **only** those with `approved: true`. With none approved, no `<dl>` renders.

- [ ] **Step 1: Write the failing tests.**
  - `it('book renders only approved FAQ entries')`: with `faq.json` `[]`, `scenes.book` has no `book-faq`.
  - `approvedFaq([{q:'a',a:'b',approved:false},{q:'c',a:'d',approved:true}])` returns 1 item.
- [ ] **Step 2:** Build and run. Expected: FAIL.
- [ ] **Step 3: Implement** `export function approvedFaq(items: Faq[]): Faq[]` in `src/lib/home3d/beats.ts`. The `<dl>` sits in Book under the group note.
- [ ] **Step 4:** Re-run. Expected: PASS.
- [ ] **Step 5:** `npm run verify`, then commit: `feat(home): approved-only FAQ on book`.

### Task 7: Motion and layout guards across the page

**Files:**
- Modify: `tests/e2e/motion.spec.ts`
- Modify: `tests/unit/home3d-page.test.ts`

- [ ] **Step 1: Write the tests.**
  - Unit: `it('no scene has more than 8 moving layers or more than one counter')`. Count `data-depth=` (≤ 8) and `data-counter` (≤ 1) per entry of `scenes`.
  - e2e: `test('reduced motion leaves every layer at rest')`. Use `emulateMedia({ reducedMotion: 'reduce' })`, scroll to the bottom, then check that every `[data-depth]` has an empty `style.transform`.
  - e2e: `test('no horizontal overflow at 375px')`. Check `document.documentElement.scrollWidth === clientWidth` at 375×812 on `/`.
  - e2e: `test('Pause motion mid-scroll returns layers to rest')`. Scroll halfway, click "Pause motion", and every `[data-depth]` `style.transform` is empty.
- [ ] **Step 2:** `npm run build && npx vitest run tests/unit/home3d-page.test.ts && npx playwright test tests/e2e/motion.spec.ts`. Expected: PASS if Tasks 1–6 are right; any failure goes back to the owning task.
- [ ] **Step 3:** `node scripts/perf-budget.mjs`. Expected: LCP < 2.5s and CLS < 0.05 on `/`.
- [ ] **Step 4:** Commit: `test(home): guards for the living canvas layers`. Then `reviewer` on the whole branch diff.

## Blocked or open (from the direction doc, plus one new)
- **Q1, guidelines PDF:** needed to confirm Q8 and the colour checks.
- **Q2, Q3, new assets:** new art and the dish shoot. This plan uses **only existing assets**. Higher-resolution mountains and ship are a follow-up swap with no code change beyond `widths`.
- **Q4, proof row:** left out of this plan until claims are approved.
- **Q5, hero scrim alpha:** belongs to the glass-nav PR, not here.
- **Q8 (new), hero tigers:** may the `tiger-head` illustrations sit over the hero film? `Stamps.astro:6` forbids laying logo artwork on imagery. Task 2 waits for this answer.

## Order and parallelism
- Task 1 comes first; Tasks 2–6 depend on its attributes.
- Tasks 2, 3, 4, 6a and 6b each touch a different scene file, so they can run in parallel. Each also adds tests to `home3d-page.test.ts`, so merge those test edits one at a time.
- Task 7 runs last.
