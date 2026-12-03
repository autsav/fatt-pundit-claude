# Home Slide-Over Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. Per CLAUDE.md the implementer is our `builder`/`editor` agent and the per-task check is `runner`.

**Goal:** Replace every colour fade between home-page sections with one clean slide-over: crisp gold edge, the next section slides up over the last, which holds still and dims.

**Architecture:** In `index.astro`, each home section is wrapped in a `<div class="slide">` (stacking order by `z-index`). A wrapper that has a following wrapper runs a CSS scroll-driven animation over its own exit range: it translates down by exactly the distance scrolled (appears pinned) and its `::after` ink overlay goes 0 → 0.4. Scripts that measured position with `getBoundingClientRect()` switch to a transform-proof `layoutTop()`.

**Tech Stack:** Astro 5, React islands, Tailwind 4, CSS scroll-driven animations (`animation-timeline: view()`), Lenis, Vitest, Playwright.

**Spec:** `tasks/2026-12-02-section-slide-over-design.md` (approved 2026-12-02)

## Global Constraints

- No colour fade, mask or gradient band at any home section join.
- Outgoing section holds still (drift ≤ 1px) and dims to ink at 0.4 opacity; no scale.
- Incoming edge: 1px `var(--color-gold)` line + `box-shadow: 0 -18px 36px rgb(0 0 0 / 0.35)`.
- Timeline: `view(block 0px)` (never the default inset: html `scroll-padding-top` is header + 16px, global.css ~64).
- No added scroll length; section order, copy, art and in-section behaviour unchanged.
- Fallback (no `animation-timeline`, `prefers-reduced-motion: reduce`, `html[data-motion='paused']`): crisp edge, no animation.
- Z-index of wrappers stays below chapter rail (30) and header (40).
- Tables → footer: edge only, no hold. Home page only.
- `npm run verify` passes; `npm run perf:budget` not worse than before Task 3.

## Review Focus

1. Phone (375×812) with the URL bar collapsing mid-scroll: held section drifts if `100dvh` ≠ real exit length → hold test runs under phone emulation too (Task 3).
2. Islands hydrating (body resize) while Doors is in its exit range: `secTop` must not jump → covered by `layoutTop` unit test + door-scene e2e (Task 1).
3. Chapter rail / skip link jump while the target section is mid-exit: must land at the section top under the header → e2e (Task 3).
4. Clicks/taps on the incoming section near its top edge must hit the incoming section, not the covered one → e2e (Task 3).
5. Returning visitor with motion paused (`data-motion='paused'`): page must be static hard cuts → e2e (Task 3).

---

### Task 0: Branch and park finished work

**Files:** none new.

- [ ] **Step 1:** `git switch -c feat/slide-over` (current `main` has the Maiden Lane plate removal uncommitted in `src/components/scenes/HomeHero.astro`, `src/styles/global.css`).
- [ ] **Step 2:** `npm run verify` → all `ok`.
- [ ] **Step 3: Commit**
```bash
git add src/components/scenes/HomeHero.astro src/styles/global.css tasks/2026-12-02-section-slide-over-design.md tasks/2026-12-02-section-slide-over-plan.md
git commit -m "feat(home): drop Maiden Lane street plate from hero; slide-over design and plan"
```

### Task 1: Measure with layout, not the painted box

**Files:**
- Create: `src/lib/layout-top.ts`
- Test: `tests/unit/layout-top.test.ts`
- Modify: `src/components/scenes/Voyage.tsx` (`progress` ~141-145, `jump` ~412-419)
- Modify: `src/components/scenes/Doors.astro` (`secTop` at ~325 and ~467)
- Modify: `src/lib/smooth-scroll.ts` (`scrollToEl` ~203; Lenis `anchors` option ~167)

**Interfaces:**
- Produces: `export function layoutTop(el: { offsetTop: number; offsetParent: Element | null }): number` — document-space top from the `offsetTop`/`offsetParent` chain (ignores transforms).

