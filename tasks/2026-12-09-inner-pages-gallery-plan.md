# Inner pages "gallery walk + cut-outs" Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. Implementers are our `builder` agent; per-task check is `runner`.

**Goal:** Restyle every inner page (branch ×3, menus, book, groups, our story, info ×4, 404) to the approved canvas direction "A · Gallery walk + B's cut-outs"; homepage untouched.

**Architecture:** One shared "gallery kit" (CSS classes in `components.css`, one new surface `surface-sea` in `tokens.css`, four small Astro components in `src/components/gallery/`) carries the look. Pages then swap grounds and wrap existing markup in kit classes. No behaviour, data, script or route changes. Every page keeps its current content and islands.

**Tech Stack:** Astro 7, Tailwind 4 (tokens via CSS custom properties), TypeScript strict. No new dependencies.

**Spec:** Design canvas https://claude.ai/artifact/XCMwLWZHBiJkgVwdGeo4CQ
- Rows 2–3 are the desktop pages. The rows labelled "Tablet · 768" and "Phone · 390" are the responsive targets.
- The blue "Palette" note on the canvas is binding.
- Markup samples live in the scratchpad copy `/private/tmp/claude-502/s/946283984871/scratchpad/canvas2/project/*.dc.html`. Copy their SVG paths and values; don't port their inline styles wholesale.

## Global Constraints

- **Palette 60 · 30 · 10:**
  - 60% grounds: paper `#f6efe4` walls, paper-light `#faf6ef` sheets, sand `#dac7b5` for a quiet change of room.
  - 30% structure: ink `#2c2925` frames, header and type; slate-deep `#465460` sea bands and picture mats.
  - 10% accent: tiger `#f15d3d` for the one action per screen; tiger-deep `#93321b` for small labels on paper.
- **Gold `#cba052` is jewellery only:** thin rules, plaque underline, small text on ink. It is never a ground and never text on slate (3.2:1).
- **Colour roles:** use surface roles (`--fp-*`), never raw hex, in page CSS. New colours go through `tokens.css` so `scripts/check-contrast.ts` measures them.
- **Contrast:**
  - Text needs ≥ 4.5:1 on its real ground.
  - Tiger as a ground carries night or ink-deep text only.
  - Tiger as text only on ink or deep ground (use `tiger-bright`).
- **Homepage untouched:** do not edit `src/pages/index.astro`, `src/components/home3d/**`, or any existing class the homepage uses. Add new classes only. Existing `fp-*` rules are changed only where every user of the rule is an inner page.
- **Motion:** none new. Tilts (`rotate(±1.5deg)`) are static. Cut-outs never animate.
- **Cut-outs:**
  - Decorative: `aria-hidden="true"`, `pointer-events: none`.
  - They must not cause horizontal scroll at 390px: clip with the parent's `overflow: clip` or hide below 640px.
- **Touch and type:** targets ≥ 44px. No emoji. Copy stays as it is on each page today; no invented facts.
- **Done means:** `npm run verify` passes, using Node ≥ 22.23.4. In this checkout that means `PATH=~/.nvm/versions/node/v24.23.0/bin:$PATH`.

## Review Focus

1. **Horizontal overflow at 390px** from cut-outs, tilted frames or thick frame borders. Expect no sideways scroll. Each page task checks `document.documentElement.scrollWidth <= 390`.
2. **Long titles in the gallery head** ("Allergens and dietary needs", "Accessibility" at 280px) must wrap, never overflow. Task 2 checks /allergens/ and /accessibility/ at 320px.
3. **Text sitting directly on `surface-sea`** must use sea roles (paper or sand), never gold or ink. Task 1's contrast check plus a grep in each sea task.
4. **Our story's JS-collapsed hero mode** (`:root.js:not([data-story='comic'])`) must keep its floating mode button readable on the new ground. Task 6 checks both modes.
5. **Interactive pieces still work after restyle:**
   - Menu filter and jump bar (sticky)
   - The book desk's day/time/guests selects pre-filling the provider links
   - The groups form submit and validation

   Each owning task re-runs its interaction in the browser.

