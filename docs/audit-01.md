# Redesign audit 01: current site

Read-only audit of the Fatt Pundit site (Astro 7, React islands, Tailwind 4) ahead of a redesign. Paths are relative to the repo root. Line numbers are as of commit `b66d06b`.

**Top findings**
1. **Launch blocker:** the American Typewriter font files are not licensed (`astro.config.mjs:24-27`, `:31-33`).
2. **Too many calls to action on home.** There are seven or more in a row, so there is no single primary path (§5.1).
3. **Header labels clash:** "Menu" (site index, `SiteHeader.astro:60`) sits next to "Menus" (food menus, `:49`).
4. **Lenis takes over scrolling** on every page and paces touch scrolling in the story scenes. `docs/MOTION.md` describes a smaller scope (§6.2).
5. **Largest-paint (LCP) problems:**
   - On first visit, the Arrival overlay covers the home hero for up to 1.2s.
   - On Covent Garden, a soft 800w video poster covers the preloaded 2000w+ hero, so the hero is fetched twice.
6. **Token gaps:**
   - Headings ask for weight 600, but only 400 and 700 are loaded.
   - There are no radius or breakpoint tokens; 599, 639 and 640px are all used as the phone boundary.

---

## 1. Routes and sections per page

Every page renders inside `src/layouts/Base.astro`, which provides the head, OG tags, the skip link (:111) and Analytics. `INFO_PAGES` is in `src/lib/pages.ts:4`. `publicPaths()` (:6) adds `/`, `/<branch>/`, and `/<branch>/menu/` for open branches. The branches are `soho`, `covent-garden` and `dubai`; Dubai is opening soon (`src/data/branches.json:3,151,289`).

### `/`: `src/pages/index.astro`
1. `site/SiteHeader` (:170). A page skip link "Skip to your table" → `#tables` (:169).
2. `scenes/Arrival.astro` (:174): first-visit split-flap overlay.
3. `scenes/HomeHero.astro` (:177): `RainHero` (WebGL glass), `Namemark` h1, `GateBoard`.
4. `scenes/Doors.astro` (:181): pinned facade walk-in that opens the story.
5. `scenes/Voyage.tsx` `client:visible` with rootMargin 100% (:187): globe across four ports. Followed by the "Read the whole story" button (:189).
6. `scenes/ThePlates.astro` (:194): 12 dishes from the pass.
7. `scenes/MenuBook.tsx` `client:visible` (:200), with `CurlBook` (WebGL page curl).
8. `scenes/BarAfterDark.tsx` `client:visible` (:205).
9. Inline `#room` (:210-227) with `RoomContactSheet.tsx` `client:visible` (:225).
10. Inline `#tables` (:232-242) with `BoardingPasses.astro` (:239).
11. `site/ChapterRail.astro` (:248).
12. `SiteFooter home` (:250), with `Goodbye`.

### `/[branch]/`: `src/pages/[branch]/index.astro`
1. `SiteHeader current=b` (:176).
2. **Arrival** (:181):
   - Hero image; Covent Garden adds a `LoopVideo`; Dubai shows a DXB art gate.
   - Soho street sign (:187).
   - `branch/BranchArrival.tsx` `client:idle` (:196).
   - Local clock for non-London branches (:198).
   - Calls to action, or the Dubai waitlist (:207-225).
3. `branch/VisitStrip.astro` (:231).
4. **`#eat`** (:234):
   - Signature ticket, order grid (:267), `TonightBoard.tsx` (:283; never renders, see §2.8), menu ledger `#menu` (:286).
5. **Room** (:307):
   - Covent Garden: `site/LightsOn` (:317) and `PlateWall.tsx` (:319).
   - `RoomContactSheet` (:324).
   - Soho: `WalkTheRoom.tsx` (:330).
6. **`#visit`** (:336): hours, maps, Reserve block, "Our other rooms" postcards with `OpenNowPill` (:386). Dubai gets `#london` instead (:395-415).
7. `site/NextStep` (:418/:423), then `SiteFooter` (:430).

### `/[branch]/menu/`: `src/pages/[branch]/menu.astro`
Open branches only (:20). Uses `InfoPage` `wide` (:74).
1. Banner (:95).
2. Tools: picker, Filter, `nav#menu-nav`, search, "Show only" diet checkboxes (:115-143).
3. Passport tip (:145).
4. `section.menu-block` per menu (:149-182).
5. Empty state (:192).
6. `DishPassport` (:197).
7. NextStep.

### `/our-story/`: `src/pages/our-story.astro`
1. Hero (:49-59).
2. `story/StoryOpening` (:60).
3. Per chapter (:64-84): a `Chapter*` scene, a screen-reader transcript `<ol>`, `StoryComic`, `TruthNote`.
4. Sources `<details>` (:85).
5. `#end` (:93): calls to action, `TastingStrip` (:107), `ChooseTiger` (:108).
6. `ChapterRail` (:114), then footer.