- [ ] **Step 1: Write the failing test** `tests/unit/layout-top.test.ts`
```ts
import { describe, it, expect } from 'vitest';
import { layoutTop } from '../../src/lib/layout-top';
const node = (offsetTop: number, offsetParent: any = null) => ({ offsetTop, offsetParent });
describe('layoutTop', () => {
  it('sums the offsetParent chain', () => { expect(layoutTop(node(30, node(200, node(1000))) as any)).toBe(1230); });
  it('root element is its own offsetTop', () => { expect(layoutTop(node(0) as any)).toBe(0); });
});
```
- [ ] **Step 2:** `npx vitest run tests/unit/layout-top.test.ts` → FAIL (module not found).
- [ ] **Step 3:** Implement `layoutTop` in `src/lib/layout-top.ts` (loop while `offsetParent`, summing `offsetTop`).
- [ ] **Step 4:** Same command → PASS.
- [ ] **Step 5:** Replace rect reads with `layoutTop`, behaviour identical with no transforms present:
  - Voyage `progress`: `clamp((scrollY - layoutTop(sec)) / (sec.offsetHeight - innerHeight || 1))`.
  - Voyage `jump`: `const top = layoutTop(sec);`
  - Doors: both `secTop = section.getBoundingClientRect().top + scrollY` → `secTop = layoutTop(section)`. Leave the stage/camera rects (they are read relative to each other, so a shared translate cancels).
  - `scrollToEl`: resolve a selector to its element; for an `Element`, scroll to the number `layoutTop(el) - scrollMarginTop` (Lenis `scrollTo(number)` or `window.scrollTo({ top, behavior })`) instead of passing the element or calling `scrollIntoView`. Same path with and without Lenis.
  - Lenis `anchors`: set to `false` and add one delegated `click` listener on `document` for same-page `a[href^="#"]` (not `#` alone) that calls `scrollToEl(target)`, `preventDefault()`, and `history.pushState` of the hash. Skip modified clicks.
- [ ] **Step 6:** `npx playwright test tests/e2e/door-scene.spec.ts tests/e2e/motion.spec.ts tests/e2e/dialogs.spec.ts tests/e2e/a11y.spec.ts` → all pass (unchanged behaviour; skip link + rail still work).
- [ ] **Step 7:** `npm run verify` → all `ok`.
- [ ] **Step 8: Commit** `git commit -m "refactor(scroll): measure sections by layout offset, not painted box"` (files above).

### Task 2: Remove every seam fade

**Files:**
- Modify: `src/styles/global.css` (`.hero-mist` rules ~718/724/726/733, `#top.hero::after` ~721, `.bar-dark::before` ~614)
- Modify: `src/components/scenes/HomeHero.astro` (`<span class="hero-mist">` ~33, `.hero-glass` mask ~117)
- Modify: `src/components/scenes/ThePlates.astro` (`.plates::after` ~104 and its comment)
- Modify: `src/pages/index.astro` (`#menu::after`, `#room::before`, the `mask-image` on `#room::after` — keep the dots, `#tables::after` and the `--melt` extra padding)
- Test: `tests/e2e/slide-over.spec.ts` (new)

Keep: `.plate-photo::after`, menu tab-strip mask, `.walk-fade`, the hero's `hero-drift` parallax.

- [ ] **Step 1: Write the failing test** in `tests/e2e/slide-over.spec.ts`:
```ts
test('no fade bands at home section joins', async ({ page }) => {
  await page.goto('/');
  const fades = await page.evaluate(() => {
    const css = (sel: string, pseudo?: string) => { const el = document.querySelector(sel); return el ? getComputedStyle(el, pseudo) : null; };
    return {
      mist: document.querySelectorAll('.hero-mist').length,
      heroAfter: css('#top.hero', '::after')?.backgroundImage,
      glassMask: css('.hero-glass')?.maskImage,
      platesAfter: css('.plates', '::after')?.backgroundImage,
      menuAfter: css('#menu', '::after')?.backgroundImage,
      barBefore: css('.bar-dark', '::before')?.backgroundImage,
      roomBefore: css('#room', '::before')?.backgroundImage,
      roomMask: css('#room', '::after')?.maskImage,
      tablesAfter: css('#tables', '::after')?.backgroundImage,
    };
  });
  expect(fades).toEqual({ mist: 0, heroAfter: 'none', glassMask: 'none', platesAfter: 'none', menuAfter: 'none', barBefore: 'none', roomBefore: 'none', roomMask: 'none', tablesAfter: 'none' });
});
```
(Use the same `beforeEach` as `door-scene.spec.ts` to skip the arrival intro.)
- [ ] **Step 2:** `npx playwright test tests/e2e/slide-over.spec.ts` → FAIL.
- [ ] **Step 3:** Delete the rules/markup listed above.
- [ ] **Step 4:** Same command → PASS; `npm run verify` → all `ok`.
- [ ] **Step 5: Commit** `git commit -m "fix(home): remove colour fades at section joins"`.

### Task 3: The slide-over

**Files:**
- Modify: `src/pages/index.astro` (wrap sections; slide CSS in its `<style>` with `:global()`)
- Modify: `tests/e2e/slide-over.spec.ts`

**Interfaces:**
- Consumes: `layoutTop` (Task 1).
- Produces: `.slide` wrappers in `main#content`, in order: Hero · Doors · Voyage + `.story-more` (one wrapper) · ThePlates · MenuBook · BarAfterDark · `#room` · `#tables`. `Arrival` stays unwrapped. Each wrapper gets `style="--i: N"` (1…8).

