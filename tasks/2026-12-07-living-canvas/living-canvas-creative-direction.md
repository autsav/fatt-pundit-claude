# The Living Canvas: creative direction (concept 4)

Status: **direction approved by client, 7 Dec 2026.** The open questions in §7 are still open. Nothing in `src/` changes in this phase.
Inputs:
- `green-rebel-reference-audit.md`: the layering and motion language.
- Hoppers: the practical hospitality pattern.
- `design-systems/fatt-pundit/DESIGN.md` plus `src/styles/global.css:7-57`: the brand rules as encoded from the B3 Designers guidelines (Aug 2026).
- The current homepage: Hero, Stamps, Route, Cuisine, Rooms, Book (`src/pages/index.astro`).

> **Limit, stated up front.** The B3 guidelines PDF is **not in the repo** (`docs/brief-02.md:3`). This concept uses the guideline rules already encoded in code: palette, the American Typewriter and Lora type, the namemark, tiger and stamp artwork. It does not use the full PDF. A full read is open question Q1.

## 1. The idea in one line
**The homepage is a hand-made wall collage that comes alive as you scroll.** Fatt Pundit's own printed objects are cut out and pinned at three depths over sand, paper and night grounds:
- the tigers;
- the passport stamps;
- the Tangra mountains;
- the ship;
- the greaseproof paper;
- the namemark.

When still, it is a finished composition, like a poster or a restaurant wall. In motion, the layers drift apart like paper held at different distances from your eye.

## 2. Why this, and how it differs from Green Rebel

