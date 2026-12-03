# Voyage Globe Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. Per CLAUDE.md the implementer is our `builder` agent and the per-task check is `runner`.

**Goal:** Replace the home voyage's raster chart with an immersive, scroll-driven turning globe: a living world (clouds, lanes, night side, city lights, year counter) carrying the cook's journey (gathered items → Kolkata chilly chicken → Book a table).

**Architecture:** A pure `journey(p, legs)` function maps scroll progress to everything on screen (stop/leg, camera, year, gathered items, scene). A canvas renderer (`createGlobe`) draws the orthographic globe with `d3-geo` from that state each frame. `Voyage.tsx` keeps its pinned section, progress measuring, ticket strip, postcards and calm mode, swaps the pan layer for the canvas, and renders HTML overlays (year, bundle, scene circle, Book a table) from the same state.

**Tech Stack:** Astro 5, React island, `<canvas>` 2D, `d3-geo` (moved from devDependencies to dependencies), `topojson-client` / `world-atlas` at build time only, Vitest, Playwright.

**Spec:** `tasks/2026-12-03-voyage-globe-design.md` (approved 2026-12-03). Previews: `.superpowers/brainstorm/63447-1796247997/content/map-globe.html`, `map-immersive.html` (local, git-ignored; style reference only).

## Global Constraints

- Stop order and route unchanged: Guangdong → Calcutta → London → Dubai (Dubai branches from London via the Mediterranean, Suez, round Arabia).
- Years: Guangdong "Setting sail"; Calcutta "1770s" on arrival → "Early 1900s" (Tangra) later in the stop; London "2019" → "2021"; Dubai "Opening soon"; outro "Today".
- Gathered: Guangdong = wok, cleaver, grandmother's recipes; Calcutta = green chilli, onion, coriander, garam masala; London = the bundle becomes "Kolkata chilly chicken" + "Book a table" → `/book/`; Dubai = "Boarding soon".
- Scenes (existing art, `src/assets/images/story/`): Guangdong `p02-packing.jpg`; Calcutta `p06-spice-market.jpg` then `p07-the-wok.jpg`; London `p10-soho.jpg` then `p11-covent-garden.jpg`; Dubai `p12-dubai.jpg`; outro `p13-your-table.jpg`.
- Postcard copy unchanged (existing `Postcard` component). No text on the `DONT_CLAIM` list (`src/data/story.ts`).
- Look: sea `--color-slate-deep`, land `--color-sand` with fine tiger-deep hatching, coasts/graticule/halo `--color-gold`, route `--color-tiger-deep`, night `--color-night` at ~45%, lights `#f6c47a`, sky `--color-ink-deep` with sparse gold stars. No blur, glow, gradient or haze anywhere; clouds and night are flat, hard-edged, semi-opaque.
- No WebGL, no new library (d3-geo moves dependency category only). No sound.
- Calm (`prefers-reduced-motion`, `html[data-motion='paused']`, no JS): no pin, no canvas, SVG still per stop beside each postcard; motion toggle switches in place.
- Low-end (`navigator.hardwareConcurrency <= 4`): skip clouds and city lights.
- Land data: 50m (clipped to the route region) near ports, 110m far; both lazy; together ≤ 150 KB gzipped.
- `npm run verify` passes; perf budget (mean of 3 runs) not worse than `feat/drawn-door` @ `bd8b13a`.
- e2e only against a fresh build on its own port (`BASE=…`), never the 4321 dev server.

## Review Focus

1. A fast flick across stops must still show the right cumulative state (all items gathered so far, right year) — state is a pure function of `p` → unit test in Task 1.
2. Scrolling back up must un-gather (dish reverts to items, items leave the bundle) — unit test in Task 1, e2e in Task 4.
3. Rotating a phone / resizing mid-journey must keep the globe sharp and the camera on the same stop → e2e in Task 2.
4. Dragging the globe on touch must not block page scroll, and the spin must ease back to the story → e2e in Task 2.
5. Off-screen the globe must not draw (battery) → e2e in Task 2 (frame counter stops at `#tables`).

---

### Task 1: Data and the journey function

**Files:**
- Modify: `scripts/build-world-map.mjs` (new outputs), `package.json` (move `d3-geo` to `dependencies`)
- Create (generated, committed): `public/globe/land-50.json`, `public/globe/land-110.json`, `src/data/globe-route.json`, `public/globe/still-guangdong.svg`, `still-calcutta.svg`, `still-london.svg`, `still-dubai.svg`
- Create: `src/lib/journey.ts`; Test: `tests/unit/journey.test.ts`