### Other routes
- `/our-story/[tiger]/` (fatt, pundit; noindex).
- `/book/` and `/groups/`: `InfoPage` `layout="full"`.
- `/allergens/`, `/accessibility/`, `/privacy/`, `/booking-terms/`: `InfoPage` `layout="doc"`.
- `/404`: noindex; "did you mean" suggestion and a fortune.
- `/og/[id]`: 1200×630 share-card sources, screenshotted to `public/og/`.
- `/styleguide/` and `/styleguide/book-3d/`: preview builds only.
- `sitemap.xml.ts` and `robots.txt.ts`: robots blocks everything until `PUBLIC_LAUNCH`.

---

## 2. Content inventory

### 2.1 Data sources
- `branches.json`, via `getBranches()` in `src/lib/site-data.ts:10`:
  - Soho: 77 Berwick St; OpenTable; 4.8 on Google, 16,000+ reviews.
  - Covent Garden: 6 Maiden Lane; OpenTable; 4.8, 20,030 reviews; gallery-01 to 08.
  - Dubai: The Hangout, Mall of the Emirates; no booking.
- `menus.json`: 10 menus (à la carte, 5 dietary menus, set, pre-theatre ×2, drinks).
- `dishes.json`: 66 dishes, 7 of them signature.
- `specials.json`: 5 rows, **all `demo: true`**.
- `story.ts`: title, lede, 5 chapters / 13 panels with captions, bubbles, alt text and sources (:92-292). The founders line is held back as `needsClient` (:234).
- Copy helpers in `site-data.ts`: `TAGS` (:23), `groupRules` (:76-86), `onlineSummary` (:90), `BOOKING_NAMES` (:96), `MENU_TABS` (:99).
- `src/lib/waitlist.ts:11` `listCta`: "Follow for the date" → instagram.com/fattpundit until `PUBLIC_DUBAI_LIST_ENDPOINT` is set.

### 2.2 Global chrome
- **SiteHeader**
  - Preview banner while not launched (:40).
  - Nav: branch names, "Menus" popover, "Our story", "Groups" (:44-58).
  - Book button: "Book a table" / "Book at {name}" → OpenTable or the `/book/` drawer (:28-32).
  - "Menu" index dialog (:65-104).
  - Phone dock: Menus / Call / Groups / Book (:124-139).
- **BookDrawer**
  - Fields: Where, How many, Which day, Time (:36-72).
  - "Send a group enquiry" (:77).
  - "Find a table" → OpenTable in a new tab (:83-84).
- **SiteFooter**
  - Goodbye block on home (:23-30).
  - Room cards with Book / Menus / Directions (:35-69).
  - Index links (:73-80); newsletter only when the env var is set (:81); social (:87-91).
  - "Soho · Covent Garden · Dubai · Est. 2019" (:99).
  - Legal links, Pause motion, "Back to top ↑" (:103-117).
- **NextStep default** (`InfoPage.astro:46`): "Hungry yet?" → Book a table, Soho menus, Covent Garden menus. Photo `dishes/momo-mix-vegetable.jpg`.

### 2.3 Home
| Section | Headline / copy | Calls to action | Images |
|---|---|---|---|
| Arrival `Arrival.astro:27-32` | "Now arriving", "FATT PUNDIT", "Guangdong, Calcutta, London, Dubai" | Skip | `stamp-gold.png` 431×564, alt="" |
| Hero `HomeHero.astro:26-40` | Kicker "Indo-Chinese food, born in Calcutta: Chinese technique, Indian spice."; GateBoard "Choose your restaurant" (W1/WC2/DXB) | **Book a table** → /book/; gate rows → /<id>/; hint "Wipe the glass to look inside" | `covent-garden/gallery-01.jpg` 2400×1604 → webp 640/960 poster + 1800 for WebGL (`index.astro:85-91`); `role=img` label at `HomeHero.astro:27` |
| Doors `Doors.astro:15-43` | "Come in."; "01 Our story"; h2 "From Guangdong to Calcutta"; "Keep scrolling to follow the ship" | "Skip the story: choose your table" → #tables | SVG facade `DoorsArt.astro` |
| Voyage `Voyage.tsx` | sr-only h2 (:245); postcards Guangdong / Calcutta / London / Dubai (:327-400) | "Jump to {port}" (:302-304); **Book a table** (London); "Read the whole story" → /our-story/ (`index.astro:189`) | `brand/map.webp` 1295×1320 with alt; scene circles `story/p02…p13` webp 800w, alt="" (`index.astro:105-113`) |
| ThePlates `ThePlates.astro:66-125` | "02 From the pass"; h2 "Twelve plates, *passed round*" | "Open the menus" → #menu | 12 `dishes/<id>.jpg` → webp 360/560/760, alt at `:16-29` |
| MenuBook `MenuBook.tsx` | "03 The menus"; h2 "Turn the pages" (:461-462) | Branch radios (:466-490); "Read it as a list" → /<id>/menu/ (:556-597); "Book at {name}" (:612); "Continue to the bar ↓" (:619) | 4 signature dish photos (`index.astro:121-131`); `brand/frame.png` |
| BarAfterDark `BarAfterDark.tsx:111-184` | "04 The bar"; embroidered "THE BAR"; 4 drinks with prices | "Lights up" toggle | `gallery-03.jpg`, `journey/05-bar-*.jpg` (alt at `index.astro:59-62`); `tiger-head-left.png` |
| Room `index.astro:210-227` | "05 The room"; h2 "Pull up a chair"; Google rating line | Lightbox | 8 Covent Garden gallery images, thumbs 360-640 / full 1600 (alt at `:67-76`) |
| Your table `index.astro:232-241` | "06 Your table"; h2 "Choose your gate" | Per pass: "Book {name}" → OpenTable, "Step inside {name}", "Call"; "Plan a group" → /groups/ | `logo-stamp-distressed-*.png` 1046×1369, alt="" |

