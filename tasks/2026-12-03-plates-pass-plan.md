# The Pass (home plates scene) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. Per CLAUDE.md the implementer is our `builder` agent and the per-task check is `runner`.

**Goal:** Rewrite the home "Twelve plates" section as The Pass: a pinned stage where plates arrive one course per scroll step, a paper ticket ticks them off, and the scene hands off to the menus.

**Architecture:** Course data and the lead-plate rule live in a pure, unit-tested module `src/lib/plates-pass.ts`. `ThePlates.astro` renders all 12 plates once, grouped by course: that markup is the no-JS / narrow / reduced-motion layout and the single accessible source. On wide, tall screens CSS turns it into a sticky stage; a small inline IntersectionObserver script sets `data-course` on the section from invisible step markers, and all stage state is CSS keyed off that attribute.

**Tech Stack:** Astro 7, Tailwind 4 tokens (`tokens.css` `--fp-*`), `fp-` component classes, Vitest (unit), Playwright (e2e). No new dependency.

**Spec:** `tasks/2026-12-03-plates-pass-design.md` (approved 2026-12-03)

## Global Constraints

- Static Astro scene; at most a small inline `<script>`. No React island, no new dependency.
- Tokens only (`--fp-*` roles on `.surface-night`, ticket on `.surface-paper`); reuse `.fp-section-label`, `.fp-h2`, `.fp-btn--primary`, `.fp-num`. Contrast gate must pass.
- Keep `id="plates"` and its slot in `src/pages/index.astro`; do not touch the slide-over rules there.
- Pin only at `(min-width: 1024px) and (min-height: 700px)`. Below that: no pinning, no scroll hijack.
- Six stops, in order: MOMOS [momo-kid-goat] · SMALL PLATES [popcorn-cauliflower, hakka-chilly-paneer-lettuce-cups, lollypop-chicken, rabbit-wontons] · WOK [bombay-chilly-prawns, crunchy-pepper-crab, shredded-chilly-venison] · GRILL [ribeye-dry-red-chilly, lamb-chops-black-bean-dust] · CURRY [malabar-monkfish-curry] · SWEET [lady-kenny]. Plates numbered 01–12 in that order.
- Leads: momo-kid-goat, popcorn-cauliflower, crunchy-pepper-crab, ribeye-dry-red-chilly, malabar-monkfish-curry, lady-kenny.
- Step ≈ 55vh; total pinned scroll ≈ 3–4 screens; SWEET + "— SERVICE —" stamp hold still one step before the slide-over exit range.
- Every plate shows on screen: name, price, description, tags (visible abbreviations + sr-only names), Signature mark where set. Supporting plates: description in small italic under the photo.
- Plate number never overlaps a photo.
- Ticket links → course step markers `#plates-<course id>`; no-JS fallback still reaches `#plate-NN`.
- `prefers-reduced-motion: reduce` and `html[data-motion='paused']`: instant swaps, no slide/glow motion.
- Never request image widths beyond the source (existing `widths.filter((w) => w <= src.width)`); course 1 images eager, rest lazy.
- `ThePlates.astro` under 500 lines (move styles to a sibling `ThePlates.css` imported by the component if needed).
- `npm run verify` passes.

## Review Focus

1. **Short wide screen (1366×650):** no pinning; the stacked course layout shows, every plate visible. → Task 3 test `short screens do not pin`.
2. **Landing mid-section (`/#plates-wok`, reload partway):** stage shows the course actually in view, not MOMOS. → Task 3 test `deep link sets the course`.
3. **Ticket click while pinned:** lands with the clicked course on the pass (header offset + Lenis via existing global hash handler in `smooth-scroll.ts`). → Task 3 test `ticket link moves the pass`.
4. **Resize across 1024px mid-section:** no stuck hidden plates; narrow layout shows all cards. → Task 3 test `resize to narrow shows every plate`.
5. **End of scene:** SERVICE stamp and "Open the menus" fully visible and still before the menu slides over. → Task 3 test `service holds before the menu`.

---

### Task 1: Course data and lead rule

**Files:**
- Create: `src/lib/plates-pass.ts`
- Test: `tests/unit/plates-pass.test.ts`

**Interfaces:**
- Produces:
  - `export interface Course { id: 'momos' | 'small-plates' | 'wok' | 'grill' | 'curry' | 'sweet'; label: string; plates: string[] }`
  - `export const COURSES: readonly Course[]` (order and ids per Global Constraints; labels `'Momos' | 'Small plates' | 'Wok' | 'Grill' | 'Curry' | 'Sweet'`)
  - `export function pickLead(plates: { id: string; sig: boolean; w: number }[]): string`: first signature plate with `w >= 760`, else the widest; ties → first in order.
  - `export function numberPlates(): { id: string; no: string; course: Course['id'] }[]` → 12 entries, `no` `'01'`–`'12'`.

