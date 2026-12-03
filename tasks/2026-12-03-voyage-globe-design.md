# Home voyage: an immersive turning globe ("C on B")

Date: 2026-12-03 · Status: draft, awaiting approval
Branch: `feat/voyage-globe` (cut from `feat/drawn-door`, which carries #27 slide-over, #28 drawn door, #29 LCP)
Previews (throwaway, local): `.superpowers/brainstorm/63447-1796247997/content/map-globe.html`, `map-immersive.html`

## Intent

The home page's story map (`src/components/scenes/Voyage.tsx`) is a raster chart (sand land, ink sea, heavy gold
contour rings) that goes soft and busy when the camera zooms. The owner wants it high-quality, cinematic and
immersive, with a strong user experience. After seeing options they chose a **turning globe** that combines:

- **B · a living world:** the globe seen from orbit, but alive — drifting cloud bands, faint historic sea lanes,
  a hard-edged night side sweeping across with city lights, and a year counter.
- **C · the cook's journey (the story spine):** at each port the cook gathers what makes the food, carried in a
  bundle in the corner; each stop opens a small scene of that moment; the journey ends at the table with
  Book a table.

It must sit with the new drawn door and the slide-over: flat poster colour, gold keylines, no blur, glow or haze.

## The journey (content, all true to the site's own story and sources)

Order and route stay as today: Guangdong → Calcutta → London → Dubai (Dubai branches from London through the
Mediterranean, Suez and round Arabia). Sea lanes from `scripts/build-world-map.mjs`.