### 2.4 `/[branch]/`
- **Arrival**
  - Hero image:
    - Covent Garden: gallery-01 at 800-2400w plus `cg-booths-glow.mp4`.
    - Soho: `journey/04-momos-chutney.jpg`.
    - Dubai: DXB gate.
  - h1 is sr-only (:195). The visible name is the BranchArrival board.
  - Calls to action: **"Book a table"** → OpenTable (:201), "See the menus" (:202).
  - Dubai: "Be first through the door", with a fallback that points to Instagram (:207-225).
- **VisitStrip** (`VisitStrip.astro:15-42`): Today, Address, Stations, Directions, Call.
- **What to eat**
  - h2 "What to eat at {name}." (:237).
  - Signature ticket "Born here" (:243-253).
  - Up to 6 dishes, `<Image>` 360-800, alt="" (:268-279).
  - Menu ledger and allergens link (:286-300).
- **Room**
  - Covent Garden `LightsOn`: video plus 1280×856 stills (`LightsOn.astro:22-37`).
  - PlateWall: 9 dishes.
  - Soho WalkTheRoom: 5 stops (:93-99).
- **Visit**: "Open six days a week."; hours table; Google/Apple Maps; email; delivery (Soho only); Reserve block (:366-375).
- **NextStep**: "Ready?" / "Book at {name}." (open branches); "Book in London." (Dubai) (:418-426).

### 2.5 `/[branch]/menu/`
- h1 "{name} menus" (:75-81).
- Search placeholder "momo, chilli, paneer"; filters V/VG/GF/DF/H (:132-139).
- Items: 112×112 photo, alt=""; "Born here" flag; tags.
- DishPassport "Your dish passport": Send the list / Clear / Close (`DishPassport.astro:10-29`).
- NextStep: "Book at {name}", "Print this menu", "Back to {name}" (:82-92).

