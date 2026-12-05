# Fatt Pundit design system

**Sources**
- `docs/brief-02.md`: the redesign brief.
- `docs/audit-01.md`: the audit.
- B3 Designers brand guidelines, Aug 2026, as encoded in `src/styles/global.css:7-57` and `docs/CLIENT-INPUTS.md:97-100`.

**References** (from the brief):
- endspeciesism.org: scroll storytelling, for Our Story
- tonemaki.com, tigranz.com: restaurant feel and layout
- landonorris.com: motion polish
- cta.gallery, navbar.gallery: CTA and nav patterns

**Rules of this document**
- The brand is fixed: logo, colours, fonts and tone are **not** up for redesign. This file names the tokens that already exist; it does not invent new hues.
- Code is the source of truth:
  - `src/styles/global.css`: brand palette and fonts
  - `src/styles/tokens.css`: foundation and semantic tokens
  - `src/styles/components.css`: the `fp-` components
  - `src/lib/motion-tokens.ts`: motion values for JS
- If this file and the code disagree, fix one in the same change.

---

## 1. Colour tokens

### Brand palette
Defined in `global.css:19-40` (`@theme`). Brand hues only. Darker and lighter shades of a brand hue are allowed for contrast; new hues are not (`CLIENT-INPUTS.md:100`).

| Token | Hex | Role |
|---|---|---|
| `ink` | #2c2925 | Text, night surface |
| `ink-deep` | #1a1714 | Deep surface, text on tiger |
| `night` | #0d0b09 | Cinema backgrounds (the door) |
| `tiger` | #f15d3d | **Fill only:** the primary button and stamps. Never text on a light surface. |
| `tiger-deep` | #93321b | Accent, link and label text on light surfaces |
| `tiger-bright` | #f5836a | Accent and link text on dark surfaces |
| `gold` | #cba052 | Labels and focus ring on dark; gold surface. HEX is used where the guidelines' HEX and RGB disagree (`global.css:17`) |
| `gold-deep` | #6b4c18 | Warning text on light |
| `sand` | #dac7b5 | Day surface (the page default), text on ink |
| `slate` / `slate-deep` / `slate-bright` | #758591 / #465460 / #a9b6bf | Cool accent; `slate-deep` is success text |
| `paper` / `paper-light` | #f6efe4 / #faf6ef | "The ledger" editorial surfaces, fields |

### Semantic roles per surface
Components ask for a **role** (`--fp-fg`, `--fp-link`, `--fp-action-bg`…), never a brand colour. Put a surface class on the container (`tokens.css:117-302`). Ratios below are measured by `node scripts/check-contrast.ts --all`: **150 of 150 pairs pass WCAG 2.2 AA**, and the build fails if one drops.

| Surface | Use | fg on bg | muted | link / accent | label | Primary button (fg/bg) | Focus ring |
|---|---|---|---|---|---|---|---|
| `day` (`:root`, sand) | Default page | #2c2925/#dac7b5 **8.83** | 5.67 | #93321b **4.73** (tightest pair) | 4.73 | #1a1714/#f15d3d **5.42** | 8.83 |
| `surface-paper` | Ledger sections, postcards | #2c2925/#f6efe4 **12.67** | 6.53 | 6.78 | 6.78 | 5.42 | 12.67 |
| `surface-paper-light` | Tickets, fields, menus | #2c2925/#faf6ef **13.43** | 6.93 | 7.19 | 7.19 | 5.42 | 13.43 |
| `surface-night` | Bar, footer, door lead-in | #dac7b5/#2c2925 **8.83** | 7.69 | #f5836a **5.75** | gold 5.99 | 5.42 | gold 5.99 |
| `surface-deep` | Our Story, cinema | #f6efe4/#1a1714 **15.63** | 9.49 | 7.09 | 7.39 | 5.42 | 7.39 |
| `surface-gold` | Stamps, tickets, accents | #1a1714/#cba052 **7.39** | 5.99 | 7.39 | 7.39 | #dac7b5/#2c2925 **8.83** | 7.39 |

**Text over images or video** (hero, door, story) is not covered by the build check. It needs a scrim or a solid plate that keeps 4.5:1 against the lightest frame. Audit cases to fix:
- `HomeHero.astro:158`
- `BarAfterDark.tsx:155`
- `Doors.astro:91,97,98`

---

## 2. Type, spacing, radius, shadows

### Type
- **Families**, per guidelines p.20–21:
  - American Typewriter (`--font-display/body/label`): Regular 400, Semi Bold 600, Bold 700.
  - Lora Medium Italic (`--font-note`): the one "spoken" line per section.
  - Nothing else, and no faked weights (`font-synthesis: none`).
- **Semi Bold 600** needs the licensed file. Until it arrives, 600 renders as Bold. Buying the licence is a launch blocker (`docs/HANDOVER.md:35`).
- **Tracking:** titles and subtitles 0.1em; copy 0.05em.
- **Steps:** fluid between 390px and 1440px viewports (`tokens.css:20-42`).

