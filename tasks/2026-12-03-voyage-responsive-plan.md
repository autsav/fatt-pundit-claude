# Voyage globe: responsive text and layout plan

Scope: the home story globe (`#story`) as shipped on `origin/main` (59a5502).
Files: `src/components/scenes/Voyage.tsx`, `src/components/scenes/voyage/JourneyOverlay.tsx`,
`src/components/scenes/voyage/globe.ts`, the `.voyage-*` rules in `src/styles/global.css`.
Branch: cut from `origin/main` (the globe is not on `perf/lcp-floor`).

## Frame-by-frame findings

Frames are scroll positions through the pinned section: 0.02 = intro/Guangdong,
0.3 = Calcutta, 0.62 = London, 0.97 = Dubai.

| Viewport | Frame | What breaks |
|---|---|---|
| 1891×828 (wide, short) | intro | Intro box ("From Guangdong to Calcutta") sits on the globe's top labels: "London" is drawn under it. Postcard title is 52px against an 828px screen, so it reads as shouting. |
| 1891×828 | Calcutta, London | Scene circle and year badge collide with the chapter rail and its "Our story" pill. The bundle/dish box hugs the bottom edge (bottom 788 of 828). |
| 1891×828 | Dubai | The FATT / PUNDIT split-flap tiles are oversized for the card; the card runs close to the fold. |
| 1280×720 | Calcutta | Postcard crowded: the map picture plus 3 lines of copy, with copy hard against the map. The bundle box is cut off at the bottom edge. The scene circle hides the "Guangdong" globe label and touches the rail. |
| 1280×720 | Dubai | The scene circle covers the "Guangdong" label. The dish box sits on the fold. |
| 1024×768 | Calcutta | **Postcard text overflows the card**: the last line ("yet familiar") spills past the airmail border. The "Calcutta" globe label runs into the ship plate and bridge icon. |
| 768×1024 | intro | The ticket strip hides the "London" label. Otherwise fine. |
| 768×1024 | Calcutta | OK. The map picture takes about a third of the card; the copy fits. |
| 390×844 | intro | The intro box covers the top of the globe (London). Ticket strip is cut on both sides (needs scroll, by design). |
| 390×844 | Calcutta | The bundle box sits over the "Calcutta" and "Guangdong" globe labels. "Dubai" is cut to "bai" at the left edge. **Card copy is clipped by the bottom dock** ("grows up, new, yet familiar" cut). |
| 390×844 | Dubai | The dish box covers the "London" label; the scene circle overlaps it too. "Guangdong" runs off the right edge. |
| 844×390 (phone landscape) | Calcutta | **Broken.** The postcard sheet covers the lower half of the globe and fades into it. The bundle box covers the postmark. Nothing is readable. |

## Root causes

1. **Breakpoints are width-only.** Desktop layout switches at `W >= 1024` (`globe.ts` resize, `lg:` classes, the `.voyage-card` media rule). Height is never considered, so short wide screens (laptops at 720–830px tall, landscape phones) get the tall-screen layout and overflow.
2. **Type scales with `vw` only.** Examples: `.voyage-title` `clamp(34px,4vw,52px)`, body `clamp(15px,1.4vw,18px)`, intro `clamp(24px,3vw,36px)`, FATT/PUNDIT `clamp(18px,2vw,26px)`. On a 1891px-wide, 828px-tall screen everything hits the max while the space shrinks.
3. **Overlays use fixed pixel offsets**: `top-[76px]`, `top-[122px]`, `lg:top-[150px]`, `lg:bottom-10`, `lg:right-[112px]`. None of them know about the chapter rail, the bottom dock, or each other.
4. **The globe ignores the DOM overlays.** Port labels are always drawn to the right of the dot (+13px) at a fixed 15/18px. There is no flip at the screen edge, no check against the intro, bundle or scene boxes, and no check against the landmark plate.
5. **Postcard has no overflow strategy.** `overflow:hidden` plus `max-height:46%` (phones) or `78%` (desktop) just clips the copy, which is the most important text.

## Plan (smallest diff first)