---

## File Structure

**Create** — the gallery kit in `src/components/gallery/`:
- `GalleryHead.astro`: centred page head with kicker, caps title, diamond rule, spoken line, and an optional lamp.
- `Lamp.astro`: the brass lamp SVG.
- `Peaks.astro`: the cut-out mountain edge SVG.
- `Cutout.astro`: decorative momo, chilli, chopsticks or stamp.

**Modify:**
- `src/styles/tokens.css`: add `.surface-sea`.
- `src/styles/components.css`: kit classes.
- `src/layouts/InfoPage.astro`: grounds and head.
- Pages:
  - `src/pages/[branch]/index.astro`
  - `src/pages/[branch]/menu.astro`
  - `src/pages/book.astro`
  - `src/pages/groups.astro`
  - `src/pages/our-story.astro`
  - `src/pages/404.astro`

---

### Task 1: Gallery kit (tokens, classes, components) + styleguide proof

**Files:**
- Modify: `src/styles/tokens.css`. Add `.surface-sea`, with the same keys as the `.surface-night` block (around line 119), and add it to the `:is(...)` ground/colour rule around line 214.
- Modify: `src/styles/components.css`. Add the kit classes after `.fp-page-head`.
- Create: the four files in `src/components/gallery/`.
- Modify: `src/pages/styleguide/` index page. Add one "Gallery kit" section that shows each piece, so it is reviewable in isolation.

**Interfaces (Produces):**
- **CSS classes:**

  | Class | What it does |
  |---|---|
  | `.fp-grain` | Adds the paper-grain `background-image` over the surface's `--fp-bg`: two repeating-linear-gradients from canvas `.wall`. |
  | `.fp-wood` | Ink-wood grain for desk bands: canvas `.wood`. |
  | `.fp-frame` | `border: clamp(10px,2vw,18px) solid var(--color-ink)`; `padding: clamp(8px,1.6vw,18px)`; `background: var(--frame-mat, var(--color-paper-light))`; `box-shadow: 0 26px 40px -20px rgb(13 11 9 / .7)`. |
  | `.fp-frame--slate` | Sets `--frame-mat: var(--color-slate-deep)`. |
  | `.fp-plaque` | Inline-block; ink ground, paper text, `border-bottom: 3px solid var(--color-gold)`; caps 13px, `.24em` tracking, padding 10px 18px. |
  | `.fp-tilt-l` / `.fp-tilt-r` | `rotate: -1.5deg` / `1.5deg`; set to `0` under 640px. |
  | `.fp-sheet-shadow` | `box-shadow: 0 30px 50px -24px rgb(0 0 0 / .8)`. |

- **`.surface-sea` roles:**

  | Role | Value |
  |---|---|
  | `--fp-bg` | slate-deep |
  | `--fp-fg` | paper |
  | `--fp-fg-muted` | sand |
  | `--fp-label` | sand |
  | `--fp-link`, `--fp-link-hover` | paper |
  | `--fp-rule` | `rgb(250 246 239 / .3)` |
  | `--fp-rule-strong` | paper |
  | `--fp-action-bg` | tiger |
  | `--fp-action-fg` | night |
  | `--fp-field-bg` | paper-light |
  | `--fp-field-fg` | ink |
  | `--fp-ring` | paper |

  Copy any other keys `.surface-night` defines, with values that pass.
- **`<GalleryHead kicker: string; title: string; line?: string; lamp?: boolean; as?: 'h1' | 'h2' />`:**
  - Centred.
  - The kicker uses `.fp-caps` in `--fp-label`.
  - The title uses `.fp-display`.
  - The diamond rule is decorative, `aria-hidden`, 220px wide in `--fp-fg`.
  - The line uses `.fp-spoken`.
  - When `lamp` is set, the `Lamp` sits above the kicker.
