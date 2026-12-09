# Covent Garden cinematic page (v2 "text as window"): build plan

**Goal:** Build the approved v2 design (canvas https://claude.ai/artifact/W9PfpbHGVeCW2MGEvhJBEc, the artboards in the "v2 · text as window" row) into `/covent-garden/`. Soho and Dubai stay as they are.

**Base:** branch `feat/cg-mural`. It already has the painted-tiger mural (`src/assets/images/covent-garden/mural-pundit.jpg`) and its figure in the room chapter. Work continues on this branch, and both ship in one PR.

**Architecture:**
- The page template `src/pages/[branch]/index.astro` serves all three branches. For `b.id === 'covent-garden'` it swaps in new components under `src/components/branch/cg/`, and keeps every shared, data-driven piece:
  - the header and footer
  - the `#eat` chapter, with dishes and TonightBoard
  - PlateWall
  - the London postcards
  - booking links
  - `hoursLines()`
  - `NextStep`
- All motion is CSS only:
  - an on-load rise
  - scroll-driven timelines (`animation-timeline: scroll(root)` and `view()`) inside `@supports`
  - `prefers-reduced-motion` gives the finished still frame
- No new dependencies and no JavaScript islands.

## Global constraints
- **Colours:**
  - Palette 60·30·10. Grounds are paper and sand. Ink is for type, tiger-deep for small labels.
  - Tiger is used only for Book, with night text on it.
  - Gold is for hairlines only.
  - Use surface roles (`surface-paper`, `surface-day`, `fp-grain`), not raw hex in page CSS.
- **Type:** the brand typewriter (`--font-display`) and Lora (`--font-note`). No new fonts.
- **Accessibility:**
  - The window lettering is decorative. The `<h1>` "Covent Garden" stays real text, and the lettering falls back to solid ink if `background-clip: text` is unsupported.
  - Body text at least 4.5:1. Targets at least 44px.
  - Images use real alt text from the existing `ALTS` map.
- **Facts:** all from data: hours via `hoursLines(b.hours)`, address, phone, and the booking URL via `b.booking`. No invented copy beyond the lines already shown on the canvas. The design's timecodes are decorative and `aria-hidden`.
- **Performance:**
  - The hero image is the mural, loaded eagerly through `astro:assets` at widths 800, 1280 and 1920. The scene photos are lazy.
  - The existing `cg-booths-glow.mp4` hero video is dropped for Covent Garden, since the mural replaces it, which removes that weight.
- **Layout:** no sideways scroll at 390, 768 or 1440. Homepage untouched.

## Files
| Action | Path | Responsibility |
|---|---|---|
| Create | `src/components/branch/cg/CgHero.astro` | The text-as-window hero. Real `<h1>`, kicker (address), Lora line, Book and Menus actions, and an open-now line reusing `OpenNowPill`. |
| Create | `src/components/branch/cg/CgScenes.astro` | The wall reveal plus the three alternating scenes (gallery-01, -03, -06), from a props array |
| Create | `src/components/branch/cg/CgCredits.astro` | Typewriter hours credits from `hoursLines()`, address and phone, with a caret on the last line |
| Create | `src/components/branch/cg/cg-motion.css` | Keyframes and `@supports` and reduced-motion rules, imported by the three components. Kept in one place. |
| Modify | `src/pages/[branch]/index.astro` | When the branch is Covent Garden, render CgHero in place of `.arrival`. Render CgScenes at the start of the room chapter, replacing the mural figure added earlier. Render CgCredits in place of the hours card in `#visit`. Give the CG closing `NextStep` the pulse Book button. |

## Tasks (each ends with `npm run verify` on Node 24, then a browser check at 1440, 768 and 390)
1. **cg-motion.css and CgHero.**
   - Build the hero:
     - Lettering: `.win` uses the mural (`getImage` URL) with `background-clip: text`. COVENT and GARDEN each show their own slice (background-position 26% and 64%).
     - The hero section is about 160svh tall, with a sticky inner frame 100svh tall.
     - Scroll timeline: letter-spacing goes to .5em and opacity to 0 over 0–90vh. The underlying mural grows from scale .62 to 1.
   - Swap it in for Covent Garden only. Soho and Dubai keep `.arrival`.
   - Check:
     - In Chrome, scrolling spreads the letters and the wall grows in.
     - With reduced motion, the lettering and mural are both static and readable.
     - In Safari and Firefox, the still frame shows (lettering visible, mural visible).
2. **CgScenes.**
   - Replace the `cg-mural` figure with:
     - the wall frame, 2.39:1 with an `inset()` clip-path reveal and a "The wall, Covent Garden" subtitle
     - three alternating splits, with images un-clipping and text sliding up on `view()`
   - LightsOn, PlateWall and the contact sheet stay after the scenes.
   - Check: the scenes stack below 900px, with no overflow.
3. **CgCredits.**
   - In `#visit` for Covent Garden only, show the typewriter credits: each `hoursLines()` row is one line, typing at a width of the longest line in `ch`, with `steps(n)`.
   - The phone number links to `tel:` and Directions uses the existing `directionsUrl`.
   - Check:
     - The hours match `branches.json`.
     - At 390, the longest line fits. If not, it wraps without the typing effect.
4. **Closing card and cleanup.**
   - CG `NextStep` keeps its data, with a pulse ring on the primary button (off under reduced motion) and the line "Your table, in the next scene."
   - Remove the now-unused LoopVideo import for Covent Garden if no other branch uses it, plus the `.cg-mural` CSS.
   - Run a reviewer agent on the diff.
5. **Ship.** Push `feat/cg-mural` and open a PR covering the mural and the cinematic page. Merge on the user's go-ahead.

## Risks and decisions
- **The real wall:** it still shows the old tiger, so the page shows our repainted concept. This was raised earlier and is still the user's call. The caption stays neutral: "The wall, Covent Garden."
- **Browser support:** scroll-driven animation plays in Chrome and Edge. Safari and Firefox get the still design. This is acceptable, and there's no polyfill, to keep it to zero JavaScript.
- **Page length:** the hero adds about 60svh of scroll before the content. The "Scroll · the wall opens" cue stays visible so people know to keep going.