### 1. Size type by the smaller viewport side (CSS only)
Replace `vw` clamps with `min(vw, vh)` so short screens step down:
- `.voyage-title`: `clamp(28px, min(4vw, 6svh), 52px)`
- postcard body (`text` in `Postcard`): `clamp(14px, min(1.4vw, 2.1svh), 18px)`
- intro line: `clamp(20px, min(3vw, 4.4svh), 36px)`
- year badge: `clamp(16px, min(2.2vw, 3.4svh), 30px)`
- FATT/PUNDIT: `clamp(16px, min(2vw, 3svh), 26px)`
- `.voyage-postcard` padding: `clamp(12px, min(2vw, 2.6svh), 24px)`

### 2. Add a short-screen mode (height-aware breakpoints)
- `@media (min-width:1024px) and (max-height:860px)`: card `width:min(400px,32vw)`, `max-height:calc(100% - 120px)`. On the Calcutta card, `.voyage-pic` drops to `aspect-ratio:16/4`. Scene circle `w-[clamp(140px,22svh,220px)]`.
- `@media (max-height:520px) and (orientation:landscape)` (phone landscape): use the desktop arrangement (card left at `min(360px,44vw)`, globe right). Hide `.voyage-pic` and the bundle list (the bundle collapses to its title). Hide the intro's second line. In `globe.ts` `resize()`, use `desk = W >= 1024 || (W > H && H < 520)`.

### 3. Stop the postcard clipping its copy
- Make `.voyage-pic` the flexible item: `flex:1 1 auto; min-height:0; aspect-ratio:auto; object-fit:cover`. Copy keeps its natural height and the picture absorbs the shortfall.
- Phones: card `bottom: calc(var(--dock-h) + env(safe-area-inset-bottom))` is already set. Check `--dock-h` is actually set while pinned; the clipped copy at 390×844 says it isn't.

### 4. Make overlays respect the rail and each other
- Right-side overlays (year, scene, bundle) at `lg`: offset by the rail. Add `--rail-w: 72px` on `.voyage` and use `right: calc(var(--rail-w) + 16px)`. Alternative: hide the chapter rail while the voyage is pinned (`.voyage[data-pinned] ~ .rail`, or a body flag). **Decide.**
- Phones: move the bundle/dish box out of the globe's middle. Dock it as a slim strip directly above the postcard (`bottom: calc(card-top + 8px)`), full width, one line of items. Keep the scene circle top-left at 96px.

### 5. Teach the globe its safe area (`globe.ts`)
- `resize()`: compute the free band from DOM, not constants. `top = ticket.bottom + 8` (or `intro.bottom` during intro). `bottom = card.top` on phones, `H` on desktop. Then `fy = (top + bottom) / 2` and `fit = min(W - card, bottom - top)`. This fixes intro-over-London and dock overlaps at once.
- Port labels:
  - Flip to the left of the dot (`textAlign='right'`, `x - 13`) when `x + measureText(name).width > W - 12`. Clamp at the left edge too (fixes "bai" and "Guangd…").
  - Skip or nudge below when the label box intersects the landmark plate, or any rect in a small `avoid[]` list (scene, bundle, intro) that `JourneyOverlay` publishes on resize and beat change.
  - Font: `Math.round(clamp(14, fit * 0.03, 20))` instead of `W < 640 ? 15 : 18`.

### 6. Verify
- `npm run verify`.
- Browser matrix (same probe as this analysis): 1891×828, 1440×900, 1280×720, 1024×768, 768×1024, 390×844, 360×640, 844×390. At each, check frames 0.02 / 0.3 / 0.62 / 0.97. Pass condition: no DOM overlay rects intersect each other, the rail or the dock; postcard `scrollHeight <= clientHeight`; screenshots show no label under a box or cut at an edge.
- `prefers-reduced-motion` / calm grid: unchanged, spot-check 390 and 1280.

## Order and size
1 → 3 → 2 are CSS only (global.css plus a few class strings): about 30 lines. They fix overflow and the oversized text on most screens.
4 is Tailwind class edits in `JourneyOverlay.tsx`, plus one rail decision.
5 is the only real logic (`globe.ts`, about 40 lines).
One PR, each step its own commit.

## Open decision
- Chapter rail over the pinned globe: offset the overlays (keeps the rail), or hide the rail while pinned (more room)?