- **`<Lamp class?: string />`:** the 120×56 SVG from canvas `Book.dc.html`. Colours: ink-deep body, tiger-deep shade, paper glow at .55.
- **`<Peaks fill: string; flip?: boolean; class?: string />`:** the 1440×60 path from canvas `Main.dc.html`. Absolutely positioned at the top of its parent (bottom when `flip`), full width, `preserveAspectRatio="none"`, height 60px. `fill` is a CSS colour value, e.g. `var(--color-paper-light)`.
- **`<Cutout kind: 'momo' | 'chilli' | 'chopsticks' | 'stamp'; label?: string; class?: string />`:**
  - SVGs come from canvas `DirB.dc.html`.
  - `stamp` renders a rotated round stamp showing `label`.
  - Always `aria-hidden="true"` with `pointer-events: none`.
  - Hidden below 640px.

- [ ] **Step 1:** Add `.surface-sea` to `tokens.css` and run `npm run test:contrast`.
  - Expected: all pairs pass, and the surface count goes up by 1.
  - If a pair fails, change that role's value; never lower the minimum.
- [ ] **Step 2:** Add the kit classes to `components.css` and create the four components with the props above.
- [ ] **Step 3:** Add the styleguide section showing:
  - GalleryHead with a lamp, on `surface-paper fp-grain`
  - a `.fp-frame` and a `.fp-frame--slate` around a 4:3 box
  - a `.fp-plaque`
  - Peaks on a `surface-sea` block
  - all four Cutouts
- [ ] **Step 4:** Run `npm run dev` (preview "astro-dev") and open `/styleguide/` at 1440 and 390.
  - Expected: every piece renders.
  - Expected: no sideways scroll at 390. Check `document.documentElement.scrollWidth <= 390`.
- [ ] **Step 5:** Run `npm run verify`. Expected: all ok.
- [ ] **Step 6:** Commit with message `feat(gallery): kit — surface-sea, frame, plaque, head, lamp, peaks, cutouts`.

---

### Task 2: InfoPage grounds and head (covers book, groups, menus, allergens, privacy, accessibility, booking terms)

**Files:**
- Modify: `src/layouts/InfoPage.astro`
- Modify: the `ground=` prop in `src/pages/book.astro`, `groups.astro` and `[branch]/menu.astro`

**Interfaces:**
- Consumes: `GalleryHead` and `.fp-grain` / `.fp-frame` from Task 1.
- Produces: the `ground` prop becomes `ground?: 'wall' | 'desk'`, default `'wall'`.
  - `'wall'` = `surface-paper fp-grain`.
  - `'desk'` = the head on `surface-paper fp-grain`, then the body on `surface-night fp-wood`. This is the book page.
  - The old values `paper-light | paper | deep` are removed.
  - Callers: book → `desk`; groups and menus → `wall`.

- [ ] **Step 1:** Replace the `<header class="fp-page-head info-head">` block with `<GalleryHead kicker={kicker} title={heading} line={intro} lamp={ground === 'desk'} />`. Keep `updated` as a line below the head, and keep the crumbs above it.
- [ ] **Step 2:** For `layout="doc"`, wrap `.info-desk` in `<div class="fp-frame fp-frame--slate"><div class="surface-paper-light info-notice">…</div></div>`.
  - `.info-notice` padding: `clamp(28px,5vw,56px) clamp(20px,5vw,64px)`.
  - `.in-short`: paper-light ground, 3px ink border, `8px 8px 0` ink shadow.
- [ ] **Step 3:** Change the ground classes per the Interfaces block, and update the three callers.
- [ ] **Step 4:** Check in the browser at 1440, 768 and 390:
  - Pages: /allergens/, /privacy/, /accessibility/, /booking-terms/, /book/, /groups/, /soho/menu/
  - At 320px, /accessibility/ and /allergens/ titles wrap with no overflow.
  - There is no sideways scroll.
- [ ] **Step 5:** Run `npm run verify`, then commit with message `feat(pages): info pages as framed notices on the gallery wall`.

---

### Task 3: Menus — framed menu card

**Files:**
- Modify: `src/pages/[branch]/menu.astro` (its markup and `<style>` only)

**Interfaces:**
- Consumes: `.fp-frame--slate`, `Cutout`, and `.fp-plaque` styling from Task 1.

