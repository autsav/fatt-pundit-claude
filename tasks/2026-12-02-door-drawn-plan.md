# Drawn Door Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. Per CLAUDE.md the implementer is our `builder` agent and the per-task check is `runner`.

**Goal:** Replace the photo doors scene with a drawn, poster-style Covent Garden shopfront that draws itself on arrival, then opens its door on scroll and passes through onto the story map.

**Architecture:** A new `DoorsArt.astro` holds two inline SVG compositions of the same shopfront (wide and tall). `Doors.astro` keeps its pinned stage, `[data-camera]` wrapper, HTML sign, "Come in." line and story opening, drops every photo/clip layer, and drives the art from scroll progress through a pure `doorBeats(t)` function. Arrival is a once-per-load CSS animation toggled by classes; the default (no class) state is the finished front, so no-JS and calm get it for free.

**Tech Stack:** Astro 5, inline SVG, CSS animations, plain TS in the component script, Vitest, Playwright.

**Spec:** `tasks/2026-12-02-door-drawn-design.md` (approved 2026-12-02). Style reference (not geometry): `.superpowers/brainstorm/63447-1796247997/content/door-combined.html` (local, git-ignored).

## Global Constraints

- Whole shopfront visible at 1440×900, 1280×800, 2560×1080 and 375×812; never a crop of the front.
- Traced from `src/assets/images/covent-garden/front/facade-g.webp`: three brass goosenecks, red pilasters with capitals, transom row, glazed left door, red door with tall light, letterbox and "6", two first-floor sash windows.
- Palette: front `--color-tiger-deep`; trim/keylines/lamps `--color-gold`; glass flat gold lifted toward `--color-tiger-bright`; sky/street `--color-slate-deep` / `--color-ink-deep`; sign `--color-paper`; at most two scene-local shades, named in the component.
- No blur, haze, glow filter or gradient band anywhere in the scene; light cones are flat semi-opaque shapes.
- Arrival once per page load at ≥40% in view: lines ≈1.6 s → colour prints in from ~6px/4px offset ≈0.8 s → lamps/cones/sign ≈0.6 s.
- Scroll beats: hold 0–0.2; camera in on the left glazed door 0.2–0.55; leaf opens 0.4–0.7; pass-through 0.7–0.85; story opening 0.86–0.92; route line 0.9–1. Then the existing slide-over.
- Keep names: `[data-doors]`, `.stage`, `--bar`, `[data-camera]`, `.flood`, `.opening`, `[data-route]`, `[data-comein]`, `[data-skip-story]`, rail quiet behaviour.
- Calm (`prefers-reduced-motion`, `html[data-motion='paused']`, no JS): no pin, finished lit front, door open, no arrival.
- No new dependency. Doors.astro stays under 500 lines (art lives in DoorsArt.astro).
- `npm run verify` passes; `npm run perf:budget` not worse than before Task 1.

## Review Focus

1. Rotate / resize mid-scene: camera target is re-measured and the door stays centred → test in Task 3.
2. Scrolling back up from the map: leaf closes and camera pulls back exactly (state is a function of t only) → test in Task 3.
3. Arrival interrupted by scrolling at any moment: always ends fully registered (no lingering offset or half-drawn line) → test in Task 2.
4. No-JS visitor: sees the finished front with lines visible (no dash hiding) → test in Task 1.
5. Huge screens (2560×1080): art not pixelated and no gaps at the art's edges → covered by Task 1's viewport test plus Task 4 screenshots.

---

### Task 0: Branch

- [ ] **Step 1:** After `feat/slide-over` is finished (merged to `main`, or at minimum its final review is clean), `git switch main && git pull --ff-only && git switch -c feat/drawn-door`. If it is not merged yet, branch from `feat/slide-over` and note that in the PR.
- [ ] **Step 2:** `npm run perf:budget` → save output to `audit/data/perf-budget-drawn-door-before.txt`; commit `chore(audit): perf baseline before drawn door`.

### Task 1: The drawn front replaces the photo scene

