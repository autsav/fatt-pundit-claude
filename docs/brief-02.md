# Redesign brief 02: Fatt Pundit

Inputs: `docs/audit-01.md` and the client brand rules as written into the repo: `src/styles/global.css:7-57` (B3 Designers guidelines, Aug 2026, p.8, 18, 20–21) and the decision log `docs/CLIENT-INPUTS.md:97-100`. The guidelines PDF itself is not in the repo.

**Project.** Fatt Pundit is an Indo-Chinese restaurant. One site serves three rooms (Soho, Covent Garden, Dubai) at www.fattpundit.co.uk. This is an **upgrade** of `autsav/fatt-pundit-claude`, not a rebuild. Stack, confirmed from `package.json` and not to change: Astro 7.4, React 19 islands, Tailwind 4.3, TypeScript, with Lenis and anime.js for motion.

## Goals, in priority order
1. **Experience first.** The guest feels they walk through the door and live the food, drinks and vibe before reading anything.
2. **Tell the Fatt & Pundit story:** a short version on Home, the full version on `/our-story/`.
3. **Turn the feeling into a booking at the right branch.**
4. **Menu, hours and address are at most 2 taps from any page.**

**Audience:** London diners booking dinner or a date night (mostly on mobile); tourists comparing places near Soho and Covent Garden; Dubai diners; groups and private dining.

## Direction
- **Mood:** vintage, editorial, premium, immersive.
- **"The ledger"** (daylight editorial) for Home and the branch pages, plus **one cinematic "door" moment** that leads into Our Story.
- **Every section:** clear, no information overload, clean, premium.
- **References:**
  - endspeciesism.org: scroll storytelling (Our Story)
  - tonemaki.com, tigranz.com: restaurant feel and layout
  - landonorris.com: motion polish
  - cta.gallery: CTA patterns
  - navbar.gallery: nav patterns

## Must keep
- **Brand guidelines exactly; not up for redesign.**
  - The namemark artwork, never typed text (p.8; `Namemark.astro`).
  - Brand hues only (`global.css:19-54`).
  - American Typewriter plus Lora Medium Italic, tracking 100/50 (p.20–21).
  - The existing tone of voice.
- **All three rooms with their real details:** address, hours, menus (`src/data/*.json` via `src/lib/site-data.ts`).
- **The Fatt & Pundit characters.** The AI tiger panels stay as placeholders until the illustrator's art arrives, and swapping them must mean replacing files with the same names, with no code change (`src/data/story-art.ts` slots).
- **All existing copy** unless the audit flags it.
- **The comic panels and the "Read as a comic" toggle,** kept as the reduced-motion / no-JS version of Our Story with the full content.

## Booking (per branch, never mixed up)
| Branch | Provider | URL |
|---|---|---|
| Soho | OpenTable | as now |
| Covent Garden | SevenRooms | to come; placeholder until then (the repo still says OpenTable, `branches.json:175`) |
| Dubai | not known yet | placeholder "Book" button driven by config |

- **One config:** the `booking` block in `src/data/branches.json` (branch → `provider` → `url`). Extend it with a `provider` field, keep the Zod schema (`src/content.config.ts`) and `scripts/validate-data.mjs` in step, and have every Book link read it. No hard-coded URLs.
- **The Book button is visible on every page but never in the way:** a quiet sticky button or the phone dock. No pop-ups, and never delayed by intros or animation.

## Top 5 fixes
Ranked by impact on the experience and the story first, then bookings.
1. **The first impression waits behind an intro.**
   - The Arrival overlay hides the home hero for up to 1.2s (`Arrival.astro:41-44`).
   - Covent Garden shows a soft 800w poster over the preloaded hero (`[branch]/index.astro:71,187`; `LoopVideo.astro:14`).
   - Fix: the hero is the LCP image and paints at once.
2. **No single path on Home.** Seven or more calls to action compete:
   - `HomeHero.astro:37`, `Doors.astro:29`, `index.astro:189`, `ThePlates.astro:84`, `MenuBook.tsx:619`, `DishPassport.astro:31`, plus the header and the dock.
   - Fix: one primary action (Book at the right branch) and quiet secondary ones.
3. **Scrolling feels taken over.**
   - Lenis smooths every page and paces touch in the stories (`Base.astro:84-87`; `smooth-scroll.ts:116,169-171`), contrary to `docs/MOTION.md:16-21`.
   - Fix: native scroll everywhere except the two dramatic moments.
4. **Story motion is not motion-safe or mobile-safe.**
   - Scroll-timeline keyframes are not stopped by the reduced-motion override (`ChapterLondon.astro:178-196`; `global.css:535`).
   - Story tracks are sized in `vh` (`ChapterNextStop.astro:27` 450vh; `StoryScene.astro:12`).
   - Fix: switch to `svh`, guard every timeline, shorten the tracks.
5. **Booking and navigation confuse.**
   - "Menu" (site index, `SiteHeader.astro:60`) sits next to "Menus" (`:49`).
   - Book opens a new tab in one place and the same tab in another (`[branch]/index.astro:202` vs `SiteHeader.astro:30`).
   - Covent Garden's provider is wrong (`branches.json:175`).

## Motion
- **Dramatic, in two places only:**
  1. **The door:** scroll opens the doors into Our Story.
  2. **`/our-story/`:** layered, pinned, scroll-driven scenes, not a static comic.
- **Subtle everywhere else:** hero food and interior layers, location cards, section dividers. Parallax at most about 40px on desktop and 30px on mobile.
- **Never animated, hidden or delayed:** the Book button, menus and hours.
- **Transform and opacity only** (this retires `fx-draw` at `global.css:364`).
- **`prefers-reduced-motion` and Pause motion** show the static version with the full content.

## Constraints and acceptance
- **Quality targets:** WCAG 2.2 AA; Lighthouse mobile ≥ 90 (the current budget is 85, `scripts/perf-budget.mjs:42`); CLS < 0.1 (keep the current 0.05); hero LCP < 2.5s; 60fps scroll on mobile.
- **Budget coverage:** add the menu, story, book and groups pages to the budget, and run the jank test with WebGL on.
- **Images:** AVIF/WebP, with explicit width and height, lazy-loaded below the fold, and no eager images deep in a page (`ThePlates.astro:98`).
- **Launch blocker:** a licensed American Typewriter web font (`astro.config.mjs:24-27`; `docs/HANDOVER.md:35`).

**Out of scope for now:** a bookings/reviews AI agent and a pitch deck.