- [ ] **Step 1:** Change `.menu-list`:
  - It becomes `fp-frame fp-frame--slate`, with an inner `surface-paper-light` sheet.
  - Remove its old `2px ink border + 8px shadow`.
  - Add `<Cutout kind="chilli" />` at the frame's top-right, inside an `overflow: clip` wrapper.
- [ ] **Step 1b:** Flank the menu page title with the two brand tiger heads:
  - Left: `src/assets/images/brand/tiger-head-left.png`. Right: `tiger-head-right.png`.
  - Use `astro:assets` `<Image>` with `alt=""` (decorative) and `width: clamp(40px, 7vw, 110px)`, in a centred flex row `gap: clamp(12px, 2vw, 32px)` around the `<h1>`.
  - This needs a `GalleryHead` slot or prop, `flank?: boolean`, that adds the pair. Pass it from menu.astro through InfoPage as `flankLogos`.
  - On paper the ink art needs no filter. Check that the title plus both heads fit at 320px.
- [ ] **Step 2:** Dish rows: add a dotted leader between the name block and the price:
  - `flex: 1 1 40px; border-bottom: 2px dotted var(--fp-rule-strong); opacity: .5; translate: 0 -6px`
  - `aria-hidden` on the leader.
  - Keep the existing tag markup.
- [ ] **Step 3:** Change the menu chips, jump links and pick bar:
  - Selected state: `--fp-selected-*` becomes an ink ground with paper text.
  - Unselected state: a paper-light ground with a 2px ink border.
  - All stay ≥ 44px tall.
- [ ] **Step 4:** Check in the browser at 1440, 768 and 390:
  - The sticky pick bar still sticks.
  - Filter still filters, and jump still scrolls.
  - No sideways scroll.
- [ ] **Step 5:** Run `npm run verify`, then commit with message `feat(menu): framed menu card with leaders and plaques`.

---

### Task 4: Book — maître d's desk

**Files:**
- Modify: `src/pages/book.astro` (its `<style>` and wrapper markup only; the script is untouched)

- [ ] **Step 1:** Change `.desk-when`:
  - It becomes a `surface-paper-light fp-sheet-shadow` sheet, pulled up over the desk band with `margin-top: calc(-1 * var(--space-8))`.
  - Add `<Cutout kind="chopsticks" />` on its top-left edge.
- [ ] **Step 2:** The ledger rows (`.fp-ledger.desk`) sit on the desk band and read through `surface-night` roles. Make sure no hardcoded ink text remains.
- [ ] **Step 3:** Check in the browser at 1440, 768 and 390:
  - Changing day, time or guests still updates each "Book at …" link (inspect its `href`).
  - No sideways scroll.
- [ ] **Step 4:** Run `npm run verify`, then commit with message `feat(book): the desk — lamp head, paper form on the wood band`.

---

### Task 5: Groups — long table and invitation card

**Files:**
- Modify: `src/pages/groups.astro`

- [ ] **Step 1:** Under the head, add the long-table SVG from canvas `Groups.dc.html`:
  - `role="img"`, `aria-label="A long table set for a feast, chairs on both sides"`
  - `width: min(100%, 1000px)`
  - Colours through tokens.
- [ ] **Step 2:** Set-menu / feast cards (existing markup) get `fp-frame` with `--frame-mat: var(--color-paper)`, and `fp-tilt-l` / `fp-tilt-r` alternately.
- [ ] **Step 3:** The enquiry section (`.pd-sheet`):
  - It goes on `surface-sea`.
  - The sheet itself is `surface-paper-light` with `outline: 10px solid var(--color-paper-light)`, a 2px ink border, and `fp-tilt-l`.
  - Add `<Cutout kind="stamp" label="FATT & PUNDIT" />` at its top-right.
- [ ] **Step 4:** Check in the browser at 1440, 768 and 390:
  - The form's required-field messages still show.
  - Submit still runs its existing handler.
  - No sideways scroll.
  - Grep the sea section for gold or ink text: there should be none.
- [ ] **Step 5:** Run `npm run verify`, then commit with message `feat(groups): long table, framed feasts, invitation card on the sea`.