**Files:**
- Create: `src/components/scenes/DoorsArt.astro`
- Create: `src/lib/door-beats.ts`, `tests/unit/door-beats.test.ts`
- Modify: `src/components/scenes/Doors.astro` (markup, styles, noscript, script)
- Delete: `src/lib/frame-player.ts`, `src/lib/frame-seq.ts`, `tests/unit/door-frames.test.ts`, `tests/unit/frame-seq.test.ts`, `public/doors/`, `scripts/extract-door-frames.mjs` (and any other script only used for door frames: `grep -rln "doors/v1\|frame-player\|frame-seq" scripts src tests`), `/doors/*` rules in `public/_headers` and `vercel.json`, and `src/assets/images/covent-garden/front/*` except `facade-g.webp`
- Modify: `tests/e2e/door-scene.spec.ts` (rewrite; see steps)

**Interfaces:**
- Produces `DoorsArt.astro` (no props) rendering `<svg class="art art-wide" aria-hidden="true">` and `<svg class="art art-tall" aria-hidden="true">` (tall shown under `(max-aspect-ratio: 3/4)`, wide otherwise). Inside each, stable hooks: `g.art-fill` (flat colour shapes), `g.art-line` (gold keylines, every stroked element `pathLength="1"`), `g.art-light` (lamp bulbs + flat cones), `[data-front]` (group bounding the shopfront incl. pilasters and step), `[data-doorway]` (the left door opening, warm fill), `[data-leaf]` (left door leaf, `transform-box: fill-box; transform-origin: left center`).
- Produces `src/lib/door-beats.ts`: `export function doorBeats(t: number): { approach: number; leaf: number; pass: number; flood: number; opening: number; route: number }` — each 0..1, eased with the scene's existing `inOut` for `approach`, `leaf`, `pass`; linear for the rest; windows exactly as Global Constraints (`approach` .2–.55, `leaf` .4–.7, `pass` .7–.85, `flood` .7–.85, `opening` .86–.92, `route` .9–1); `t` clamped to 0..1.