| Step | Size | Line height | Use |
|---|---|---|---|
| `--step-display-xl` | 52 → 140px | 0.92 | Home hero, Bold caps |
| `--step-display` | 44 → 92 | 0.92 | Branch name, Bold caps |
| `--step-h2` | 38 → 86 | 0.98 | Section headline, Semi Bold, sentence case |
| `--step-h3` | 22 → 32 | 1.05 | Object title, Bold caps |
| `--step-h4` | 19 → 22 | 1.25 | Ledger row, tag title |
| `--step-spoken` | 20 → 30 | 1.3 | Lora line |
| `--step-body` | 17 → 19 | 1.55 | Body; measure 32.7em (about 64 characters) |
| `--step-small` / `--step-label` / `--step-fine` | 15→16 / 14→15 / 14 | 1.45 | UI, labels, captions |
| `--step-tag` | 12 → 13 | — | Tracked caps **on objects only**. Nothing smaller anywhere (audit found 9–11px) |

- **Page titles** use `--step-display`, never the h2 style (audit fix: `InfoPage.astro:85`).
- **One visible h1 per page**, which is also the semantic h1.

### Spacing
- 4px base, `--space-1` to `--space-10` = 4, 8, 12, 16, 24, 32, 48, 64, 96, 128 (`tokens.css:45-46`).
- **Section rhythm:**
  - `--section-pad` 64 → 128 (top and bottom of every section)
  - `--section-gap` 36 → 56 (headline to content)
  - No per-section `clamp()` values.
- **Grid:**
  - 4 / 8 / 12 columns; `--grid-max` 1320; `--grid-margin` 20 → 80; `--grid-gutter` 16 → 24.
  - **Breakpoints**, the only three: `640px` (tablet) and `1024px` (desktop), always written as `min-width`.
  - Retire 599, 639, 641, 760 and 900 (audit §5.2).
- **Tap targets:** at least 44 × 44 (`--target-min`); buttons 50 / 44 tall.

### Radius
- The ledger is **square**: `--radius-0: 0` for buttons, cards, fields and dialogs.
- Two exceptions, to be added as tokens:
  - `--radius-pill: 999px`: status pills (`OpenNowPill`) and the Book button on phones.
  - `--radius-object: 4px`: printed objects such as tickets, receipts and boarding passes.
- Replace the ad-hoc 3, 6, 10 and 22px values (audit §4.5).

### Shadows
Print-like hard offsets with no blur. Blurred shadows repaint during scroll scenes.

| Token | Value | Use |
|---|---|---|
| `--lift-1` | 3px 3px 0 rgb(26 23 20/.35) | Hover on cards and tickets |
| `--lift-2` | 6px 6px 0 rgb(26 23 20/.35) | Raised object, postcard |
| `--lift-3` | 8px 8px 0 rgb(0 0 0/.45) | Dialog, drawer |
| `--shadow-photo` | 0 10px 28px rgb(44 41 37/.28) | **Only** a photo lying on the page, on static layers |

---

## 3. Components
All live in `components.css`. Reuse them before writing CSS.

### Buttons (`.fp-btn`, `components.css:84-97`)
- **Primary** (`--primary`): tiger fill, ink-deep text, 5.42:1. **Only one primary button per view, and it books.**
- **Outline** (default): 2px control border; inverts on hover.
- **Text** (`--text`): underlined 2px with a 5px offset; for secondary actions.
- **Small** (`--sm`): 44px tall, used in the header.
- **States:**
  - Hover: lifts 2px and gets a 4px hard shadow.
  - Press: 60ms, darkens to 80%.
  - Focus: 3px ring with 3px offset, colour `--fp-ring`.
  - Disabled: 0.45 opacity.
- **Labels** say where the action goes: "Book at Soho", not "Book now".

### Booking button
- Every Book link reads `branches.json` → `booking.{provider,url}`. The placeholder state (Dubai, and Covent Garden until the SevenRooms URL arrives) shows "Bookings open soon", driven by config.
- **Desktop:** a primary `--sm` button in the header.
- **Phone:** the Book slot in the dock.
- It is never inside an animated layer, never hidden by an intro, and never a pop-up.

### Cards
- **Postcard** (`.fp-postcard`, paper surface): location card with photo, name, street, `OpenNowPill`, and a "Visit {name}" link. The whole card is one link, at least 44px.
- **Ticket** (`.fp-ticket`, paper-light body, gold stub): a signature dish or a pass. Uses `--radius-object`.
- **Ledger row** (`.fp-ledger`, `.fp-facts`, `.fp-hours`): hairline 1px rules, number in `--fp-label`, hover tint. Used for hours, menus and the booking desk.
- **Images:**
  - AVIF/WebP through `astro:assets` `<Image>` / `<Picture>`, always with width and height.
  - Below the fold: `loading="lazy"`.
  - Alt text comes from data and is never a silent `alt ?? ''`.

### Navigation (`SiteHeader.astro`)
- Sticky, `--header-h` 72px, `--z-sticky`. It hides on scroll down and returns on scroll up **only outside the two dramatic moments**; the Book button stays reachable.
- **Desktop items:** Soho · Covent Garden · Dubai · Menus (popover by branch) · Our story · Groups · Book.
- **Phone:** wordmark plus an index button **labelled "Index"** (not "Menu", audit fix 5), and the dock: Menus · Call · Groups · Book.
- **Two-tap rule:** menu, hours and address for any branch are at most 2 taps from any page.
- The wordmark is always the approved namemark artwork (`Namemark.astro`), never typed text.