**Interfaces — Produces:**
- `src/data/globe-route.json`: `{ legs: [Lon, Lat][][] /* 3 legs, lon/lat, same lanes as today incl. London→Dubai */, ports: Record<'guangdong'|'calcutta'|'london'|'dubai', [number, number]>, cities: [number, number][] /* ~35 major cities for night lights */, lanes: [number, number][][] /* 2–3 faint historic lanes */ }`
- `public/globe/land-*.json`: GeoJSON `FeatureCollection` of land, lon/lat, 50m clipped to lon −30…140 / lat −20…70, coordinates rounded; 110m whole world.
- `src/lib/journey.ts`:
  - `export type StopId = 'guangdong' | 'calcutta' | 'london' | 'dubai'`
  - `export type Item = 'wok' | 'cleaver' | 'recipes' | 'green-chilli' | 'onion' | 'coriander' | 'garam-masala'`
  - `export interface JourneyState { phase: 'intro' | 'hold' | 'sail' | 'outro'; stop: StopId | null; leg: 0 | 1 | 2 | null; f: number; camera: { lon: number; lat: number; zoom: 'near' | 'mid' | 'far' | 'whole'; z: number /* 0 far … 1 near */ }; ship: [number, number] | null; year: string; gathered: Item[]; dish: boolean; book: boolean; boarding: boolean; scene: string | null /* art key */ }`
  - `export const SEGS` (exact): intro 0–0.05; hold guangdong 0.05–0.19; sail 0 0.19–0.26; hold calcutta 0.26–0.42; sail 1 0.42–0.55; hold london 0.55–0.69; sail 2 0.69–0.77; hold dubai 0.77–0.91; outro 0.91–1.
  - `export function journey(p: number, legs: [number, number][][]): JourneyState` (clamps p; interpolates along legs with `d3-geo` `geoInterpolate`/`geoDistance`; `camera.z` = 1 at holds, dips to ~0.2 mid-sail with an ease, 0 in outro; scene keys `packing`, `spice`→`wok` (second half of Calcutta hold), `soho`→`covent-garden`, `dubai`, `table` (outro), `null` while sailing).

- [ ] **Step 1: Write failing tests** `tests/unit/journey.test.ts` (load legs from `src/data/globe-route.json`):
```ts
it('holds at each port', () => { expect(journey(0.12, legs)).toMatchObject({ phase: 'hold', stop: 'guangdong', year: 'Setting sail', scene: 'packing' }); });
it('gathers cumulatively, even on a fast flick', () => { expect(journey(0.6, legs).gathered).toEqual(['wok', 'cleaver', 'recipes', 'green-chilli', 'onion', 'coriander', 'garam-masala']); });
it('years follow the sources', () => { expect(journey(0.28, legs).year).toBe('1770s'); expect(journey(0.40, legs).year).toBe('Early 1900s'); expect(journey(0.57, legs).year).toBe('2019'); expect(journey(0.67, legs).year).toBe('2021'); expect(journey(0.8, legs).year).toBe('Opening soon'); expect(journey(0.95, legs).year).toBe('Today'); });
it('London serves the dish and the booking', () => { expect(journey(0.62, legs)).toMatchObject({ dish: true, book: true }); expect(journey(0.5, legs).dish).toBe(false); });
it('Dubai is boarding', () => { expect(journey(0.84, legs)).toMatchObject({ stop: 'dubai', boarding: true }); });
it('scrolling back un-gathers', () => { expect(journey(0.12, legs).gathered).toEqual(['wok', 'cleaver', 'recipes']); expect(journey(0.04, legs).gathered).toEqual([]); });
it('sails between ports with the ship on the lane', () => { const s = journey(0.225, legs); expect(s.phase).toBe('sail'); expect(s.leg).toBe(0); expect(s.ship).not.toBeNull(); expect(s.camera.z).toBeLessThan(0.6); });
it('clamps', () => { expect(journey(-1, legs)).toEqual(journey(0, legs)); expect(journey(2, legs)).toEqual(journey(1, legs)); });
```
- [ ] **Step 2:** `npx vitest run tests/unit/journey.test.ts` → FAIL (module/data missing).
- [ ] **Step 3:** Extend `build-world-map.mjs` to write the files above (keep its existing outputs unchanged); run `node scripts/build-world-map.mjs`; check gzipped sizes of the two land files sum ≤ 150 KB (report numbers). Stills: orthographic SVG per stop centred on its port, 110m, flat fills in the palette, route drawn to that stop, port roundel, ≤ 40 KB each.
- [ ] **Step 4:** Move `d3-geo` to `dependencies`; implement `journey`. Tests → PASS.
- [ ] **Step 5:** `npm run verify` → all ok. **Commit** `feat(voyage): globe data and the journey function`.