- [ ] **Step 1: Write the failing tests** (add to `slide-over.spec.ts`). Helper: `joins = ['#top', '.doors', '#story', '#plates', '#menu', '#bar', '#room', '#tables']`, wrapper = `el.closest('.slide')`.
  - `held section stays still while the next covers it` — for each consecutive pair (outgoing, incoming) except the last: `h = min(outgoing wrapper offsetHeight, innerHeight)`; scroll (instant) so the incoming wrapper's `layoutTop - scrollY` = `0.6*h`, read outgoing `getBoundingClientRect().top`; then `0.3*h`, read again; `expect(Math.abs(a - b)).toBeLessThanOrEqual(1)`. Run at 1280×800 and in a second `test` under `devices['Pixel 7']`-style 375×812 viewport.
  - `covered section takes no clicks` — at the 0.3·h position, `document.elementFromPoint(innerWidth/2, incomingTop + 20).closest('.slide')` is the incoming wrapper.
  - `tables is not held over the footer` — `#tables`'s `.slide` wrapper has computed `animationName` `none`.
  - `footer has the crisp edge` — `footer` computed `borderTopColor` equals `--color-gold` and `borderTopWidth` is `1px`.
  - `reduced motion: hard cuts` — `page.emulateMedia({ reducedMotion: 'reduce' })`; every `.slide` computed `animationName` is `none` and `translate` is `none`.
  - `motion paused: hard cuts` — set `document.documentElement.dataset.motion = 'paused'`; same assertions.
  - `rail jump lands under the header from mid-exit` — scroll to the 0.3·h position of `#menu`→`#bar`, click the chapter rail's "The menus" link, wait for scroll to settle; `expect(Math.abs((layoutTop(#menu) - scrollY) - (headerHeight + 16))).toBeLessThanOrEqual(2)`.
  - `incoming edge is gold` — each `.slide` except the first has a `::before` with computed `height` `1px` and `backgroundColor` equal to `--color-gold`.
- [ ] **Step 2:** `npx playwright test tests/e2e/slide-over.spec.ts` → new tests FAIL.
- [ ] **Step 3:** Wrap the sections in `index.astro` as listed. First `grep -nE "main *>|\+ *(section|div)|:first-child|:last-child" src/styles/global.css src/pages/index.astro src/components/scenes/*` and fix any selector the wrappers break.
- [ ] **Step 4:** Add the CSS (values from Global Constraints):
  - `.slide { position: relative; z-index: var(--i); }` and `.slide + .slide { box-shadow: 0 -18px 36px rgb(0 0 0 / 0.35); }`
  - `.slide + .slide::before` — absolute, `inset: 0 0 auto`, `height: 1px`, `background: var(--color-gold)`, `z-index: 3`, `pointer-events: none`.
  - `.slide::after` — absolute, `inset: 0`, `background: #171513`, `opacity: 0`, `z-index: 2`, `pointer-events: none`.
  - Inside `@supports (animation-timeline: view())` and `@media (prefers-reduced-motion: no-preference)`, for `html:not([data-motion='paused']) .slide:has(+ .slide)`: `view-timeline: --slide block; view-timeline-inset: 0px; animation: slide-hold linear both; animation-timeline: --slide; animation-range: exit;` with `@keyframes slide-hold { to { translate: 0 min(100%, 100dvh); } }`; its `::after` runs `slide-dim` (`to { opacity: 0.4 }`) on `--slide`, range `exit`.
  - Footer edge (home only, in `index.astro`'s `<style>`): `:global(main#content + footer)` (or the footer's own class; check `SiteFooter.astro`) gets `border-top: 1px solid var(--color-gold); box-shadow: 0 -18px 36px rgb(0 0 0 / 0.35); position: relative; z-index: 9;`.
  - Every wrapped section already has an opaque background; if a test shows otherwise, give its wrapper `background: var(--color-ink)` or `var(--color-sand)` to match.
- [ ] **Step 5:** Same command → PASS. If the phone hold test drifts > 1px, replace `100dvh` with a `--vh` custom property set from `innerHeight` on `resize` (in the existing smooth-scroll init) and re-run.
- [ ] **Step 6:** `npx playwright test` (full e2e) → all pass; `npm run verify` → all `ok`.
- [ ] **Step 7: Commit** `git commit -m "feat(home): clean slide-over between sections"`.

### Task 4: Prove it looks right, then ship

- [ ] **Step 1:** In the browser preview, screenshot each of the 8 joins mid-cover at 1440×900 and 375×812; save to `audit/screens/after/slide-<n>-<desktop|phone>.jpg`. Check: no haze, gold line crisp, no sand gutter, Doors clip and Voyage map stay put while covered.
- [ ] **Step 2:** `npm run perf:budget` → no metric worse than the run before Task 3 (run it on `HEAD~1` first if no baseline is saved).
- [ ] **Step 3:** Run the `reviewer` agent on `git diff main...` against the spec. Fix real gaps.
- [ ] **Step 4: Commit** screenshots: `git commit -m "docs(audit): slide-over join screenshots"`; push and open a PR with the screenshots.