- [ ] **Step 1: Write the failing test** in `tests/unit/plates-pass.test.ts`:
  - `COURSES` ids equal `['momos','small-plates','wok','grill','curry','sweet']`; flat plate list equals the 12 ids in Global Constraints order; no id repeats.
  - `numberPlates()[4]` is `{ id: 'rabbit-wontons', no: '05', course: 'small-plates' }`; `numberPlates()[11].no === '12'`.
  - `pickLead` with real widths: small plates `[{popcorn-cauliflower,sig:true,w:824},{hakka…,sig:true,w:824},{lollypop-chicken,sig:false,w:918},{rabbit-wontons,sig:false,w:819}]` → `'popcorn-cauliflower'`; wok `[{bombay-chilly-prawns,sig:true,w:640},{crunchy-pepper-crab,sig:false,w:922},{shredded-chilly-venison,sig:false,w:824}]` → `'crunchy-pepper-crab'`; grill `[{ribeye…,false,764},{lamb…,false,720}]` → `'ribeye-dry-red-chilly'`; single plate → itself.
- [ ] **Step 2:** `npx vitest run tests/unit/plates-pass.test.ts` → FAIL (module not found).
- [ ] **Step 3:** Implement `src/lib/plates-pass.ts` (pattern: `src/lib/door-beats.ts`, header comment pointing to the spec).
- [ ] **Step 4:** Same command → PASS.
- [ ] **Step 5: Commit** `feat(plates): course data and lead rule for the pass`

### Task 2: Markup and the unpinned layout (narrow, short, no-JS)

**Files:**
- Modify: `src/components/scenes/ThePlates.astro` (full rewrite of markup + styles; keep `getImage` srcset logic and `dishPhoto` guard)
- Create (only if the file would pass 500 lines): `src/components/scenes/ThePlates.css`
- Test: `tests/e2e/plates-pass.spec.ts`

**Interfaces:**
- Consumes: `COURSES`, `numberPlates`, `pickLead` from Task 1; `dish`, `priceOf`, `tagName` from `@/lib/site-data`; `dishPhoto` from `@/lib/dish-photos`.
- Produces (DOM contract Task 3 styles and scripts against):
  - `<section id="plates" class="plates surface-night" data-plates data-course="0">`
  - Head: `.fp-section-label` "From the pass", `h2#plates-title.fp-h2` "Twelve plates, <em>passed round</em>", intro copy unchanged.
  - Ticket: `<nav class="pass-ticket surface-paper" aria-label="The ticket">` with one `<p class="ticket-course">` per course and `<a class="ticket-line" href="#plates-<course>" data-ticket-course="<n>">` per plate (`<span class="fp-num">NN</span> name`); `.ticket-stamp` "— SERVICE —" and the `.fp-btn--primary` "Open the menus" `href="#menu"` at the end.
  - Courses: `<ol class="pass-courses">` → `<li class="pass-course" id="plates-<course id>" data-course-index="<n>">` (n = 1–6) containing `<p class="fp-section-label pass-course-name">` label (plates keep the `<h3>`s) and `<ol class="pass-plates">` of `<li class="plate" id="plate-NN" data-lead?>`.
  - Each plate: photo, `.plate-no.fp-num` in the caption row (not over the photo), `h3.plate-name`, `.plate-desc`, `.plate-meta` (price, tags with sr-only names, Signature). Same content for lead and supporting plates; Task 3 only changes size.
  - Hidden step markers: one `<div class="pass-step" data-step="<n>" aria-hidden="true">` per course, plus `data-step="7"` (the service hold).