- [ ] **Step 1: Write the failing unit test** `tests/unit/door-beats.test.ts`
```ts
import { describe, it, expect } from 'vitest';
import { doorBeats } from '../../src/lib/door-beats';
describe('doorBeats', () => {
  it('holds still before .2', () => { expect(doorBeats(0.19)).toEqual({ approach: 0, leaf: 0, pass: 0, flood: 0, opening: 0, route: 0 }); });
  it('door fully open and camera arrived by .7', () => { const b = doorBeats(0.7); expect(b.approach).toBe(1); expect(b.leaf).toBe(1); expect(b.pass).toBe(0); });
  it('through the door by .85', () => { const b = doorBeats(0.85); expect(b.pass).toBe(1); expect(b.flood).toBe(1); expect(b.opening).toBe(0); });
  it('ends with opening and route complete', () => { expect(doorBeats(1)).toMatchObject({ opening: 1, route: 1 }); });
  it('clamps outside 0..1', () => { expect(doorBeats(-1)).toEqual(doorBeats(0)); expect(doorBeats(2)).toEqual(doorBeats(1)); });
  it('is monotonic', () => { let p = doorBeats(0); for (let t = 0.01; t <= 1; t += 0.01) { const b = doorBeats(t); for (const k of Object.keys(b) as (keyof typeof b)[]) expect(b[k]).toBeGreaterThanOrEqual(p[k]); p = b; } });
});
```
- [ ] **Step 2:** `npx vitest run tests/unit/door-beats.test.ts` → FAIL (module not found). Implement `doorBeats`; re-run → PASS. (Move `inOut`/`range`/`clamp` from Doors.astro into this module and import them back.)
- [ ] **Step 3: Draw `DoorsArt.astro`.** Trace from `facade-g.webp` (4096×3089; open it at reduced size to measure). Wide: viewBox ≈2.4:1 with the 4:3 front centred at ≈78% of the height, the neighbours' dark doors, brick courses and cobbles extending sideways as drawn art. Tall: same front, upper floor with two sash windows and roofline above, cobbles below, front ≈90% of width. Detail per the design's "Look". Default styles = finished state (lines drawn, fills at rest, lights on).
- [ ] **Step 4: Rebuild `Doors.astro` around it.** Inside `[data-camera]`: `<DoorsArt />` plus the existing HTML sign (`.sign` with `Namemark`, `.sign-sub`, `.sign-addr`, one copy only — drop the unlit/lit double and `.sign-shine`; keep `<span class="sr-only">{name}</span>` inside `.sign-name` so the name is still announced), positioned over the fascia in the camera's coordinate space; `.house-no` moves into the SVG as "6". Remove: all photo `<Picture>`s and imports, `.lamp` spans, `.clip` canvas, `.vig`, `.grain`, `.seam`, `.dim`, curtain, reflections, the frame/decode gate, IntersectionObserver image decode. Keep `.below` ("Come in." + skip link) and `.flood`/`.opening`/`[data-route]`; set `.flood` background to the doorway's warm colour. Rewrite the `<noscript>` and reduced-motion CSS: static, no pin, finished front, leaf open (`[data-leaf]` at the fully-open transform), flood/opening visible as today. Script for now: keep measure/pin/rail-quiet/chrome logic, compute `doorBeats(t)` and apply only `flood`, `opening`, `route` (camera and leaf come in Task 3). Use `layoutTop` as today.
- [ ] **Step 5: Rewrite `tests/e2e/door-scene.spec.ts`.** Keep the `beforeEach`, `go()`, `doors()`, `camera()` helpers; delete frame helpers and every frame test. Keep and adapt: `page chrome steps back while the scene is pinned`, `the story opening shows` (now: at t=0.92 `.opening` opacity ≥ 0.99). Add:
  - `whole front visible at <w>×<h>` for the 4 viewports: at `go(page, 0)` the `[data-front]` box of the visible `.art` lies within the `.stage` box (±1px each side).
  - `no clip frames are requested`: over load + `go` to 0, 0.5, 1, no request URL contains `/doors/`.
  - `no-JS: finished front with lines visible`: in a `javaScriptEnabled: false` context, `.art-line` children have computed `stroke-dashoffset` `0` (or `stroke-dasharray` `none`) and `.art-fill` opacity `1`.
  - `calm: static open door, no pin`: `reducedMotion: 'reduce'` → `[data-doors]` height equals its content height (no extra `--len`), `[data-leaf]` computed transform ≠ `none`.
- [ ] **Step 6:** `npx playwright test tests/e2e/door-scene.spec.ts tests/e2e/slide-over.spec.ts` → PASS; `npm run verify` → all `ok`. Restore any tracked `audit/screens/*.jpg` the run overwrote (`git restore`).
- [ ] **Step 7: Commit** `feat(doors): drawn shopfront replaces the photo scene and clip`.

### Task 2: Arrival — draw, print, light (once)

**Files:** Modify `src/components/scenes/DoorsArt.astro` (keyframes), `src/components/scenes/Doors.astro` (trigger); Test: `tests/e2e/door-scene.spec.ts`

**Interfaces:**
- Consumes: hooks from Task 1.
- Produces: classes on `[data-doors]`: `will-draw` (set at script start when not calm: lines hidden via `stroke-dashoffset: 1`, fills `opacity: 0` and translated `6px 4px`, lights `opacity: 0`), `is-drawing` (animations run), `is-drawn` (final; removes the other two). Default with none of them = finished.

