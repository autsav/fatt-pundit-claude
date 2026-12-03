# Home doors: the drawn shopfront that opens onto the map

Date: 2026-12-02 · Status: approved 2026-12-02
Mockups (style samples, not geometry specs: door leaf, bricks, neighbours, ids and framing are new work): `.superpowers/brainstorm/63447-1796247997/content/door-combined.html` (chosen), `door-styles.html` (options)

## Intent

On a laptop the doors scene shows the Covent Garden front cut at the waist, unlit and flat: it does not look
good. The owner chose a **graphic** front: the look of the screenprint poster (style 3: flat colour, gold
trim, slight print offset, lamp light cones, night street) with the arrival of the gold line drawing (style 1:
it draws itself). When you scroll, the **drawn door opens and the camera goes through it onto the story map**.
The whole run from street to story stays illustrated. The photo walk-in clip is retired.

## Goals

- The whole shopfront is always visible, at every screen size (laptop, ultrawide, phone portrait).
- Arrival plays when the scene comes into view, and again each time it comes back from outside the scene (owner, 2026-12-03): gold keylines draw (≈1.6 s) → colour prints in, offset
  settling into register (≈0.8 s) → lamps flicker on, light cones and sign light (≈0.6 s). ≈3 s total.
- Scroll then drives: hold on the front → camera moves in on the door → the door swings open onto warm light →
  camera passes through → the story map slides over (the existing slide-over).
- Crisp vector art at any size; no photo layers, no frame sequence. Page gets lighter.

## Non-goals

- No change to the hero before it or the map after it (beyond the slide-over join already built).
- No new copy. "Come in." and "Skip the story: choose your table" stay, as today.
- Other pages are untouched (branch pages keep their own photo arrivals).

## Anti-goals (fail even if it works)

- Clip-art or generic look: it must read as *this* shopfront (6 Maiden Lane: three brass goosenecks, red
  pilasters with capitals, transom row, glazed left door, the red door with the tall light and letterbox,
  the two first-floor sash windows), traced from `src/assets/images/covent-garden/front/facade-g.webp`.