### Task 2: The globe canvas replaces the chart

**Files:**
- Create: `src/components/scenes/voyage/globe.ts`
- Modify: `src/components/scenes/Voyage.tsx` (replace pan layer, sea image, SVG route/ports, ship badge, vignette, sea-note; keep section/pin/progress/ticket/postcards/calm), `src/pages/index.astro` (`voyageArt`: drop `sea`, `seaSet`, mountains and any other key only the chart used; keep `map`, `ship`, stamps; add `stills: Record<StopId, string>`)
- Test: create `tests/e2e/voyage.spec.ts`

**Interfaces:**
- Consumes: `journey`, `JourneyState`, `SEGS`, `globe-route.json`, `public/globe/*`.
- Produces: `export function createGlobe(canvas: HTMLCanvasElement, data: { land110: GeoJSON; land50: GeoJSON | null; route: GlobeRoute; shipImg: HTMLImageElement | null }, opts: { lowEnd: boolean }): { draw(s: JourneyState, now: number): void; spin(dLon: number, dLat: number): void; release(): void; resize(): void; destroy(): void }` — maintains its own eased camera toward `s.camera` plus a user spin offset that eases to 0 after `release()`. Writes `canvas.dataset.frames` (incrementing count) for tests.
- Voyage keeps its `progress()` (layoutTop-based) and feeds `journey(progress(), legs)`; ticket `jump(i)` targets the middle of that stop's hold in `SEGS`.

- [ ] **Step 1: Write failing e2e** (`tests/e2e/voyage.spec.ts`, helper `goStory(page, p)` scrolls the pinned section to progress p, priming with `page.mouse.wheel` like door-scene.spec):
  - `globe paints and each stop shows its postcard`: for p in [0.12, 0.34, 0.62, 0.84] the matching `.voyage-card.is-on` contains Guangdong / Calcutta / London / Dubai; canvas is not blank (sample `getImageData` centre pixel ≠ background).
  - `ticket jumps land on the stop`: click "Jump to London" → London postcard on.
  - `drag spins and eases back`: drag the canvas 200px; `canvas.dataset.spin` (renderer writes rounded user-spin lon) ≠ 0, then within 2 s back to 0; page scroll position unchanged by a horizontal drag.
  - `rotation keeps the stop`: at London, resize 1280×800 → 800×1280; London postcard still on; canvas backing size matches new CSS size × DPR.
  - `off-screen stops drawing`: scroll to `#tables`; `dataset.frames` unchanged over 1 s.
  - `calm: stills, no canvas, no pin`: reduced motion → no `canvas` in `#story`, four `img[src*="/globe/still-"]`, section height = content.
  - `live mode never fetches stills`: no request to `/globe/still-` during a live scroll through.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement the base renderer (sphere, graticule, hatched land 110m far / 50m when `camera.z > 0.6`, gold coasts, halo rings, route ahead dashed / behind solid, port roundels and names, ship using the brand `ship` art oriented along the lane) and mount it; load land JSON with `fetch` when the island hydrates; rAF only while the section intersects the viewport; DPR ≤ 2; ResizeObserver → `resize()`. Pointer drag on the canvas (`touch-action: pan-y`) → `spin`/`release`. Calm/paused/no-JS: render the stills grid (`<img loading="lazy">`) inside the existing calm postcard grid; listen to `fp:motion` and switch in place (use `isPaused()` from `src/lib/motion-tokens.ts`).
- [ ] **Step 4:** Tests → PASS; `npm run verify` → ok. Remove now-unused chart assets only if nothing else imports them (`grep`). **Commit** `feat(voyage): turning globe replaces the chart`.

### Task 3: A living world

**Files:** Modify `src/components/scenes/voyage/globe.ts`; Test: `tests/e2e/voyage.spec.ts`