---

### Task 6: Branch pages (Soho, Covent Garden, Dubai)

**Files:**
- Modify: `src/pages/[branch]/index.astro` (its markup classes and `<style>` only)

- [ ] **Step 1:** The arrival hero and street sign stay as they are. Change the chapter rhythm:

  | Chapter | Ground |
  |---|---|
  | `#eat` | `surface-paper fp-grain` |
  | `room` | stays ink |
  | `#visit` | `surface-sea`, with `<Peaks fill="var(--color-paper)" />` at the top |
  | `#london` / others | `surface-paper` on a sand-tinted ground (`--fp-bg: var(--color-sand)` is not allowed; use `surface-day`, which is sand) |

  Remove the `.chapter { border-top: … --fp-hair-gold }` rule: the change of ground now separates the chapters.
- [ ] **Step 2:** Dish pictures in `#eat`:
  - Wrap each in `fp-frame` and alternate `fp-tilt-l` / `fp-tilt-r`.
  - Captions become `.fp-plaque` style: ink ground, paper text, gold underline.
  - `.sig-ticket` keeps its paper-light surface.
- [ ] **Step 3:** In `#visit`, put the hours `dl` on a `surface-paper-light` card with a `10px 10px 0` ink-deep shadow. Address and links read through the sea roles.
- [ ] **Step 4:** Other-room postcards get `fp-frame` with `fp-tilt-l` / `fp-tilt-r`.
- [ ] **Step 5:** Check in the browser:
  - /soho/, /covent-garden/ and /dubai/ at 1440, 768 and 390.
  - The islands (TonightBoard, WalkTheRoom, PlateWall) still render and respond.
  - No sideways scroll.
- [ ] **Step 6:** Run `npm run verify`, then commit with message `feat(branch): gallery wall chapters, framed dishes, sea visit band`.

---

### Task 7: Our story and 404

**Files:**
- Modify: `src/pages/our-story.astro`
- Modify: `src/pages/404.astro`

- [ ] **Step 1:** In our-story:
  - `.story-hero` goes from `surface-deep` to `surface-paper fp-grain`. Replace `.story-head` with `<GalleryHead>`, keeping the same text and ids.
  - `.story-body` goes from sand to `surface-paper fp-grain`.
  - The end section goes to `surface-night`: a tiger primary button and a paper outline button.
  - Leave the comic panels and their art as they are.
- [ ] **Step 2:** Make sure the JS-collapsed hero mode still hides the head and keeps the `.story-mode` button readable: `rgb(26 23 20 / .85)` ground with paper text.
- [ ] **Step 3:** 404:
  - `main.lost` goes from `surface-deep` to `surface-sea`.
  - Add `<Peaks>` twice at the bottom: `fill="var(--color-ink)"` with `opacity .55`, then a flipped `fill="var(--color-ink-deep)"`.
  - The kicker label stays.
  - The tag keeps `surface-day`.
- [ ] **Step 4:** Check in the browser at 1440, 768 and 390:
  - /our-story/ in both modes; toggle "Read as a comic".
  - /does-not-exist/ returns 404 and renders.
  - No sideways scroll.
- [ ] **Step 5:** Run `npm run verify`, then commit with message `feat(story,404): gallery wall story frame, sea and peaks 404`.

---

### Task 8: Whole-branch check and ship

- [ ] **Step 1:** Runner pass:
  - Run `npm run verify`.
  - Run `node scripts/smoke-booking.mjs` against `astro preview` on :4321.
  - Expected: all ok.
- [ ] **Step 2:** Browser sweep of every inner route at 1440, 768 and 390. Screenshot each and compare against the canvas rows.
- [ ] **Step 3:** Confirm the homepage is untouched:
  - `git diff main --stat -- src/pages/index.astro src/components/home3d` shows nothing.
  - Screenshot / at 1440 and compare with main.
- [ ] **Step 4:** Reviewer agent on `git diff main`. Fix real gaps.
- [ ] **Step 5:** Push the branch, open a PR, and merge on the user's go-ahead.
