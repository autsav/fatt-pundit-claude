# The Plates → "The Pass": design

Status: approved (2026-12-03)
Component: `src/components/scenes/ThePlates.astro` (rewrite in place; same `id="plates"`, same slot in `src/pages/index.astro`)

## Intent

The current "Twelve plates, passed round" section reads as a catalogue grid. Its neighbours on the home page
(Doors, Voyage, MenuBook, Bar) are immersive scenes. The redesign should feel professional, immersive and creative,
and show the idea the copy already promises: this is a table that eats course by course, sharing everything.

Metaphor: the kitchen pass. Plates arrive under a heat lamp, a paper order ticket ticks them off, the courses
move MOMOS → SMALL PLATES → WOK → GRILL → CURRY → SWEET.

## Goals

- One clear scene: ticket (left), pass with plates (centre), caption (right), course strip (bottom).
- Scrolling moves the table through the meal **one course per step** (user's choice). Short: about 3–4 screens of scroll.
- Ends by handing off to the menus ("Open the menus" → `#menu`).
- Fix today's visual faults: the "01" overlapping the photo corner, dead space top-right, the index list hidden on short screens.

## Non-goals

- No new dishes, copy, prices or photos. Data stays in `dishes.json`; photos via `dishPhoto()`.
- No change to other home sections, the chapter rail or the slide-over system.
- No new dependency.

## Anti-goals (fails even if it "works")

- Scroll hijacking on touch / narrow screens.
- Photos upscaled past their pixels (several are only 640–825px wide) so they look soft.
- Content reachable only by scrolling animation (keyboard, screen-reader, reduced-motion users must get everything).
- A section that feels long after two pinned scenes above it (Doors, Voyage).

## Constraints

- Static Astro scene; at most a small inline `<script>` (pattern: today's rail script). No React island.
- Tokens only (`tokens.css` `--fp-*` roles on `.surface-night`); reuse `fp-` classes (`.fp-section-label`, `.fp-h2`, `.fp-btn`, `.fp-num`). Contrast gate (`scripts/check-contrast.ts`) must pass.
- Motion language per `docs/MOTION.md` / `src/lib/motion-tokens.ts`.
- Sits inside the home slide-over wrapper (`tasks/2026-12-02-section-slide-over-design.md`): the wrapper only translates during its exit range, so a `position: sticky` stage inside it is fine while the section is in view. Must not add its own exit fade.
- Respect `prefers-reduced-motion: reduce` and `html[data-motion='paused']`.
- File stays under 500 lines.
- `npm run verify` passes.

## Approaches considered

| | Approach | Trade-off |
|---|---|---|
| **A (picked)** | **The Pass**: pinned stage, ticket ticks off, plates arrive course by course | Most story and immersion; photos stay at a size they hold; costs scroll length and needs a fallback |
| B | Lazy Susan: top-down turning table | Most memorable, but angled photos crop badly into circles, heaviest JS, weak on mobile |
| C | Course spreads: magazine layout | Most polished and cheapest, but least immersive |

Picked A after seeing mockups with real photos. Pace: one course per step (not one plate per step) to keep length down after Doors and Voyage.

## The design

### Courses (my call: six stops, not five)

The 12 plates don't split cleanly into the five courses shown in the mockup: ribeye and lamb chops are grill, not wok.
Six stops, at most four plates each:

| Stop | Plates |
|---|---|
| MOMOS | 01 kid goat momo |
| SMALL PLATES | 02 popcorn cauliflower, 03 chilli paneer lettuce cups, 04 lollypop chicken, 05 rabbit wontons |
| WOK | 06 Bombay chilly prawns, 07 crunchy pepper crab, 08 shredded chilly venison |
| GRILL | 09 ribeye dry red chilly, 10 lamb chops black bean dust |
| CURRY | 11 Malabar monkfish curry |
| SWEET | 12 Lady Kenny |

The order changes from today's (rabbit wontons moves to 05). Course assignment lives in the component's `PLATES` table, not in `dishes.json` (the data has no course field).

### Wide screens (≥1024px, and tall enough for the stage: min-height 700px)

- **Lead plates (my call):** the signature dish when its photo is ≥760px wide, else the widest photo in the course: MOMOS kid goat, SMALL PLATES popcorn cauliflower (824px), WOK crunchy pepper crab (922px; the signature prawns are only 640px), GRILL ribeye (764px), CURRY monkfish, SWEET Lady Kenny. Lead images of course 1 load eagerly; the rest lazy.
- Section height = header block + 6 steps × ~55vh; inside it a `position: sticky` stage fills the viewport under the header.
- **Heading** sits above the stage as you enter (label "From the pass", H2 "Twelve plates, *passed round*", one-line intro), then scrolls away so the pinned stage has the full screen.
- **Ticket (left, ~24%)**: paper ticket (`.surface-paper` tokens), slight tilt, torn bottom edge. Course headings + 12 numbered lines. Passed plates struck through; current course highlighted. Each line is an `<a href="#plate-NN">` (jump links; also the keyboard path).
- **Pass (centre, ~36%)**: the course's lead plate large (max ~520px rendered width), others smaller beside/below it (up to 3). Warm heat-lamp radial glow above, steel rail line below. On step change: outgoing plates slide left and fade, incoming slide in from the right (motion tokens; ~400–600ms).
- **Caption (right)**: for the lead plate: number + course label, name, description, price, tags (visible abbreviations + sr-only names, as today), "Signature" mark. Supporting plates (user's choice) get name + price plus a short line under their photos: description in small italic and tag abbreviations (sr-only names, as today) and the Signature mark where it applies. Every dish is fully described on screen.
- **Course strip (bottom)**: the six course names; current one in `--fp-label` gold.
- **Final step**: ticket gets a "— SERVICE —" stamp and the "Open the menus" button (`.fp-btn--primary`, `href="#menu"`). **My call:** the SWEET step plus the stamp sit fully still for one step-height *before* the slide-over exit range (`index.astro` ~285, `animation-range: exit`) begins; the menu then slides over a finished ticket.

### Narrow screens (<1024px) or short screens

- No pinning. Heading, then today's sideways swipe strip (scroll-snap, one plate per card). **My call: no sticky ticket bar** (the section is about one card tall on a phone, so it would barely stick and would track sideways swipes). Instead each card carries its course label ("WOK · 07 / 12") and a ticket-styled card opens the strip.
- Fix the number overlap: the plate number sits in the caption row, not over the photo.

### Mechanics (my call: IntersectionObserver over CSS scroll timelines)

- Each step has an invisible marker in the tall section. A small inline script (IntersectionObserver) sets `data-course="n"` on the section; all visual state (ticket strikes, highlighted course, which plates are on the pass, strip highlight) is CSS keyed off that attribute with transitions.
- Why: works in every browser (scroll-timeline support is not universal), keeps state readable by tests, makes reduced-motion trivial (drop transitions), and the narrow ticket bar needs the same "current" value anyway.
- **Ticket links (my call):** each links to its course's step marker (`#plates-wok` etc.), so clicking 07 scrolls to the WOK step and the stage shows that course. The `<li id="plate-NN">` list stays the single accessible source of truth (off-stage plates visually hidden, still readable); with no JS, links fall back to the `<li>` ids.
- Lenis smooth scroll is on the page; jump links must land correctly (use the scroll-to approach other in-page links use).

### Fallback / reduced motion / no JS

- No JS: the section renders as a plain stacked list grouped by course (ticket as a static list of links at the top). Nothing hidden.
- `prefers-reduced-motion` or `data-motion='paused'`: same pinned layout on wide screens but instant swaps, no slide/glow animation.

### Accessibility

- All 12 plates are in the DOM in order as `<li id="plate-NN">` with `<h3>` names; visual "on the pass" state never removes content from the accessibility tree (no `display:none` on off-stage plates for AT; use visual hiding that keeps them readable, or keep the list readable and make the stage `aria-hidden` presentational copy, builder's choice, but one source of truth for screen readers).
- Ticket links have visible focus (`--fp-ring`).
- Image `alt`s unchanged.

## Left to the builder

- Exact step height (target total ~3–4 screens), stage proportions, the supporting-plate arrangement per course size (1, 2, 3, 4).
- Ticket paper texture (CSS only; no new raster asset unless a mask is clearly better).
- Whether the off-stage plates are visually hidden list items or the stage is a presentational duplicate (see Accessibility).

## Verification

- `npm run verify`.
- Browser preview: wide (1440×900, 1280×720), short (1366×650 → falls back), tablet, mobile; reduced motion on; JS off. Screenshots of each course step on wide.
- Keyboard: tab through ticket links → each lands on its plate.
- Perf: `scripts/perf-budget.mjs` no regression (images stay lazy except the first course).
