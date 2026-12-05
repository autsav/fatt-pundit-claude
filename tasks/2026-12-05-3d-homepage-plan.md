# Fresh 3D Homepage Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. Implementers per CLAUDE.md: `builder` for build tasks, `runner` for checks, `reviewer` before each src/ commit.

**Goal:** Replace the homepage with an editorial, seven-beat story page over one persistent three.js canvas whose objects travel between beats, with a complete static fallback.

**Architecture:** The page is plain Astro HTML sections (the beats), fully usable alone; that is the fallback. One React Three Fiber island, mounted only when the device tier allows it, renders a fixed full-viewport canvas behind the sections. Scroll progress (Lenis + GSAP ScrollTrigger) maps to "stations" (camera pose + visible objects); pure-TS helpers decide station interpolation and device tier, and are unit-tested.

**Tech Stack:** Astro 7, React 19 islands, Tailwind 4, TypeScript strict, `three`, `@react-three/fiber`, `@react-three/drei`, `gsap` (ScrollTrigger), `lenis` (installed), `@gltf-transform/cli` (dev), vitest.

**Spec:** `tasks/2026-12-05-3d-homepage-design.md`

## Global Constraints

- Branch `feat/home-3d`, cut from `feat/sweet-pour`.
- All facts (dishes, prices, diet tags, branches, hours, booking) via `src/lib/site-data.ts`; nothing unsourced.
- New look is scoped to the homepage only: a `.surface-home` block in `src/styles/tokens.css` plus homepage-only CSS. Other pages unchanged.
- All text live HTML over the canvas; canvas `aria-hidden="true"`; no words baked into art or textures.
- Fatt and Pundit are never 3D; 2D art = existing `src/assets/images/story/p01–p13` panels.
- Reduced motion, no WebGL, context loss or failed model → canvas not shown; poster frames + HTML give identical content.
- Booking one tap away at every scroll position (existing `data-book` drawer trigger).
- Homepage budget (`/` only): perf ≥ 70, observed LCP ≤ 2500 ms, CLS ≤ 0.05, weight ≤ 6144 KB, jank ≤ 5 %. Other pages keep current budgets.
- Models ≤ 1.5 MB each, ≤ 4 MB total; textures ≤ 2048 px, KTX2; geometry meshopt.
- No AI generation batch runs without quoting credits to the owner and getting an explicit OK in chat.
- Canvas animates only via WebGL; HTML animates only `transform` and `opacity`.
- WCAG 2.2 AA; every new token pair passes `npm run test:contrast`.
- Spec "Restaurant-site principles" 1–8 are binding: no text/overlay over photos, video or the 3D focal subject; essentials (address, today's hours/open now, Menu, Book per London room) on the first screen; HTML menus only, no PDF links; mobile (390 px) checked first; no filler words ("made with love/care", "freshest", "authentic", "crafted", "culinary journey", "elevated"); header nav = plain-text sentence-case labels, normal letter spacing, solid background, never icon-only.

## Review Focus

- **Fast fling / jump to end** (End key, `#book` link): scene must land on the last station, not freeze mid-transition → `stationAt` clamp tests (Task 1).
- **Page restored mid-scroll** (reload, back button): station must match the restored scroll position on first frame → `stationAt` is a pure function of progress, test at arbitrary progress (Task 1); browser check in Task 5.
- **WebGL context lost mid-session** (phone backgrounded): canvas unmounts, posters show, page still works → `nextTier('contextlost')` test (Task 1), wired in Task 5.
- **A model 404s or is slow**: that beat keeps its poster; other beats unaffected → per-beat `ready` flag test (Task 5).
- **Rotate / resize phone**: camera aspect and ScrollTrigger refresh; no layout shift (CLS ≤ 0.05) → browser check at 390↔844 in Task 5, CLS in Task 8.

---

### Task 1: Branch, deps, and the pure 3D helpers

**Files:**
- Create: `src/lib/home3d/stations.ts`, `src/lib/home3d/tier.ts`
- Test: `tests/unit/home3d-stations.test.ts`, `tests/unit/home3d-tier.test.ts`
- Modify: `package.json` (deps)

**Interfaces:**
- Produces:
  - `type BeatId = 'wok' | 'guangdong' | 'tangra' | 'cuisine' | 'voyage' | 'rooms' | 'book'`
  - `const BEAT_IDS: readonly BeatId[]` (that order)
  - `type Pose = { position: [number, number, number]; target: [number, number, number]; fov: number }`
  - `type Station = { id: BeatId; pose: Pose }`
  - `stationAt(progress: number, stations: Station[]): { from: Station; to: Station; t: number }` — progress 0..1 over the whole page; clamps outside range; `t` eased 0..1 within the segment.
  - `lerpPose(a: Pose, b: Pose, t: number): Pose`
  - `type Tier = 'off' | 'low' | 'high'`
  - `pickTier(env: { webgl: boolean; reducedMotion: boolean; dpr: number; cores: number; coarsePointer: boolean }): Tier`
  - `nextTier(current: Tier, event: 'slowframes' | 'contextlost'): Tier`

- [ ] **Step 1:** `git switch -c feat/home-3d feat/sweet-pour`; `npm i three @react-three/fiber @react-three/drei gsap` and `npm i -D @types/three @gltf-transform/cli`.
- [ ] **Step 2: Write failing tests**

```ts
// home3d-stations.test.ts
const S = BEAT_IDS.map((id, i) => ({ id, pose: { position: [i, 0, 0], target: [0, 0, 0], fov: 40 } }));
it('starts on the first station', () => expect(stationAt(0, S)).toMatchObject({ from: S[0], t: 0 }));
it('clamps past the end to the last station', () => { const r = stationAt(1.7, S); expect(r.to).toBe(S[6]); expect(r.t).toBe(1); });
it('clamps below zero', () => expect(stationAt(-0.3, S)).toMatchObject({ from: S[0], t: 0 }));
it('is pure for any restored position', () => expect(stationAt(0.4321, S)).toEqual(stationAt(0.4321, S)));
it('lerps halfway', () => expect(lerpPose(S[0].pose, S[2].pose, 0.5).position).toEqual([1, 0, 0]));
// home3d-tier.test.ts
const base = { webgl: true, reducedMotion: false, dpr: 2, cores: 8, coarsePointer: false };
it('off without webgl', () => expect(pickTier({ ...base, webgl: false })).toBe('off'));
it('off with reduced motion', () => expect(pickTier({ ...base, reducedMotion: true })).toBe('off'));
it('low on phones', () => expect(pickTier({ ...base, coarsePointer: true })).toBe('low'));
it('low on <= 4 cores', () => expect(pickTier({ ...base, cores: 4 })).toBe('low'));
it('high on desktop', () => expect(pickTier(base)).toBe('high'));
it('slow frames step down', () => { expect(nextTier('high', 'slowframes')).toBe('low'); expect(nextTier('low', 'slowframes')).toBe('off'); });
it('context loss turns it off', () => expect(nextTier('high', 'contextlost')).toBe('off'));
```

- [ ] **Step 3:** `npx vitest run tests/unit/home3d-*` → FAIL (modules missing).
- [ ] **Step 4:** Implement both files. Easing in `stationAt`: smoothstep `t*t*(3-2*t)`.
- [ ] **Step 5:** `npx vitest run tests/unit/home3d-*` → PASS. `npm run verify` → passes.
- [ ] **Step 6:** Commit `feat(home3d): station and tier helpers; three/r3f/gsap deps`.

### Task 2: Homepage look (scoped tokens + display face)

**Files:**
- Modify: `src/styles/tokens.css` (new `.surface-home` block), `src/styles/global.css` (font face, homepage-only)
- Create: `src/styles/home3d.css` (display type scale, colour-block section classes `.home-block--<beatId>`)

**Interfaces:**
- Produces: `.surface-home` semantic `--fp-*` roles; classes `.home-display` (giant condensed headline), `.home-block--{wok|guangdong|tangra|cuisine|voyage|rooms|book}` (background + text roles per beat), `.home-label` (nav/labels: sentence case, `letter-spacing: normal`, readable body face — never spaced uppercase).
- Tone target (spec principle 1): Indo-Chinese, Tangra street-wok energy, warm and playful — readable in one second.

- [ ] **Step 1:** Run the `impeccable` skill in design mode against the spec's references (Ballena, Smala, Nkora, SíSí) to choose: one bold condensed display face (self-hosted, licence noted) and an expanded palette grown from B3 tiger/gold/sand/slate/ink, one colour per beat.
- [ ] **Step 2:** Add tokens and classes. No raw hex outside the token block.
- [ ] **Step 3:** `npm run test:contrast` → every `surface-home` pair passes.
- [ ] **Step 4:** Add to `docs/CLIENT-INPUTS.md`: rebrand look sign-off + display font web licence.
- [ ] **Step 5:** Commit `feat(home3d): scoped homepage tokens and display face`.

### Task 3: Beat content model

**Files:**
- Create: `src/lib/home3d/beats.ts`
- Test: `tests/unit/home3d-beats.test.ts`

**Interfaces:**
- Consumes: `BeatId`, `BEAT_IDS` (Task 1); `getBranches`, `dish`, `priceOf`, `groupRules`, `onlineSummary` (site-data).
- Produces: `getHomeBeats(): Promise<HomeBeats>` where
  `HomeBeats = { cuisine: { dishes: Dish[]; drinks: Dish[]; dessert: Dish }; rooms: Branch[]; dubai: Branch; book: { groupNote: string } }`.
  Constants `CUISINE_DISH_IDS` (3 ids), `DRINK_IDS` (reuse the four in current `index.astro`), `DESSERT_ID = 'sizzling-brownie'`.

- [ ] **Step 1: Failing tests**: every id in `CUISINE_DISH_IDS`, `DRINK_IDS`, `DESSERT_ID` resolves via `dish()`; `rooms` ids are exactly `['soho','covent-garden']`; `dubai.id === 'dubai'`; `groupNote === onlineSummary(branches)`-derived text (no literal copy in the lib).
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement. Pick the 3 cuisine dishes from `dishes.json` signature items that have photos in `src/assets/images/dishes/`.
- [ ] **Step 4:** Run → PASS; `npm run verify` passes (validate:data unchanged).
- [ ] **Step 5:** Commit `feat(home3d): beat content model from site data`.

### Task 4: Editorial homepage without 3D (this is also the fallback)

**Files:**
- Create: `src/components/home3d/Beat.astro` (section shell: `id`, `data-beat`, colour block, poster slot), `src/components/home3d/BeatWok.astro`, `BeatGuangdong.astro`, `BeatTangra.astro`, `BeatCuisine.astro`, `BeatVoyage.astro`, `BeatRooms.astro`, `BeatBook.astro`, `src/components/home3d/BookFab.astro` (persistent Book button using `data-book`)
- Modify: `src/pages/index.astro` (replace the ten scenes with the seven beats inside `.surface-home`)
- Test: `tests/unit/home3d-page.test.ts` (reads `dist/index.html` after build)

**Interfaces:**
- Consumes: `getHomeBeats()` (Task 3), `.home-block--*` (Task 2), `BEAT_IDS`.
- Produces: DOM contract for Task 5: each beat is `<section id="{beatId}" data-beat="{beatId}">` containing `<img data-poster>` (placeholder story/dish image until Task 7); the page has `#home3d-root` as first child of `<main>`.

- [ ] **Step 1: Failing test**: built `dist/index.html` has 7 `section[data-beat]` in `BEAT_IDS` order; each has an `<h2>`; the `wok` beat contains an essentials strip `[data-essentials]` with, for Soho and Covent Garden, the address, today's-hours/open-now hook, a link to `/<branch>/menu/` and a `[data-book]` control, plus a Dubai waiting-list link; no `href` ending in `.pdf` anywhere; none of the banned filler words (spec principle 7) appear in page text; at least one `[data-book]` outside any beat (the FAB); prices for each cuisine dish appear as rendered by `priceOf`; no `HomeHero|Doors|SweetPour` markers remain.
- [ ] **Step 2:** `npm run build && npx vitest run tests/unit/home3d-page.test.ts` → FAIL.
- [ ] **Step 3:** Build the beats per the spec's "The page" section and "Restaurant-site principles" (hero shows a real dish photo beside the 3D wok slot; text only on solid colour blocks, never over a photo; essentials strip on the first screen at 390 px; header labels plain sentence case): huge display type, Smala-style stacked words in cuisine (drinks + dessert folded in), room photos in rooms, group note in book, Dubai waiting list via existing `listCta`. Story panels for Fatt (Guangdong) and Pundit (Tangra). HTML motion: CSS scroll-driven `animation-timeline: view()` reveals on `opacity/transform`, disabled under reduced motion.
- [ ] **Step 4:** Test → PASS; `npm run verify` passes.
- [ ] **Step 5:** Browser preview at 390 first, then 1440: reads as a finished editorial page; essentials strip fully visible without scrolling at 390×844; no text over any photo; keyboard path reaches every Book control; screenshot.
- [ ] **Step 6:** reviewer on diff; commit `feat(home3d): editorial seven-beat homepage`.

> **Revision 2 (owner, 2026-12-05):** strict B3 brand, vintage stamp/engraving look, no three.js, full-screen scroll-driven parallax, AI-animated food & drinks hero video. Tasks 1–4 are done; Tasks 5–8 below replace the old 3D tasks. Spec: section "REVISION 2". Global Constraints about canvas/WebGL/models/AI 3D no longer apply; budgets in Task 8.

### Task 5: Strict B3 look + Task 4 review fixes

**Files:** Modify `src/styles/tokens.css`, `src/styles/home3d.css`, `src/styles/global.css`, `src/components/home3d/*`, `src/components/site/SiteHeader.astro`, `src/pages/index.astro`, `docs/CLIENT-INPUTS.md` (withdraw #63/#64), `package.json` (remove `three`, `@react-three/fiber`, `@react-three/drei`, `@types/three`, `@gltf-transform/cli`, `@fontsource-variable/bricolage-grotesque`). Delete `src/lib/home3d/stations.ts` 3D pose code that nothing uses (keep `BeatId`/`BEAT_IDS` — rename file to `src/lib/home3d/beat-ids.ts` and update imports/tests); keep `tier.ts` only if Task 7 uses it for motion gating.

**Interfaces:** Produces `.home-block--*` mapped only to the five B3 colours + existing derived tones; `.home-display` = American Typewriter Bold caps (guidelines p.21 title style, tracking 0.1em); `.home-label` unchanged (sentence case, normal tracking).

- [ ] **Step 1: Failing test** (`tests/unit/home3d-page.test.ts`): built `dist/index.html` + homepage CSS contain no `Bricolage`; every hex in the `.surface-home`/`.home-block--*` token blocks is one of tiger/gold/ink/slate/sand or an existing derived token already defined in `tokens.css` before this branch; hero lede and rooms intro text equal strings built from `rooms`/`dubai` data (review finding: no literal branch facts).
- [ ] **Step 2:** Implement. Fold in the Task 4 review fixes: branch facts built from data (BeatWok lede, BeatRooms intro); hero dish looked up by id (throw if missing); `scroll-padding-bottom` for the FAB; skip link targets `#wok` essentials; `[data-index]` dialog not rendered when `home`; open-now painter moved to `index.astro`; voyage lines taken from `src/data/story.ts` captions.
- [ ] **Step 3:** `npm run verify` (Node 24) green; contrast passes.
- [ ] **Step 4:** Commit `refactor(home3d): strict B3 look; drop 3D deps; review fixes`.

### Task 6: AI-animated food & drinks hero video

**Files:** Create `scripts/make-hero-video.mjs` (ffmpeg edit + encode), `src/data/hero-video.json` (manifest: `{ clips: { id, sourcePhoto, tool, prompt, generatedAt, seconds }[], edit: { order, totalSeconds } }`), outputs `public/video/hero-1080.mp4` (H.264, ≤ 4 MB), `public/video/hero-720.mp4` (≤ 2 MB), `public/video/hero.webm` (VP9), `src/assets/images/home3d/hero-poster.jpg` (first frame). Modify `scripts/validate-data.mjs` (manifest files exist).

- [ ] **Step 1:** Pick 8–10 strongest stills (mix of dishes and drinks, all real menu items in `dishes.json`/drinks data) from `assets/images/`, `assets/images/drinks/`, `src/assets/images/dishes/`; list them with the motion wanted per clip (steam, sizzle, pour, chopsticks lift). No people's faces, no text in frame, no invented dishes.
- [ ] **Step 2:** Get the media tool's credit quote for image-to-video on that batch (5 s clips). **Show the owner the cost and wait for an explicit OK in chat.**
- [ ] **Step 3:** Generate; review each clip (food looks real and appetising, no warping/artefacts, matches the actual dish). Reject → regenerate once (new quote) or drop the clip.
- [ ] **Step 4:** `node scripts/make-hero-video.mjs`: trim, order, 0.5 s cross-dissolves, warm grade toward B3 tiger/gold, light paper grain, seamless loop point, no audio track; encode the three files + poster; fail if size limits exceeded.
- [ ] **Step 5:** Commit `feat(home3d): AI-animated food and drinks hero video`.

### Task 7: Full-screen scroll-driven parallax scenes

**Files:** Create `src/components/home3d/ParallaxScene.astro` (full-viewport pinned scene shell: layers with `data-depth`), `src/components/home3d/scenes/{Hero,Stamps,Route,Cuisine,Rooms,Book}.astro`, `src/lib/home3d/parallax.ts` (pure: `layerOffset(progress: number, depth: number, travel: number): { x: number; y: number; scale: number; opacity: number }`), `src/components/home3d/parallax-runtime.ts` (GSAP ScrollTrigger + Lenis wiring; reads `data-depth`, applies `layerOffset`), test `tests/unit/home3d-parallax.test.ts`. Modify `src/pages/index.astro` (six scenes per spec "Page, revised"; merges old beats: guangdong+tangra+voyage → Stamps + Route).

**Interfaces:** `layerOffset` pure; depth 0 = static, 1 = full travel; clamps progress to 0..1; `opacity` from fade ranges passed in `data-fade="in,out"`. Runtime disabled when `prefers-reduced-motion` or `html[data-motion=paused]` → static layout.

- [ ] **Step 1: Failing tests:** `layerOffset(0,·)` and `(1,·)` endpoints; depth 0 never moves; progress clamped; monotonic in progress. Page test: six `section[data-scene]` in order; hero has `<video muted playsinline loop autoplay poster>` with mp4+webm sources, `aria-label`, and a pause/play button; hero band has namemark, the "what it is" line, per-room open-now hook, Menu, Book; no text element overlaps the video box (band is a sibling, not a child of the video wrapper).
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement scenes with brand art only (stamps, tiger heads, map/ship/mountains/compass, greaseproof, frame, story panels, food photos). Route scene: pinned; ship moves along the existing route path from `src/data/world-route.json`. Video: autoplay muted, pauses when off-screen and under reduced motion (poster + play control). **Step 4:** Tests PASS; `npm run verify` green.
- [ ] **Step 5:** Browser at 390×844 first, then 1440×900: first screen says what Fatt Pundit is; video uncovered; every scene moves smoothly (no jank), no horizontal scroll at 320–1440; reduced motion = complete static page; keyboard reaches every Book. Screenshots to the owner.
- [ ] **Step 6:** Commit `feat(home3d): full-screen parallax scenes and video hero`.

### Task 8: Homepage performance budget

**Files:** Modify `scripts/perf-budget.mjs`: `BUDGETS['/'] = { perf: 75, lcpMs: 2500, tbtMs: 300, cls: 0.05, weightKB: 4096, jankPct: 3 }` (video streams, counted at first 4 MB), default unchanged.

- [ ] **Step 1:** Implement `budgetFor(page)`. **Step 2:** `npm run build && npx astro preview`; `PAGES=/,/soho/ npm run perf:budget` → both pass their budgets (poster image is LCP; 720p video on phones via `<source media>`). **Step 3:** Commit `chore(perf): homepage budget for video and parallax`.

### Task 9: Cleanup

**Files:**
- Delete: homepage-only scene components no longer imported anywhere (`grep -r` each of `HomeHero Arrival Voyage Doors BoardingPasses MenuBook ThePlates RoomContactSheet BarAfterDark SweetPour` across `src/`; delete only those with zero importers), their now-unused tests and assets.
- Modify: `src/components/site/ChapterRail.astro` (restyle to the six scenes or remove from homepage if redundant with FAB + header), `docs/HANDOVER.md` (how to regenerate the hero video, add a parallax layer, budgets), `.claude/skills/site-map` (add `components/home3d/`, `lib/home3d/`).

- [ ] **Step 1:** Remove/restyle as above. **Step 2:** `npm run verify` passes; no orphan imports (`astro check` clean).
- [ ] **Step 3:** Commit `chore(home3d): remove retired homepage scenes`.

### Task 10: Final verification

- [ ] **Step 1:** `npm run verify` → all pass.
- [ ] **Step 2:** `npm run build && npx astro preview`; `PAGES=/,/soho/,/covent-garden/,/dubai/ npm run perf:budget` → all pass their budgets. `npm run test:smoke` → booking passes.
- [ ] **Step 3:** Browser at 1440 and 390: full scroll, reduced motion, WebGL disabled, keyboard-only (every Book reachable, focus visible), screenshots for the owner.
- [ ] **Step 4:** reviewer on the full branch diff; fix real gaps.
- [ ] **Step 5:** Hand to `superpowers:finishing-a-development-branch`.