| Stop | Year counter | Gathered (into the bundle) | Scene that opens (existing story art) | Postcard (existing copy) |
|---|---|---|---|---|
| Guangdong | — ("Setting sail") | wok, cleaver, grandmother's recipes | `story/p02-packing.jpg` | Stop 1 of 4 |
| Calcutta | 1770s on arrival → early 1900s (Tangra) during the stop | green chilli, onion, coriander, garam masala | `story/p06-spice-market.jpg` → `p07-the-wok.jpg` | Stop 2 of 4 |
| London | 2019 · 2021 | the bundle becomes **Kolkata chilly chicken** (the menu's own name, dishes.json) | `story/p10-soho.jpg` / `p11-covent-garden.jpg` | Stop 3 of 4 + **Book a table** → `/book/` |
| Dubai | opening soon | — ("Boarding soon") | `story/p12-dubai.jpg` | Stop 4 of 4 |

*(Controller's calls: "1770s" is when settlers reached Bengal (story.ts), so it belongs to the Calcutta arrival,
not the Guangdong departure; the dish uses the menu's exact name; Book a table goes to `/book/`, the site's main
booking page, like the hero's button.)*

**Before the first stop:** the globe turns slowly with the title ("From Guangdong to Calcutta") and "Scroll to set
sail". **After Dubai (the last ~6%):** the camera pulls back to the whole globe with the full route lit, and the
closing scene is `story/p13-your-table.jpg`. *(Controller's call.)*

Sources: years and Calcutta ingredients come from `src/data/story.ts` truth notes (Telegraph India, Scroll.in,
Mint); the Guangdong items are the story's own caption ("a wok, a cleaver and his grandmother's recipes").
No new historical claims; nothing on the `DONT_CLAIM` list; no exact year before 2019 beyond "1770s" and
"early 1900s".

## Goals

- A real orthographic globe (not a flat map) that turns under you as you scroll; the camera pulls back over open
  sea and moves in at each port, pausing at every stop.
- A small junk (orange sails, as in the story art) sails the lanes with a wake; the route turns solid red behind
  it; the way ahead is a faint dashed line.
- Living world: 6–10 flat cloud bands drifting, 2–3 faint historic lanes, flat hard-edged night hemisphere
  sweeping west with the voyage, city lights (flat dots) on the night side, a year counter.
- Cook's journey: items fly from the port into a bundle (bottom-right on desktop, top-right on phones) at each
  stop; at London the bundle becomes Chilly Chicken with a Book a table button.
- Each stop: a gold line landmark pops up (pagoda/harbour, Howrah Bridge, Big Ben, Burj Khalifa) and the
  existing story art opens in a circle from the port, then closes as you sail on.
- Ticket strip jumps to any stop (as today); drag to spin the globe, which eases back to the story on release.
- Long holds at each stop (as Voyage's `SEGS` already does), so a resting scroll lands on a port, not mid-sea.
  *(Controller's call: no CSS scroll-snap — the story page's snap is phone-only, global to `:root`, and would
  change how smooth-scroll paces the home page; holds give the same feel without it.)*

## Non-goals

- Sound (B's optional soundscape): not in v1. Can be added later behind a toggle.
- Changing the postcard copy, the stop order, the route, or the story page.
- WebGL / three.js / any new runtime dependency.

## Anti-goals (fail even if it works)

- Blur, glow, gradient bands or haze anywhere (clouds and night are flat, semi-opaque shapes with hard edges).
- Scroll-jacking: scroll speed stays native; settling is gentle and never traps the visitor.
- A heavier or slower home page: no worse perf budget than `feat/drawn-door` (mean of 3 runs), no new jank.
- Invented history: every year and ingredient on screen traces to `src/data/story.ts`.
- Motion for people who asked for less: reduced motion / paused motion get still frames, not a toned-down
  animation.

## How it works (decided)

- **Rendering:** one `<canvas>` with `d3-geo` (`geoOrthographic`, already a dependency) — fast enough per frame,
  crisp at any size, no new library. SVG rejected (too many paths re-projected per frame); WebGL rejected
  (weight, new dependency, harder fallback).
- **Data:** extend `scripts/build-world-map.mjs` to also write lon/lat land files — Natural Earth 50m simplified
  (the lanes are hand-placed on the 50m coast and thread Malacca, Suez and the Thames) for port close-ups, and
  110m for the far view — plus the lon/lat lanes for all three legs; loaded only when the voyage is about to
  come into view (same `client:visible` rootMargin as today). *(Controller's call.)*
- **Still frames for calm and no-JS:** the same build script writes four small SVG globe stills (one per stop,
  110m, flat fills) that the calm/no-JS postcard grid shows with `loading="lazy"`; they are never fetched in
  live mode. *(Controller's call: vector, cheap, and no-JS gets a globe too.)*
- **Scene art:** `index.astro` optimises the story JPGs with `getImage` (as it does for today's voyage art) and
  passes them through `art`; each scene image loads lazily when its stop is near. *(Controller's call.)*
- **Overlays stay HTML:** postcards, ticket strip, year counter, bundle, Book a table, scene circles — real text,
  keyboard reachable, readable by screen readers. The canvas is `aria-hidden`.
- **Scroll model:** keep Voyage's pinned section, progress and `layoutTop`-based measuring; replace the pan
  layer and raster chart with the globe; a pure `journey(p)` function (unit-tested) maps progress to
  `{ stop | leg+fraction, camera, zoom, year, gathered }`.
- **Look:** palette tokens — sea `--color-slate-deep`, land `--color-sand` with fine tiger-deep hatching,
  coasts/graticule/halo rings `--color-gold`, route `--color-tiger-deep`, night `--color-night` at ~45%,
  lights `#f6c47a` (the door's amber), sky `--color-ink-deep` with sparse gold stars.
- **Calm (reduced motion, `data-motion='paused'`, no JS):** no animation; each stop shows its SVG still beside
  its postcard; gathered items listed in the postcard; no pin. New work: Voyage today checks only `isCalm()`
  (reduced motion); add `isPaused()` / `fp:motion` and switch in place, as the doors do.
- **Performance:** draw only while the section is in view; DPR capped at 2; 110m when far, 50m near ports;
  skip clouds and city lights on low-end devices (`navigator.hardwareConcurrency <= 4`).

## Layout

- Desktop: globe centred slightly right, postcard bottom-left (as today), bundle bottom-right, year counter
  top-right, ticket strip top-centre.
- Phone: globe fills the top ~60%, postcard as a bottom sheet, bundle and year top-right, ticket strip scrolls.

## Left to the builder

- Exact cloud/lane shapes, landmark line art, ship drawing, timings and easing within the beats.
- Scene circle sizes and positions per viewport.

## Done when

- Scrolling the voyage at 1440×900, 1280×800 and 375×812 shows all four stops with their landmark, scene,
  postcard, year and gathered items; London shows Chilly Chicken + Book a table; Dubai shows Boarding soon.
- Calm and no-JS show still frames + postcards. Ticket jumps and drag-to-spin work. `npm run verify` and e2e pass.
- Perf budget (mean of 3) not worse than `feat/drawn-door`; owner approves screenshots of each stop.