### 2.6 `/our-story/`
- **Hero:** h1 "The tale of Fatt & Pundit", the lede, a note on the name, "Read as a comic" toggle (:49-58).
- **Scenes:** sound-effect captions ("Hooonk!", "Tssss!", "Sizzle!", "Ding!"). Comic panels `story/p01…p13.jpg` (2520×1080 / 1800×1350) with alt from `story.ts`.
- **End section:**
  - "Come and taste the rest": Book Soho / Book Covent Garden / Follow for the date.
  - TastingStrip: 6 cards, alt="", **all → /soho/menu/** (`TastingStrip.astro:28`).
  - ChooseTiger: links to /our-story/fatt|pundit/.

### 2.7 Task and doc pages
- **`/book/`**
  - h1 "Book a table".
  - Day / Time / Guests form (:25); assurances (:31-35).
  - One ledger row per branch, plus "A bigger table" (:36-74).
- **`/groups/`**
  - h1 "Groups".
  - Photo `gallery-06` loaded eagerly with high priority (:26-27).
  - Rules; "Prefer to talk?"; enquiry by email/call buttons until `PUBLIC_FORM_ENDPOINT` is set (:57-125).
- **`/allergens/`, `/accessibility/`, `/privacy/`, `/booking-terms/`:** all copy is inline in the page file.
- **`/404`:** "This page went missing somewhere between Guangdong and London." Its "Menus" link goes to /soho/menu/.

### 2.8 Content issues
- `TonightBoard` never renders, because every row in `specials.json` is demo (`[branch]/index.astro:127`).
- `/privacy/` draft TODO is not hidden at launch (`privacy.astro:23`).
- Pre-launch TODOs: accessibility step-free access (`accessibility.astro:23`) and booking-terms hold time (`booking-terms.astro:36`).
- TastingStrip and the 404 "Menus" link always point to Soho.
- Soho has no room photos, so the momo shot is reused for its hero and menu banner.
- Assets nothing references: `video/momo-steam.mp4`, `images/unsorted/unlabelled-dessert.jpg`, `brand/menu-back-map.png`, `brand/greaseproof-*.png`, `brand/world-land.svg`, `brand/voyage-sea.svg`, and several `dishes/*` photos.

---

## 3. Components and file paths

There are no `client:load` or `client:only` islands. All are `client:visible` except `BranchArrival` (`client:idle`).

### Layouts
| File | Type | Purpose | Used by |
|---|---|---|---|
| `src/layouts/Base.astro` | static | HTML shell, fonts, smooth scroll, skip link | all pages |
| `src/layouts/InfoPage.astro` | static | Crumbs, "In short", contents, questions, NextStep | book, groups, doc pages, `[branch]/menu` |

### `src/components/scenes/` (home)
| File | Type | Purpose |
|---|---|---|
| `Arrival.astro` | static + script (anime.js) | First-visit split-flap intro |
| `HomeHero.astro` | static + script | Rain-window hero, namemark, GateBoard, Book |
| `RainHero.astro` | static + `lib/rain-glass.ts` WebGL | Fogged-glass layer |
| `GateBoard.astro` | static | Departure-board branch links with clock |
| `Doors.astro` / `DoorsArt.astro` | static + scroll script / SVG | Pinned facade walk-in |
| `Voyage.tsx` (+ `voyage/JourneyOverlay.tsx`, `globe.ts`, `globe-art.ts`, `VoyageCalcutta.tsx`) | island, visible | Canvas globe voyage, postcards |
| `ThePlates.astro` | static + script | 12 dishes, pinned pass |
| `MenuBook.tsx` / `CurlBook.tsx` | island, visible / child | Menu book with WebGL page curl |
| `BarAfterDark.tsx` | island, visible | Bar stage, Lights up, drinks |
| `RoomContactSheet.tsx` | island, visible | Contact sheet and lightbox (home and branch) |
| `BoardingPasses.astro` | static + script (anime.js) | Per-branch passes, Book stub |
| `OpenNowPill.tsx` | island, visible | Live open/closed pill |

### `src/components/branch/`
| File | Type | Purpose |
|---|---|---|
| `BranchArrival.tsx` | island, **idle** | Split-flap branch name |
| `VisitStrip.astro` | static + script | Today / address / stations / directions / call |
| `PlateWall.tsx` | island, visible | Covent Garden flip-plate wall |
| `WalkTheRoom.tsx` | island, visible | Soho room walk, 5 stops |
| `TonightBoard.tsx` | island, visible | Specials board (currently dark) |

### `src/components/site/`
| File | Type | Purpose |
|---|---|---|
| `SiteHeader.astro` (+ `BookDrawer.astro`) | static + script | Top bar, index and menus dialogs, phone dock, booking drawer |
| `SiteFooter.astro` (+ `Goodbye.astro`) | static + script | Rooms, index, social, legal, Pause motion; bill holder on home |
| `ChapterRail.astro` | static + script | Chapter dots and progress (home, story) |
| `NextStep.astro` | static | Page-end call-to-action strip |
| `DishPassport.astro` | static + script | Dish shortlist dialog (menu page) |
| `LightsOn.astro` / `LampHalos.astro` / `LoopVideo.astro` | static + script | Covent Garden lamp video, glow, hero loop |
| `Namemark.astro` | static SVG | Wordmark |
| `Analytics.astro` | conditional script | Plausible + web-vitals |

### `src/components/story/`
- `StoryOpening.astro`, `StoryScene.astro` (sticky track), `SceneArt.astro`, `StoryComic.astro` (its short mode is unused), `TruthNote.astro`, `TastingStrip.astro`, `ChooseTiger.astro`, `RouteChart.astro`, `tigers.ts`.
- `scenes/ChapterCanton|Tangra|SomethingNew|London|NextStop.astro`: CSS scroll-driven chapter scenes.

### `src/components/kokonutui/` (vendored MIT components)
- `split-flap-text.tsx`: used by Voyage, BranchArrival, TonightBoard.
- `marker-text.tsx`: used by VoyageCalcutta.

---

## 4. Current tokens

### 4.1 Colour
- **Brand palette** (`src/styles/global.css:19-54`, `@theme`):

  | Token | Hex | Line |
  |---|---|---|
  | ink / tiger / gold / sand / slate | #2c2925 / #f15d3d / #cba052 / #dac7b5 / #758591 | 20-24 |
  | tiger-deep / gold-deep / slate-deep / tiger-bright / ink-deep | #93321b / #6b4c18 / #465460 / #f5836a / #1a1714 | 28-32 |
  | night | #0d0b09 | 34 |
  | slate-bright | #a9b6bf | 36 |
  | paper / paper-light | #f6efe4 / #faf6ef | 39-40 |

  An open note says gold's HEX and RGB values in the guidelines disagree (:17).
- **Semantic roles** (`src/styles/tokens.css`): about 25 `--fp-*` roles per surface, e.g. bg, fg, fg-muted, accent, link, rule, field, action, ring, error.

  | Surface | Block |
  |---|---|
  | day (`:root`) | 117-145 |
  | paper | 147-176 |
  | paper-light | 178-208 |
  | night | 212-241 |
  | deep | 243-271 |
  | gold | 274-302 |

  - Raw hex inside roles: :121, 126, 137, 152, 157, 168, 216, 221, 232, 283, 294.
  - Every token pair's contrast is checked by `scripts/check-contrast.ts`.
- **Raw colour outside the tokens:**
  - Hex that duplicates brand tokens: `PlateWall.tsx:32-165`, `marker-text.tsx:91-94`, `BarAfterDark.tsx:121`, `LightsOn.astro:132`, `[branch]/index.astro:538,545`.
  - Hex off the palette: `ChapterLondon.astro:110-114,248-308`, `Goodbye.astro:78-108`, `SiteFooter.astro:98,241`, `Arrival.astro:52,108`, `global.css:605-698`.
  - `rgb()` literals: `global.css` ×37, `ChapterLondon` ×12, `[branch]/index` ×11, `SiteFooter` ×11.

### 4.2 Fonts
- `astro.config.mjs:28-66` (local provider):
  - American Typewriter 400 and 700. **Unlicensed** (:24-27, :31-33). `FONT_BACKUP=1` swaps in Kameron (:10-11, :44-45).
  - Lora 500 italic (:62).
- Preloads: `Base.astro:93` (bold, plus regular when `preloadBody` is set) and `:96` (Lora). Total about 91 KB.
- Fallback face "FP Typewriter Fallback": `global.css:795-800`. `font-synthesis: none`: `global.css:58`.
- Font-family tokens: `--font-display/body/label` → typewriter, `--font-note` → Lora (`global.css:42-46`).
- Tracking: title/display/tag 0.1em, copy 0.05em (`global.css:49-53`).
- **Mismatch:** `.fp-h2` asks for weight 600 (`components.css:13`; also `:33`, `global.css:595`, `site.css:149`, `groups.astro:158`, `book.astro:98`, `[branch]/index.astro:529`). The token comment calls it "AT Light" (`tokens.css:22`). Only 400 and 700 are loaded, so these headings render at 700.
- Unused cuts (light, condensed ×3) sit in `src/assets/fonts/american-typewriter/`, about 135 KB.

### 4.3 Type scale
- Fluid `--step-display-xl` (52→140px), `display`, `h2`, `h3`, `h4`, `spoken`, `body`, `small`, `label`, `fine` (fixed 14px), `tag`: `tokens.css:20-33`.
- Line heights 34-40 (`--lh-display` 0.92 … `--lh-body` 1.55). Measure 41-42 (32.7em / 22em).
- Utility classes: `components.css:10-35`.
- Px font sizes that bypass the scale: `site.css` ×23, `MenuBook.tsx` ×14, `BoardingPasses.astro` ×14, `global.css` ×11, `BookDrawer.astro` ×11, `SiteFooter.astro` ×10, `Voyage.tsx` ×9.

### 4.4 Spacing and layout
- `--space-1` to `--space-10` = 4, 8, 12, 16, 24, 32, 48, 64, 96, 128 px (`tokens.css:45-46`).
- `--section-pad` 64→128 and `--section-gap` 36→56 (:47-48).
- Grid: max 1320, margin, gutter (:51-53); 4 / 8 / 12 columns at 640 / 1024 (`global.css:113-114`).
- Controls: target 44, control 48, button 50/44, icon 48, ring 3px with 3px offset (`tokens.css:56-68`).
- `--header-h` 72 and `--dock-h` 60 (:17-18). The header overwrites `--header-h` at runtime (`SiteHeader.astro:176-178`).

### 4.5 Radii, shadows, breakpoints, z-index
- **Radii: no tokens.** `.fp-btn` is square (`components.css:89`). Ad-hoc values:
  - `Goodbye.astro:77,81,102` (3px)
  - `BoardingPasses.astro:222,263` (10px)
  - `TruthNote.astro:19` (4px)
  - `SiteFooter.astro:247` and `StoryOpening.astro:74` (999px)
  - `global.css:173` (22px) and `:622` (6px)
  - `rounded-full` in `OpenNowPill.tsx:43`, `PlateWall.tsx:140-165`, `Voyage.tsx:234`
- **Shadows:** `--lift-1/2/3` (hard offset) and `--shadow-photo` (`tokens.css:71-74`). Raw shadows: `global.css:170,173,412,432,624`, `components.css:38,97-98`, `index.astro:281` (blurred, against the system's own rule).
- **Breakpoints: no tokens.**
  - Literal widths: 599 ×44, 1024 ×39, max-640 ×16, 639 ×15, 900 ×8, 641 ×6, min-640 ×6, 760 ×6, 899 ×5, 1023 ×5, plus one-offs at 380, 480, 720, 761, 768, 919, 920, 1099, 1320 and 2560.
  - Tailwind prefixes: `sm:` ×29, `lg:` ×11.
- **Z-index:**
  - Tokens `--z-raised` 10, `--z-sticky` 40, `--z-skip` 50 (`tokens.css:98-100`); story layer tiers at `global.css:381`.
  - Raw values: `site.css:28,35,101,157`, `global.css:286,686`, `menu.astro:236,256`, `our-story.astro:149`, `MenuBook.tsx:520,558`, `Voyage.tsx:261`, `CurlBook.tsx:220`.

### 4.6 Motion tokens
- CSS (`tokens.css:78-111`):
  - Durations: press 60, fast 200, panel 260, story 900, story-long 1200, stagger 60, rise 24px.
  - Curves: out / in / in-out / stamp / panel; spring 460ms with a `linear()` upgrade (:104-106).
  - Reduced motion sets every duration to 0ms (:109-111).
- TypeScript (`src/lib/motion-tokens.ts`): `MS`, `STAGGER_MS`, `RISE_PX`, `SPRING` (:15-22), `EASE` (:29-34), `isCalm()` (:37), `isPaused()` (:42). `EASE` is typed for the Motion library, which is not installed.

---

## 5. Problems (severity: high / med / low)

**Keep these:**
- `lang="en-GB"` (`Base.astro:31`), skip link (:111), viewport without a zoom lock (:34).
- Native `<dialog>` with `showModal()` throughout (`lib/dialog.ts:20`).
- Global reduced-motion kill switch.
- LCP poster with `fetchpriority`.
- Contrast build gate and labelled forms.

**Perf budget** (`scripts/perf-budget.mjs:42`): perf 85, LCP 1500ms, TBT 200ms, CLS 0.05, 1100 KB, jank 2%.
- Only `/` and the three branch pages are tested (:29). The menu, story, book and groups pages are never budgeted.
- The jank test runs with WebGL disabled (:66), so the rain glass, globe and page curl are never measured.

### 5.1 Hierarchy
- **high:** "Menu" (site-index button, `SiteHeader.astro:60`) next to "Menus" (food, `:49`).
- **high:** Home has 7+ competing calls to action and no single primary path:
  - hero Book (`HomeHero.astro:37`)
  - "Skip the story" (`Doors.astro:29`)
  - "Read the whole story" (`index.astro:189`)
  - "Open the menus" (`ThePlates.astro:84`)
  - "Continue to the bar" (`MenuBook.tsx:619`)
  - boarding-pass stubs
  - floating passport (`DishPassport.astro:31`)
  - header Book and phone dock
- **med:** "01 Our story" appears twice (`Doors.astro:34`, `Voyage.tsx:323`), and one chapter has two h2s (`Doors.astro:35` and the sr-only h2 at `Voyage.tsx:245`).
- **med:** Info-page h1s use the section-h2 style (`InfoPage.astro:85`), so page titles look like every section headline.
- **med:** The branch h1 is sr-only (`[branch]/index.astro:195`) while the visible title is an `aria-hidden` island (`BranchArrival.tsx:35`), so the visual and semantic title are split.
- **med:** Weight 600 is requested but not loaded (§4.2), so the h2/h3 weight contrast is lost.
- **low:** Heading skip on the story page (`our-story.astro:96,106`). A container-width heading (`text-[4.4cqw]` in `MenuBook.tsx`) can shrink below body size. Book opens a new tab from the branch hero (`[branch]/index.astro:202`) but the same tab from the header (`SiteHeader.astro:30`).

### 5.2 Spacing
- **med:** Ad-hoc breakpoints. `max-width: 640px` and `min-width: 640px` both match at exactly 640px (e.g. `HomeHero.astro:56` 640 vs `:149` 639 vs `:173` 641; `RoomContactSheet.tsx:22` 761).
- **med:** Raw px margins, paddings and gaps despite the `--space-*` tokens: `[branch]/menu.astro` 50, `global.css` 32, `SiteFooter.astro` 31, `site.css` 27, `BoardingPasses.astro` 21, `BookDrawer.astro` 19.
- **med:** Uneven section rhythm. `.chapter` uses `--section-pad`, but other sections invent their own:
  - `our-story.astro:119` `clamp(56px,10vw,120px)`
  - `SiteFooter.astro:178` `clamp(40px,5vw,72px)`
  - `[branch]/index.astro:517,534` `96px 32px` / `120px 56px`
  - `global.css:697` and `index.astro:269` `clamp(28px,5vw,56px)`
- **med:** `!important` patching: `[branch]/menu.astro` ×14 (e.g. :228-315), `global.css` ×8, `Doors.astro:57-58`.
- **low:** Tailwind arbitrary px values: `MenuBook.tsx` 19, `JourneyOverlay.tsx` 12, `Voyage.tsx` 11.

### 5.3 Accessibility
- **med:** `outline: none` on focus targets at `ThePlates.astro:225` (`.plate:focus`) and `:327` (`.pass-course:focus`). No focus indicator after a ticket jump.
- **med:** Lenis takes over scrolling on every page (`Base.astro:84-87`). Touch scrolling is paced and capped in the stories (`smooth-scroll.ts`, `MAX_TOUCH_LEAD`/`MAX_COAST`). It is off under reduced motion only.
- **med:** Scroll-timeline keyframes are not stopped by the global `animation-duration: 0.01ms` override (`global.css:535`). An example is `ChapterLondon.astro:178-196`, which relies only on the JS gate in `StoryScene.astro:36`. Needs checking in the browser.
- **med:** Contrast risks the build gate can't see:
  - `HomeHero.astro:158` `rgb(218 199 181/.8)` over moving glass
  - `BarAfterDark.tsx:155` `text-sand/80`
  - `Doors.astro:91` (/0.9 over art), `:97` (.35), `:98` (Book at opacity .6)
- **med:** Tiny text:
  - 9px at `global.css:524`; 10px at `global.css:639`
  - 11px at `site.css:27`, `BoardingPasses.astro:224`, `JourneyOverlay.tsx:114,120`, `RouteChart.astro:249`
  - 12px at `BoardingPasses.astro:223-256`, `BarAfterDark.tsx:157`, `RoomContactSheet.tsx:162`
- **low:** `tabIndex={0}` on a non-interactive group (`BarAfterDark.tsx:140`).
- **low:** `alt ?? ''` silently drops alt text when data is missing (`MenuBook.tsx:283,604`, `WalkTheRoom.tsx:56`).
- **low:** `.hero-glass` is `role="img"` with an aria-label (`HomeHero.astro:27`) while the inner `<img>` has `alt=""` (`RainHero.astro:21`). It works, but it is fragile.

### 5.4 Mobile
- **med:** Tap targets under 44px: `DishPassport.astro:51` (24px), `InfoPage.astro:132` breadcrumbs (24px), `ChapterRail.astro:107` (28px wide; desktop only).
- **med:** `WalkTheRoom.tsx:52` has `min-h-[440px]`, which is taller than a landscape phone's viewport.
- **med:** Story tracks are sized in `vh` (`ChapterNextStop.astro:27` 450vh/240vh, `StoryScene.astro:12`). They are very long and shift as the URL bar resizes. The hero correctly uses `svh` (`HomeHero.astro:133`).
- **low:** `Goodbye.astro:82` negative clip-path insets risk sideways overflow (only clipped on home, `index.astro:273`). Book is hidden from the phone hero (`HomeHero.astro:168`) and depends on the dock.

### 5.5 Performance
| Page | Largest paint (LCP) candidate | Issue |
|---|---|---|
| `/` | `RainHero.astro:21` poster, webp 640/960, `fetchpriority=high`, inline | **med:** on first visit the Arrival overlay covers it for up to 1.2s (`Arrival.astro:41-44`) |
| `/covent-garden/` | `arrival-bg` preloaded with srcset (`[branch]/index.astro:171,185`) | **med:** `LoopVideo` 800w poster sits on top (`:71,187`, `LoopVideo.astro:14`), giving a soft LCP and a double fetch. **low:** srcset up to 2400w at q80 (`:68`) |
| `/soho/`, `/dubai/` | preloaded hero, or the DXB gate | none |
| `/groups/` | `<Image>` loaded eagerly with high priority (`groups.astro:26`) | none |
| menu, book, info pages | h1 text (both typewriter cuts preloaded, `InfoPage.astro:74`) | none |

- **med:** The first plate is `loading='eager'` but sits in section 4 (`ThePlates.astro:98`).
- **med:** Voyage fetches `public/globe/land-50.json` (298 KB) and `land-110.json` (65 KB) (`Voyage.tsx:143,171`), plus bundles d3-geo. It hydrates one screen early (`index.astro:187`).
- **med:** Home hydrates 4 islands (Voyage, MenuBook with WebGL curl, BarAfterDark, RoomContactSheet). On branch pages the title board is `client:idle` (`[branch]/index.astro:196`).
- **low:** About 40 raw `<img>` built with `getImage` vs 10 `<Image>`/`<Picture>`. Several have no width/height: `BarAfterDark.tsx:147-149`, `RoomContactSheet.tsx:118-120`, `WalkTheRoom.tsx:56`, `ChapterTangra.astro:69`, `StoryComic.astro:88`, `ChapterNextStop.astro:53`, `LightsOn.astro:27`.
- **low:** Source images: `src/assets` is 53 MB and `public/` 1.4 MB. These are build inputs; the shipped files are webp. The `story/food/*.png` files are about 1 MB each at roughly 900px (photos saved as PNG).

  | Size | px | File (`src/assets/images/`) |
  |---|---|---|
  | 1.42 MB | 3200×2458 | `brand/voyage-sea.png` |
  | 1.30 MB | 1845×2575 | `brand/frame.png` |
  | 1.25 MB | 2400×1604 | `covent-garden/gallery-05.jpg` |
  | 1.20 MB | 1983×2733 | `brand/menu-back-map.png` (unused) |
  | 1.12 MB | 900×648 | `story/food/malabar-pan.png` |
  | 1.10 MB | 900×782 | `story/food/sticky-sesame-vegetables.png` |
  | 993 KB | 2688×1520 | `story/layers/wok-street-night.webp` |
  | 974 KB | 2688×1152 | `story/layers/tangra-lane-far.webp` |
- Third-party: only Plausible (deferred, env-gated) and web-vitals (`Analytics.astro:12-17`). Fine.

---

## 6. Animation libraries and scroll listeners

### 6.1 package.json
| Library | Status |
|---|---|
| **Lenis** ^1.3.27 | Present: `src/lib/smooth-scroll.ts:1-2`, started on every page at `Base.astro:85-86` |
| **anime.js** ^4.5.0 | Present: lazy-loaded via `src/lib/anime-lazy.ts:2-4`; used by HomeHero, Arrival, BoardingPasses |
| GSAP / ScrollTrigger | Absent |
| Framer Motion / motion | Absent (mentioned in comments only; `motion-tokens.ts` `EASE` is typed for it) |
| Locomotive, AOS, three.js, Lottie | Absent |

- Other motion code: raw WebGL2 page curl (`src/lib/page-curl-gl.ts`, `page-curl.ts`), WebGL rain (`src/lib/rain-glass.ts`), and a d3-geo canvas globe (`voyage/globe.ts:3`).
- Other dependencies: React 19, Astro 7.4, Tailwind 4.3, clsx, tailwind-merge, web-vitals. Dev: Playwright with axe, Lighthouse, Vitest, sharp.

### 6.2 Where the docs and the code disagree
- `docs/MOTION.md:16-21` says Lenis smooths only a notched wheel, leaves trackpad and touch native, and is off under Pause motion.
- The code smooths wheel and trackpad everywhere, takes over touch in `[data-paced], .story-scene, section.voyage` with `preventDefault`, and stays on in the stories under Pause (`smooth-scroll.ts:5-10`, gate at `:116`, config at `:169-171`).
- MOTION.md also says only `transform` and `opacity` animate. But `fx-draw` animates `stroke-dashoffset` (`global.css:364`), and `room-develop` animates a layer that uses `mix-blend-mode` (`global.css:761`).

### 6.3 Scroll, wheel, touch and resize listeners
| Location | What it does |
|---|---|
| `lib/smooth-scroll.ts:116,169-171` | Lenis with a `virtualScroll` gate; paced wheel and touch in stories |
| `lib/smooth-scroll.ts:186-187,189,209` | Reduced-motion and `fp:motion` toggles; routes anchor clicks and focus jumps |
| `components/scenes/Doors.astro:260` | Scroll → rAF tick (:257) |
| `components/site/ChapterRail.astro:88` | Scroll → rAF chapter tick |
| `components/scenes/HomeHero.astro:68-69` | Scroll and resize → `data-hero-book` (comment at :52) |
| `components/site/LightsOn.astro:100,110-113` | Resize re-measures; scroll listener gated by an IntersectionObserver |
| `components/story/StoryScene.astro:65-88` | Touch, scroll and `scrollend` settle on phones |
| `lib/rain-glass.ts:682-690` | Pauses the rain canvas while scrolling |
| `components/branch/WalkTheRoom.tsx:30,90` | React `onScroll` on a horizontal track |

### 6.4 Observers and rAF loops
- **IntersectionObservers (~25):**
  - lib: `reveal.ts:17`, `prewarm.ts:8`, `rain-glass.ts:663`
  - scenes: `Doors.astro:210,218`, `Voyage.tsx:177`, `BarAfterDark.tsx:90`, `ThePlates.astro:163`, `BoardingPasses.astro:140`, `CurlBook.tsx:107`, `RoomContactSheet.tsx:45`, `MenuBook.tsx:439`
  - site: `Goodbye.astro:59`, `SiteFooter.astro:152`, `LoopVideo.astro:21`, `LightsOn.astro:49,111`, `SiteHeader.astro:183`
  - story: `StoryScene.astro:38`, `StoryComic.astro:179,191`
  - other: `marker-text.tsx:526`, `PlateWall.tsx:94`, `[branch]/menu.astro:447`, `our-story.astro:236`
- **ResizeObservers:** `smooth-scroll.ts:223`, `Doors.astro:274-275`, `Voyage.tsx:183`, `BarAfterDark.tsx:99`, `CurlBook.tsx:66`, `ChapterRail.astro:87`, `LightsOn.astro:102`, `SiteHeader.astro:178`, `marker-text.tsx:522`, `rain-glass.ts:659`, `page-curl.ts:539`.
- **Continuous rAF loops:** `smooth-scroll.ts:63-87` (paced glide), `Voyage.tsx:166-169` (globe, which may `scrollToEl` at :152), `BarAfterDark.tsx:65-68`, `rain-glass.ts:587-627`, `page-curl.ts:396-399`, `Doors.astro:257`.
- **One-shot rAFs:** `HomeHero.astro:67,82`, `GateBoard.astro:80`, `Arrival.astro:114`, `marker-text.tsx:550-551`.

### 6.5 CSS scroll-driven animation and sticky
- **`animation-timeline`:**
  - `global.css`: `:131-137` read line; `:143-149` lights-on; `:156-161` comic panels; `:222-335` story-scene engine, with phone scroll-snap at `:329-333`; `:479-483` voyage snap; `:718-722` hero glass; `:742-782` bar, room and goodbye.
  - pages: `index.astro:284-292` (stacked slides), `our-story.astro:129,161,201`
  - story: `RouteChart.astro:142-154`, `TastingStrip.astro:62-64`, `ChapterLondon.astro:195,199,272,285`
  - No JS `ScrollTimeline` objects.
- **Sticky:**
  - `site.css:35` (header)
  - `global.css:399` (scene stage)
  - `Doors.astro:70`, `Voyage.tsx:258`, `ThePlates.astro:267`
  - `index.astro:317`, `[branch]/menu.astro:236,256,324,332`
  - `InfoPage.astro:145,149`, `groups.astro:144`

### 6.6 Reduced motion and Pause motion
- `tokens.css:109-111` (durations to 0), `global.css:535-542` (`*` safety net), `:552-554` (view transitions), `:668-672` (still layouts), `:788-790` (Pause stops loops).
- Pause state is restored before first paint (`Base.astro:60-61`). `reveal.ts` hides elements pre-paint (`Base.astro:66`), with a 3s failsafe.
- JS `isCalm()` and media-query checks in about 40 files, e.g. `smooth-scroll.ts:19`, `reveal.ts:11`, `Doors.astro:46…308`, `Voyage.tsx:64,108`, `StoryScene.astro:36`.