### Footer (`SiteFooter.astro`, night surface)
- One card per room: status, address, phone, Book / Menus / Directions, and an "All hours" disclosure.
- Index links, social, the legal row, "Pause motion" and "Back to top".
- The Goodbye bill holder appears on Home only. It may animate; the room cards never do.

---

## 4. Motion

**Principle:** physical, not atmospheric. Dramatic in **two places only**:
1. **The door:** scroll opens the doors into Our Story.
2. **`/our-story/`:** layered, pinned, scroll-driven scenes.

Everywhere else motion is subtle. Hero food and interior layers, location cards and section dividers get parallax and reveals, and nothing more.

### Parallax layers
| Layer | Speed | Content |
|---|---|---|
| Background | **0.2×** | Sky, wall, room plate, map |
| Mid | **0.5×** | Props, steam, food, set pieces |
| Foreground | **1×** | Text, the Book button, the primary subject. Moves with the page, never offset |

- **How a layer moves:** offset = `(1 − speed) × scroll progress`, clamped to the cap below.
- **Caps:**

  | | Desktop | Mobile (< 640px) |
  |---|---|---|
  | Subtle sections | **40px** | **30px** |
  | Dramatic moments (door, Our Story) | up to **80px** | **30px** |

- **Driver:** CSS `animation-timeline: view()` / `scroll()` (already used, e.g. `global.css:222-335`), with no JS listener. A JS fallback, if needed, uses one rAF and one IntersectionObserver per scene.
- **Smooth scroll:** native everywhere else. Lenis is limited to the two dramatic moments (brief fix 3).

### Allowed properties
- **Only `transform` (translate, scale, rotate) and `opacity`.**
- Never `top`, `left`, `width`, `height`, `margin`, `background-position`, `filter`, `clip-path` or `stroke-dashoffset` (retires `fx-draw`, `global.css:364`).
- `will-change: transform` only while a scene is on screen.

### Easing and durations
Defined in `tokens.css:78-106`, mirrored in `motion-tokens.ts`.

| Token | Value | Use |
|---|---|---|
| `--dur-press` | 60ms | Press down |
| `--dur-fast` | 200ms | Hover, focus, state change |
| `--dur-panel` | 260ms | Drawer, sheet, stamp landing |
| `--dur-spring` + `--curve-spring` | 460ms | A stamp or object with weight (transform only) |
| `--dur-story` | 900ms | A reveal inside a scene |
| `--dur-story-long` | 1200ms | A long mechanism (doors opening off-scroll, receipt printing) |
| `--stagger` / `--rise` | 60ms (at most 6 items) / 24px | Sibling reveals |

| Curve | Value | Use |
|---|---|---|
| `--curve-out` | cubic-bezier(0.23, 1, 0.32, 1) | Default arrival |
| `--curve-in` | cubic-bezier(0.5, 0, 0.75, 0) | Leaving |
| `--curve-in-out` | cubic-bezier(0.65, 0, 0.35, 1) | Scroll-linked and long mechanisms |
| `--curve-panel` | cubic-bezier(0.2, 0.8, 0.2, 1) | Drawers, covers |
| `--curve-stamp` | cubic-bezier(0.2, 1.4, 0.4, 1) | Overshoot, transform only |

Scroll-linked motion uses `linear` or `--curve-in-out` mapped to scroll; it never runs on a timer.

### Reduced motion and Pause motion
`prefers-reduced-motion: reduce` or the footer's "Pause motion" gives:
- **Parallax off.** Every layer sits at offset 0 in a static layout, and all durations are 0 (`tokens.css:109-111`).
- **Every scroll-timeline is behind a guard.** Write `@media (prefers-reduced-motion: no-preference) { … animation-timeline … }`, because the 0.01ms override does not stop scroll timelines (audit fix 4).
- **The door** shows the open doors and a plain "Our story" link.
- **Our Story** shows the comic panels with the full text.
- **Lenis off.** Loops stop. Content is never hidden waiting for a reveal.

### Must never be delayed
- **Hero text and the hero (LCP) image paint at once:**
  - No intro overlay above them (retire the first-visit Arrival delay, `Arrival.astro:41-44`).
  - No `opacity: 0` start state.
  - No reveal on the h1.
  - The LCP image is preloaded with `fetchpriority="high"`, never lazy-loaded, and never under a poster or video (`[branch]/index.astro:71,187`).
- **The Book button, menus, hours and address** are never animated in, hidden by a scene, or delayed.

### Performance gates
- Lighthouse mobile ≥ 90.
- LCP < 2.5s.
- CLS < 0.05 (stricter than the brief's 0.1).
- 60fps scroll on mobile, measured with WebGL on.
- Check with `node scripts/perf-budget.mjs`, after raising its budget (`:42`) and adding the menu, story, book and groups pages.