- Any blur, haze or gradient band (the reason this redesign exists). Light cones are flat, semi-opaque shapes.
- Arrival replaying while you stay inside the scene (front → door → story and back up), or blocking scroll while it plays. (Owner's change, 2026-12-03: it now replays each time the doors re-enter view from outside the scene, above or below, once the doors are fully off screen and the map has covered them; this was previously an anti-goal.)
- A frozen half-drawn state if the visitor scrolls fast: scrolling past the start jumps to the finished front.

## Look (decided)

- **Palette, mapped to the brand tokens** (global.css `@theme`): front red = `--color-tiger-deep` (#93321b)
  with darker panel shade; trim, keylines, lamps = `--color-gold`; glass light = `--color-gold` lifted toward
  `--color-tiger-bright` (flat, no gradient); sky and street = `--color-slate-deep` / `--color-ink-deep`; sign
  letters `--color-paper`. Builder may add at most two scene-local shades (darker red for panels, lighter
  amber for glass) and names them in the component.
- **Detail level** beyond the mockup: brick courses (flat lines), the neighbours' dark doors either side,
  cobbles as a simple flat pattern, window interiors as flat silhouettes (pendant lamps, bar shelves, two
  tables and chairs) one shade darker than the glass, house number "6" on the red door.
- **Sign:** an HTML layer over the fascia inside the camera wrapper (as today), using the existing
  `Namemark` component (with its Devanagari/Chinese marks), plus
  "From Guangdong to Calcutta" and "6 Maiden Ln, Covent Garden" as today; lit = paper colour with a flat
  gold underline, no glow blur.
- **Print offset:** the colour layer starts translated ~6px/4px and settles to 0 (registration), once.

## Framing (decided)

- One SVG, `preserveAspectRatio` meet, centred on the stage; the stage background is the street colour so
  extra width/height is street, never a crop of the front.
- Wide screens: front height ≈ 78% of the stage; neighbours and street extend sideways as drawn art (the SVG
  is authored wider than the front: viewBox ≈ 2.4:1 around a 4:3 front).
- Portrait phones: a taller composition of the same drawing (upper floor with two sash windows and roofline
  above, cobbles below) so the front fills ~90% of the width; same element ids so one script drives both.

## Motion (decided)

- **Arrival** (time-based, each time the doors re-enter view from outside the scene (reset by layout once fully above, or fully covered by the map), never while you stay inside it — when ≥40% of the stage is in view; no
  coupling to the first-visit `Arrival` overlay, which is gone long before the doors are in view): CSS animations triggered
  by a class; keylines use `pathLength="1"` + `stroke-dashoffset`. If the visitor scrolls past scene
  progress 0.1 before it finishes, add the finished class immediately.
- **Scroll** (pinned stage, existing `.doors` height/pin model and Task 1's `layoutTop`-based progress):
  - 0 – 0.2 hold on the whole front.
  - 0.2 – 0.55 camera moves in on the left glazed door (scale + translate of the art group toward the door's
    centre); neighbours leave the frame.
  - 0.4 – 0.7 the door leaf swings open on its hinge (SVG transform: scaleX toward the hinge with a slight
    skewY for perspective), revealing flat warm light (glass colour) in the doorway.
  - 0.7 – 0.85 camera passes through: the doorway's warm colour fills the stage.
  - 0.85 – 1 the existing story opening (`.flood` / `.opening`: "01 Our story · From Guangdong to Calcutta",
    the "Keep scrolling" cue and the `o-route` line that draws into the voyage) plays on that warm field,
    as today. *(Controller's call: keep it, so the route line still hands off into the map; only its
    background changes from the photo bloom to the doorway colour.)*
  - Then the slide-over: the map wrapper rises over the held, dimmed doors (already built, unchanged).
- The arrival-to-scroll gate on image decode / clip readiness goes (no clip). Scene length (`--len`,
  2600–3400px) stays unless tuning in the preview shows a beat feels rushed; the "fast scroll finishes the
  arrival" threshold reads the same scroll progress the scene uses.
- **Camera = the existing `[data-camera]` HTML wrapper**, not an SVG group: it holds the SVG art *and* the
  HTML sign layer, so both move together and the sign keeps today's `cqw` sizing with px floors (no sub-line
  under today's minimum). Keep the names other code and tests rely on: `.stage`, `--bar`, `[data-camera]`,
  `.flood`, `.opening`, `.rail.is-quiet` behaviour, `[data-skip-story]`.
- Easing from the site's existing curves (`--curve-out` etc.); scroll mapping linear between keyframes.
- **Calm** (`prefers-reduced-motion`, `html[data-motion='paused']`, no JS): no pin (height auto), the
  finished, lit front with the door open, no arrival animation. Same rule the scene uses today.

## What goes

- The photo layers and their imports in `Doors.astro` (facade, door, room, reflections, velvet, surround).
- The scroll-scrubbed clip: `src/lib/frame-player.ts`, `src/lib/frame-seq.ts` (move the `Rect` type into
  Doors if still needed), `public/doors/` (13 MB of frames), `scripts/extract-door-frames.mjs` and any other
  frame scripts, the `/doors/*` cache rules in `public/_headers` and `vercel.json`,
  `tests/unit/door-frames.test.ts`, `tests/unit/frame-seq.test.ts`, and the frame-specific cases in
  `tests/e2e/door-scene.spec.ts` (AVIF fetch, frame-0 handoff, gating, rotation switches cut, reverse
  scrub, mid-scene reload of the clip, etc.). Keep and adapt the non-frame cases ("page chrome steps back
  while pinned", "the story opening shows").
- `src/assets/images/covent-garden/front/*`: only Doors imports them; remove all except `facade-g.webp`
  (kept, unimported, as the tracing reference). Everything stays in git history.
- The noscript block and the reduced-motion/calm CSS are rewritten for the drawn front (not tweaked).

## Constraints

- Builds on branch `feat/slide-over` once its review is done (needs Task 1's `layoutTop` and the slide-over
  wrappers); goes on its own branch `feat/drawn-door`.
- SVG inline in `Doors.astro` (or a `DoorsArt.astro` beside it if Doors.astro would pass 500 lines).
  No new dependency; anime.js and CSS only.
- `npm run verify` passes; `npm run perf:budget` not worse than today (expected better: frames gone).
- Header, chapter rail, "page chrome steps back while pinned" behaviour and the skip-story link unchanged.
- Accessibility: art `aria-hidden`; the section keeps its `aria-label`; "Come in." and the skip link stay
  real text; reduced motion honoured.

## Left to the builder

- Exact path data (traced from facade-g.webp), shade values within the palette rule, and timings within
  the ranges above, tuned in the browser preview at 1440×900, 1280×800, 2560×1080 and 375×812.
- How the arrival trigger is wired (IntersectionObserver vs. the scene's existing near/far logic).
- e2e cases replacing the frame ones: arrival replays each time the doors come back into view; no replay while staying in the scene; fast scroll lands on the finished front; door
  opens by scroll progress 0.7; calm shows the static open door; no frame requests (`/doors/`) at all.

## Done when

- At every listed viewport the whole front is visible and the arrival plays (again on each re-entry); scrolling opens the door
  and passes through to the map slide-over.
- No network request to `/doors/`; perf budget not worse; verify and e2e pass (pre-existing failures noted).
- Owner approves screenshots of arrival end state, door half-open and pass-through at desktop and phone.