- [ ] **Step 1: Write the failing tests:**
  - `arrival plays once`: load, `go(page, 0)`; expect `[data-doors]` to get `is-drawing` then `is-drawn` within 4 s; record class changes with a MutationObserver; scroll to `#tables` and back to t=0; assert `is-drawing` was added exactly once.
  - `fast scroll lands on the finished front`: load, immediately `go(page, 0.3)`; within 300 ms `[data-doors]` has `is-drawn` and not `will-draw`/`is-drawing`; `.art-fill` computed `translate`/`transform` is identity and opacity `1`.
  - `interrupted arrival ends registered`: start the arrival, `go(page, 0.12)` at ~1.0 s in; within 300 ms same assertions as above (Review Focus 3).
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement: keyframes in DoorsArt (line draw with a light stagger by child index, fill print-in with `transform` settle, light flicker 0 → .6 → .2 → 1), timings per Global Constraints; trigger in Doors via `IntersectionObserver` (`threshold: 0.4`) once; `animationend` of the last light sets `is-drawn`; in the scroll handler, if `t > 0.1` and not `is-drawn`, set `is-drawn` immediately. Calm never adds `will-draw`.
- [ ] **Step 4:** Tests → PASS; `npm run verify` → all `ok`.
- [ ] **Step 5: Commit** `feat(doors): drawn front draws itself on arrival`.

### Task 3: Scroll — camera in, door opens, through the door

**Files:** Modify `src/components/scenes/Doors.astro` (script + styles); Test: `tests/e2e/door-scene.spec.ts`

**Interfaces:**
- Consumes: `doorBeats` (Task 1), `[data-doorway]`, `[data-leaf]`, `[data-camera]`.
- Produces: nothing new for other tasks.

- [ ] **Step 1: Write the failing tests:**
  - `door opens by 0.7`: `go(0.2)` → `[data-leaf]` transform is identity; `go(0.7)` → leaf's rendered width (`getBoundingClientRect().width`) ≤ 20% of `[data-doorway]`'s.
  - `camera arrives at the door`: at `go(0.55)` the `[data-doorway]` box centre is within 4% of the stage centre (x and y) and its height is 55–65% of the stage height.
  - `through the door`: at `go(0.85)` the `[data-doorway]` box contains the whole `.stage` box and `.flood` opacity ≥ 0.99.
  - `reverses exactly`: record leaf/camera transforms at t=0.6 going down; go to 1, then back to 0.6; transforms equal (Review Focus 2).
  - `rotation keeps the door centred`: at t=0.55 on 1280×800, resize to 800×1280, re-`go(0.55)`; doorway centre within 4% of stage centre (Review Focus 1).
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement in `render(t)`: measure the doorway box in camera space in `measure()` (camera untransformed); approach scale `sA = 0.6 * stageH / doorH`, cover scale `sC = 1.15 * max(stageW / doorW, stageH / doorH)`; scale `s` interpolated geometrically `1 → sA` by `approach`, then `sA → sC` by `pass`; translate so the doorway centre moves to the stage centre in proportion to `approach`. Leaf: `scaleX(1 − 0.88·leaf) skewY(−8deg·leaf)`. Write transforms with the existing memoised `set()`. Remove any leftover Task 1 placeholders.
- [ ] **Step 4:** Tests → PASS; full `npx playwright test` (note pre-existing failures: a11y contrast, dialogs ×3, menubook Filter, each phone + desktop); `npm run verify` → all `ok`.
- [ ] **Step 5: Commit** `feat(doors): scroll opens the drawn door and passes through to the story`.

### Task 4: Prove it, then ship

- [ ] **Step 1:** In the browser preview, screenshot at 1440×900, 1280×800, 2560×1080 and 375×812: arrival end state (t=0), door half open (t=0.55), pass-through (t=0.85), and the slide-over onto the map. Save to `audit/screens/after/door-drawn-<state>-<w>x<h>.jpg`. Check against the anti-goals: reads as *this* shopfront, no blur/haze/gradient, whole front visible, sign legible on phone.
- [ ] **Step 2:** `npm run perf:budget` → compare with `audit/data/perf-budget-drawn-door-before.txt`; no metric worse (frames gone: transfer should drop by ~13 MB on the scene).
- [ ] **Step 3:** `reviewer` agent on `git diff main...` against the design. Fix real gaps.
- [ ] **Step 4: Commit** screenshots `docs(audit): drawn door screenshots`; finishing-a-development-branch decides push/PR.