- Layout below the pin query: heading, ticket as a compact link list, then a horizontal scroll-snap strip of all 12 plates (today's strip CSS), each card with a course label `"<Course> · NN / 12"`. With no pin query match on wide-but-short screens: courses stack vertically, lead large and supporting in a row beneath.

- [ ] **Step 1: Write failing e2e tests** in `tests/e2e/plates-pass.spec.ts` (pattern: `tests/e2e/door-scene.spec.ts` `beforeEach` that sets `fp-arrived`):
  - `every plate is described`: at 390×844, `#plates li.plate` count 12; each has a visible `.plate-name`, `.plate-desc`, and `.plate-meta .fp-num` (price).
  - `numbers sit beside, not on, the photo`: for each plate, `.plate-no` bounding box does not intersect `.plate-photo` box.
  - `ticket lists twelve links to courses`: `.ticket-line` count 12; hrefs match `/^#plates-(momos|small-plates|wok|grill|curry|sweet)$/`; line 05 text contains "Rabbit".
  - `no script still shows everything`: context `javaScriptEnabled: false`, 1440×900: all 12 `.plate-name` visible.
- [ ] **Step 2:** `npx playwright test tests/e2e/plates-pass.spec.ts` → FAIL.
- [ ] **Step 3:** Rewrite the component to the DOM contract and the unpinned layout. Remove the old `.plates-index` and the old rail script.
- [ ] **Step 4:** Same command → PASS. Also `npx playwright test tests/e2e/slide-over.spec.ts tests/e2e/a11y.spec.ts` → PASS.
- [ ] **Step 5:** Runner: `npm run verify` → PASS.
- [ ] **Step 6: Commit** `feat(plates): the pass markup, courses and unpinned layout`

### Task 3: Pinned stage, course stepping, service hold

**Files:**
- Modify: `src/components/scenes/ThePlates.astro` (or `ThePlates.css`), inline `<script>`
- Test: `tests/e2e/plates-pass.spec.ts`

**Interfaces:**
- Consumes: Task 2 DOM contract.
- Produces: `section[data-plates]` attribute `data-course` = `"1"`–`"6"` for the course on the pass, `"7"` during the service hold; `"0"` before the first step.

- [ ] **Step 1: Write failing e2e tests** (helper `goStep(page, n)`: scroll so `.pass-step[data-step=n]` crosses the viewport middle, via `__lenis.scrollTo(y, {immediate:true, force:true})` else `scrollTo`, then two rAFs, as in `door-scene.spec.ts`):
  - `steps move the pass`: 1440×900; for n in 1..6, `data-course === String(n)`; the visible lead `.plate[data-lead]` in `#plates-<course>` is within the viewport; ticket lines of earlier courses have class `is-done`, current course lines `is-now`.
  - `service holds before the menu` (Review Focus 5): at step 7, `.ticket-stamp` and the "Open the menus" button are fully in the viewport and `#menu`'s top is ≥ viewport height (menu not yet over it).
  - `ticket link moves the pass` (RF 3): at step 1, click ticket line 07 → poll `data-course === '3'`; `#plates-wok .plate[data-lead]` in viewport; `location.hash === '#plates-wok'`.
  - `deep link sets the course` (RF 2): `goto('/#plates-wok')` at 1440×900 → poll `data-course === '3'`.
  - `short screens do not pin` (RF 1): 1366×650: `.pass-stage` computed `position` is not `sticky`; all 12 `.plate-name` reachable by scrolling and visible when scrolled into view.
  - `resize to narrow shows every plate` (RF 4): at 1440×900 step 3, resize to 390×844 → every `.plate` has computed `visibility: visible` and `opacity: 1`.
  - `calm mode swaps without motion`: `emulateMedia({ reducedMotion: 'reduce' })`, step 2 → lead plate computed `transition-duration` is `0s` and `data-course === '2'`.
- [ ] **Step 2:** `npx playwright test tests/e2e/plates-pass.spec.ts` → new tests FAIL.
- [ ] **Step 3: Pinned CSS** inside `@media (min-width: 1024px) and (min-height: 700px)`: the heading block sits above the stage and scrolls away; section is tall (7 steps × ~55vh + one viewport); `.pass-stage` sticky at `top: var(--header-h)`, height `calc(100dvh - var(--header-h))`, grid: ticket ~24% | pass ~36% | caption; heat-lamp radial glow (`--fp-label`/warm token, pseudo-element) and steel rail line; course strip of six labels along the bottom. Only the plates of the current course are shown on the pass (`[data-course="n"] .pass-course[data-course-index="n"]`); others are visually hidden but stay in the accessibility tree (clip-based visual hiding, never `display:none`/`visibility:hidden`). Lead plate max ~520px rendered width; supporting plates small beside/below it with their short italic line. Outgoing → slide left + fade, incoming from right, `var(--dur-story)`/`var(--curve-out)`-class tokens, 400–600ms. Ticket: `.is-done` struck through, `.is-now` inverted. `data-course="7"` shows SWEET plus the stamp and button.
- [ ] **Step 4: Script** (inline, ≤40 lines): IntersectionObserver on `.pass-step` with `rootMargin: '-50% 0px -50% 0px'`; on intersect set `section.dataset.course` and toggle `.is-done`/`.is-now` on `.ticket-line` by `data-ticket-course`. Run once on load from current scroll position (covers deep links and reloads). On each course change set `loading="eager"` on the next course's `<img>`s so they are decoded before they slide in. Hash targets: `#plates-<course>` must scroll to that course's step position when pinned and to the course block when unpinned, using only the existing global hash handler in `src/lib/smooth-scroll.ts` (no new click handler). Placement of the ids is the builder's choice; the `ticket link` and `deep link` tests, plus the Task 2 no-JS test, decide it. Note a clipped (visually hidden) ancestor also clips absolutely positioned children.
- [ ] **Step 5: Calm:** under `prefers-reduced-motion: reduce` and `html[data-motion='paused']`, set transitions to none and drop the glow animation.
- [ ] **Step 6:** `npx playwright test tests/e2e/plates-pass.spec.ts tests/e2e/slide-over.spec.ts tests/e2e/motion.spec.ts tests/e2e/a11y.spec.ts` → PASS.
- [ ] **Step 7:** Runner: `npm run verify` → PASS; `node scripts/perf-budget.mjs` → no regression versus `main`.
- [ ] **Step 8: Browser check** (preview): screenshots at 1440×900 for each step 1–7, 1366×650, 768×1024, 390×844; reduced motion on. Fix anything that looks wrong before review.
- [ ] **Step 9:** `reviewer` agent on the diff against the spec; fix real gaps.
- [ ] **Step 10: Commit** `feat(plates): pinned pass with course steps and service hold`