- [ ] **Step 1: Write failing e2e:** renderer writes `canvas.dataset.layers` (space-separated, only when it changes): expect it to contain `stars clouds lanes night lights landmark` at a hold on a normal device; with `navigator.hardwareConcurrency` overridden to 4 via `addInitScript`, `clouds` and `lights` absent. At Calcutta hold, `landmark` present; while sailing, absent.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement: 6–10 flat cloud bands drifting east (polygons wound for d3's spherical rule — clockwise, or they fill the whole sphere), 2–3 faint dashed historic lanes, night hemisphere centred on the anti-sun with the sun longitude sweeping west across the journey, city lights (flat 3px squares) only on the night side, sparse gold stars with slight parallax, gold line landmarks (pagoda/harbour, Howrah Bridge, Big Ben, Burj Khalifa) popping up over the current stop's port, ship wake. Low-end skips clouds and lights.
- [ ] **Step 4:** Tests → PASS; screenshot a hold and a sail at 1440×900 to the scratchpad and check: no blur/haze, flat shapes, legible names. **Commit** `feat(voyage): the globe comes alive`.

### Task 4: The cook's journey

**Files:**
- Create: `src/components/scenes/voyage/JourneyOverlay.tsx` (year counter, bundle, scene circle, dish card + Book a table, boarding badge)
- Modify: `src/components/scenes/Voyage.tsx` (render overlay from `JourneyState`; mobile layout; calm postcards get each stop's gathered list / dish / Book link via a `still` branch in `Postcard`), `src/pages/index.astro` (`voyageArt.scenes: Record<'packing'|'spice'|'wok'|'soho'|'covent-garden'|'dubai'|'table', string>` via `getImage`, 800 w webp)
- Test: `tests/e2e/voyage.spec.ts`

**Interfaces:** Consumes `JourneyState`. `JourneyOverlay({ s, scenes }: { s: JourneyState; scenes: Record<string, string> })`. Item icons as small inline SVGs (flat, palette), each with a visible text label for screen readers (`<li>` list "In the cook's bundle").

- [ ] **Step 1: Write failing e2e:**
  - `years and items follow the journey`: at p 0.12 year "Setting sail", bundle lists wok, cleaver, grandmother's recipes; at 0.40 year "Early 1900s", bundle has 7 items; scene `img` src contains `p07-the-wok` (hashed name ok: match `the-wok`).
  - `London serves Kolkata chilly chicken`: at 0.62 the dish card reads "Kolkata chilly chicken" and a link "Book a table" has `href="/book/"` and is keyboard-focusable.
  - `scrolling back un-gathers`: 0.62 → 0.12; bundle has 3 items, no dish card.
  - `Dubai boarding, outro your table`: 0.84 shows "Boarding soon"; 0.95 scene src matches `your-table` and year "Today".
  - `intro title`: at p 0.02 the overlay shows "From Guangdong to Calcutta" and "Scroll to set sail"; gone by 0.12.
  - `calm postcards list what's gathered`: reduced motion → Guangdong card lists wok, cleaver, grandmother's recipes; Calcutta card lists green chilli, onion, coriander, garam masala; London card shows "Kolkata chilly chicken" and a "Book a table" link to `/book/`.
  - `phone layout`: 375×812 at 0.34 — postcard is a bottom sheet (its top ≥ 55% of viewport), bundle and year in the top-right quarter, nothing overlaps the ticket strip.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement the overlay: items fly from the port's screen position (renderer exposes `portScreen(stop): [x, y] | null`) into the bundle with a short CSS transition; scene circle opens with `clip-path: circle()` from the port position and closes when sailing; dish card replaces the item row at London; scene images `loading="lazy"` and only mounted for the current/next stop. Reduced motion never reaches this (calm grid).
- [ ] **Step 4:** Tests → PASS; full `npx playwright test` (pre-existing failures: a11y contrast incl. #menu-where, dialogs ×3, menubook Filter); `npm run verify` → ok. **Commit** `feat(voyage): the cook's journey on the globe`.

### Task 5: Prove it

- [ ] **Step 1:** Screenshots at 1440×900, 1280×800, 375×812 for: intro, each of the four holds, one sail, outro → `audit/screens/after/voyage-globe-<state>-<w>x<h>.jpg`. Check against the anti-goals; contrast of overlay text ≥ 4.5:1 on its backgrounds (report numbers).
- [ ] **Step 2:** Perf: `npm run perf:budget` 3× on `bd8b13a` (worktree build) and 3× on HEAD, back to back, `CHROME_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"`, via `npm run`; report mean per metric for `/`; no mean worse beyond the before-runs' own spread.
- [ ] **Step 3: Commit** `docs(audit): voyage globe screenshots and perf`; the controller runs the final review and the finishing skill.