| | Green Rebel | The Living Canvas |
|---|---|---|
| Objects | Photographed vegetables | Fatt Pundit's own **printed brand objects** plus the real dishes |
| Ground | Kraft and wood photos | Brand surfaces: `sand`, `paper`, `night`, and the greaseproof textures we own |
| Type | Bebas, uppercase | American Typewriter Bold caps for display; Lora Medium Italic for the one "spoken" line |
| Depth | Layout-property tweens, desktop only | Transform-only, three speed bands (0.2× / 0.5× / 1×), capped at 40px (80px at the door); designed to look complete when static |
| Story | Generic "real food" slogans | One journey: **Tangra (Calcutta's Hakka Chinatown) → London → Dubai** |
| Booking | Catering CTA repeated | The Hoppers rule: today's hours and **Book {branch}** visible on Home; one primary button per view |

## 3. Art direction rules
1. **One light.**
   - Every cut-out is lit from the top left.
   - Contact shadows are baked into the asset; CSS adds only `--lift-2` hard offsets on paper sheets.
2. **Objects break edges.** In every chapter at least one object crosses a sheet edge or a chapter seam. This replaces fades.
3. **Three depths, no more:**
   - Background (0.2×): grounds, map, mountains.
   - Mid (0.5×): stamps, tigers, the ship, steam, dishes.
   - Foreground (1×): text and Book. **The foreground never moves.**
4. **One counter-drift per chapter.** One object moves against the scroll, like Green Rebel's rising carrot; never more.
5. **Colour:** only brand tokens (`ink`, `night`, `tiger`, `gold`, `sand`, `paper`, `slate` and their approved shades). Tiger orange is a fill, never text on light.
6. **No generic image cards.** Photos sit inside the collage as pinned prints (`--shadow-photo`, `--radius-object`), not as grid cards.
7. **No 3D tech.** Depth comes from layering. WebGL stays out of this concept.

## 4. Homepage chapters: storyboard, composition, responsive

The current chapter order is kept; we restyle and recompose, not restructure.

### Ch 1. Arrival (Hero)
- **Static layout:**
  - The hero film full-bleed, with its poster as the LCP image.
  - A warm night scrim at about 0.45 (to be measured; see Q5).
  - The namemark artwork centred.
  - One h1 line in display caps.
  - Book + Menus, the Hoppers pattern.
  - A slim "today" strip: each room's open-now status and hours.
- **Collage layer:** the two tiger-head cut-outs (`tiger-head-left/right.png`) sit at the bottom corners on the mid band, half off-screen, like paper tigers peeking in.
- **Motion:**
  - The tigers drift outward at 0.5× as you scroll (max 40px).
  - The film stays still.
  - The header turns to glass within 5–10% of the viewport (already built).
- **Phone:**
  - Tigers shrink to about 28vw, one per corner.
  - The today strip becomes the dock.
  - No drift above 30px.

### Ch 2. The stamps (Stamps)
> **Superseded 7 Dec 2026.** The client dropped the passport idea and picked **"The wrap"** (canvas artboard C):
> - a greaseproof-gold ground;
> - the Fatt and Pundit logo stamps on square, unrotated paper labels;
> - the Canton and Calcutta luggage tags tilted, one counter-drifting.
>
> The build spec is plan Task 3. The original text follows for the record.
- **Static layout:** a `paper` sheet set at a slight angle on `night`. The three city stamps (Calcutta, London, Dubai) are pressed onto it in gold and orange, with a Lora line: *"Three rooms, one passport."*
- **Motion:**
  - Stamps land once each with `--curve-stamp` (460ms).
  - The sheet sits on the background band at 0.2×.
  - One stamp counter-drifts.
- **Phone:** the stamps stack diagonally down the sheet; still complete without motion.

### Ch 3. The route (Route: map plus the history gallery)
> **Superseded 7 Dec 2026.** The client picked **"Four dates"** (canvas artboard E):
> - a deep ink ground;
> - the title, the existing "Weeks at sea, sailing for India." caption and "Read our story" on the left;
> - a thin gold timeline with the four real dated stops on the right; the 1924 dot is tiger orange.
>
> No map, ship or paintings. The build spec is plan Task 4. The original text follows for the record.
- **Static layout:**
  - The raised-relief map (`map.webp`) as the ground.
  - The ship cut-out (`ship.png`) and the compass on the mid band.
  - The dark gallery with the gold timeline follows, as shipped in PR 49.
- **Motion:**
  - The ship crosses the route on a scroll-linked transform, translateX only.
  - Mountains (`mountains-b/c.png`) part at 0.2× and 0.5×.
- **Phone:**
  - The map crops to the Bay of Bengal → London leg.
  - The ship moves 30px at most; the timeline becomes vertical.

### Ch 4. The kitchen (Cuisine)
> **Superseded 7 Dec 2026.** The client wants this section **unchanged**: the live Food, Drinks and Desserts flicker section (PR 40) stays as it is. Canvas ideas G, H and I are not used. The original text follows for the record.
- **Static layout:** greaseproof sheets (`greaseproof-gold/orange.png`) torn and overlapped. Dish photos are pinned on them as prints, each with a typed label ticket (`.fp-ticket`).
- **Motion:**
  - Prints rise 24px on reveal with a 60ms stagger, at most 6.
  - The existing flicker hover stays on pointer devices.
  - One greaseproof sheet counter-drifts.
- **Phone:**
  - A single column of prints, alternating left and right tilt (±2°).
  - No flicker; it is a hover-only effect.

### Ch 5. The rooms (Rooms): the Hoppers chapter
> **Superseded 7 Dec 2026.** The client picked **"Three strips"** (direction M):
> - three full-height vertical photo strips (Soho, Covent Garden, Dubai) with the names set vertically;
> - the strip you point at widens.
>
> Each strip's foot always shows the name, address, today's status and Book, so these are never hidden. The build spec is plan Task 6a. The original text follows for the record.
- **Static layout:** one `postcard` per room, Soho, Covent Garden and Dubai. Each card holds:
  - the room photo;
  - the address;
  - **Today: hours** (`OpenNowPill`);
  - "All hours →";
  - **Book {room}** (or "Bookings open soon" for Dubai).

  The postcards are pinned on sand. A token-tiger cut-out sits on the corner of one card.
- **Motion:** postcards are on the foreground band and **do not move**; only the token tiger drifts.
- **Phone:** horizontal scroll-snap is avoided. The cards stack, each a single 44px+ link.

### Ch 6. Book (Book, then the footer)
- **Static layout:** a night ground with the bill-holder object. One primary **Book** button, the group-dining note, then a Hoppers-style FAQ row:
  - walk-ins;
  - dietary;
  - groups;
  - Dubai opening.
- **Motion:** the bill holder may lift on reveal (`--dur-panel`). Booking controls never animate.
- **Phone:** the dock Book button is persistent throughout the page.

## 5. Hoppers adoptions (practical layer)
- Today's hours plus Book per branch on Home (Ch 1 strip, Ch 5 cards).
- Menus link beside Book in the hero.
- FAQ and a proof row in Ch 6. Content needed: awards and ratings, see Q4.
- A seasonal banner slot above the header, config-driven and off by default.

## 6. What we deliberately do not do
- No rotating headlines, no scroll hijack (Lenis stays limited to the two dramatic moments), no autoplay carousels.
- No 3D or WebGL; no new hues; no fonts outside the brand.
- No layout-property animation; no blurred shadows on moving layers.

## 7. Open questions for approval
1. **Q1. The guidelines PDF:** please add the full B3 Designers PDF (Aug 2026) to the repo or send it, so the concept can be checked against every page, not just the encoded rules.
2. **Q2. New cut-outs:** may we commission new brand cut-outs (more tiger poses, steam, chopsticks, a Tangra street print), or must we use only the existing files in `src/assets/images/brand/`?
3. **Q3. Dish photography:** do we have it, or does it need a cut-out-ready shoot (top-left light, neutral ground)?
4. **Q4. Proof row:** which claims are approved (press, ratings, awards)?
5. **Q5. Hero scrim:** confirm the hero scrim alpha after a measured contrast check on the brightest film frame. This is also open from the glass-nav review.
6. **Q6. Our Story door:** should the door scene stay a separate dramatic moment, or should the Living Canvas replace it on Home?
7. **Q7. Location of these docs:** `docs/redesign/` is blocked by the current permission settings. Should these files move there?
