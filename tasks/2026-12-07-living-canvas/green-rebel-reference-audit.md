# Green Rebel reference audit

Phase 01 research for the Fatt Pundit homepage. Date: 7 Dec 2026.
Subject: https://www.greenrebel.ca/ (motion and layering reference). Secondary: https://hoppersrestaurants.com/ (hospitality usability).

**Legend**
- **[V]** Verified: read in the delivered HTML, CSS or JS, or measured in a browser.
- **[A]** Assumption: inferred and not measured.

**Rules followed**
- No Green Rebel source code or assets are copied into this repo.
- Code is described in prose. Short identifiers such as class names and attribute names are quoted only to point at the evidence.
- The screenshots in `evidence/` are kept for internal reference only.

## 0. Method and coverage

| Step | Tool | Result |
|---|---|---|
| Page inventory | Scrape of the homepage links, then `curl` of each page | 10 public pages: home, menu, order-now, rebel-bowl, about, catering, catering-faq, contact, privacy, careers [V] |
| Delivered code | `curl` of `css/main.min.css` (68 KB), `js/main.min.js` (6 KB) and `js/scroll.min.js` (12 KB) | Read and analysed [V] |
| Live behaviour | In-app browser at 1440×900, 768×1024 and 375×812; `getComputedStyle` probes; scroll positions 0, 1.1 and 2.2 viewport heights | Screenshots in `evidence/green-rebel/` [V] |
| Asset weights | `HEAD` requests | Video 15.8 MB, `carrot.png` 440 KB, poster 46 KB [V] |
| Scroll recordings | — | **Not captured.** The in-app browser cannot record video. A GIF recording needs the Chrome extension, so this is an open item. |
| Inner pages, visual | — | Only the homepage was screenshotted. The inner pages were analysed from HTML and CSS only. |

**Evidence files**
- `01-desktop-1440-hero.jpg`
- `02-desktop-1440-menu-panel.jpg`
- `03-desktop-1440-catering-rebelbowl.jpg`
- `04-tablet-768-hero.jpg`
- `05-mobile-375-hero.jpg`
- `06-mobile-375-catering.jpg`

## 1. Stack and architecture [V]

- **Platform:** a custom WordPress theme. The footer reads "© 2016", so the build is about 10 years old.
- **Libraries:**
  - jQuery and jQuery UI.
  - Swiper: the hero headline slider.
  - skrollr: shipped as `scroll.min.js`; it drives keyframe-based scroll animation.
  - Google Maps JS: on the contact page.
- **No 3D:**
  - No WebGL, canvas or three.js.
  - The 5 `perspective` rules in the CSS belong to Swiper.
- **All "depth" is 2D layering.** Absolutely positioned PNG cut-outs sit over textured photo grounds.
- **No `<img>` elements on any page.** Every image is a CSS background, which has two consequences:
  - no alt text;
  - no responsive `srcset`.

## 2. Effect inventory

Each row gives the page, the evidence, the technique, the observed behaviour and the adaptation for Fatt Pundit.

### E1. Full-bleed background video hero (Home)
- **Evidence:** `01`, `04`, `05`.
- **Technique [V]:**
  - A `<video>` with autoplay, muted and loop. It holds a 15.8 MB MP4 and a 46 KB poster.
  - A 45% warm-black overlay sits on top.
  - The section is 120vh tall, with a 700px minimum.
- **Behaviour [V]:**
  - On tablet and phone the video is hidden and a still photo is used instead.
- **Adapt:** we already have the hero film, with its poster as the LCP image. Keep one idea: a warm, low-alpha scrim under the type. Do **not** copy the weight; our budget is LCP < 2.5s.

### E2. Rotating headline slider (Home)
- **Technique [V]:**
  - Swiper with 4 headlines, looped.
  - Autoplay every 6000ms with a 500ms transition.
  - Arrow buttons; touch dragging is off.
  - Only initialised above 960px. Below that, one static headline shows.
- **Issues [V]:**
  - No pause control.
  - Looping duplicates the slides, so the DOM holds 10 headlines and screen readers hear each one twice.
- **Adapt:** no. One h1 per page, which our rules already require.

### E3. Header from transparent to solid (all pages)
- **Technique [V]:**
  - A jQuery scroll listener adds a `scroll` class once scrollTop passes 5% of the viewport height.
  - The solid state is a dark walnut fill with a hard black shadow.
  - The menu margins tighten.
  - Transitions are `.25s ease-out`.
  - Link hover turns a light tan.
- **Phone [V]:** a hamburger toggles an `open` class.
- **Adapt:** our glass nav (branch `feat/home-glass-nav`) already does this better. Keep the threshold: go solid within the first 5–10% of the viewport.

### E4. Cut-out produce on parallax tracks (Home, Rebel Bowl, About): the signature effect
- **Evidence:** `01` (basil at the bottom edge), `02` (carrots top right, beet on the paper), `03` (chard).
- **Technique [V]:**
  - skrollr keyframes on absolutely positioned `<div>`s with transparent PNG backgrounds.
  - Each layer has two keyframes, at page top (`data-0`) and an element-relative end (`data-top-bottom`).
  - skrollr interpolates `top`, `left`, `right` or `bottom` as a percentage between them.
- **Ranges [V]:**

  | Page | Layers | Ranges |
  |---|---|---|
  | Home | 5 | carrot −20%→−80%; pumpkin −50%→30%; **text block** 70%→40%; beet 60%→−30%; small carrot −80%→15% |
  | Rebel Bowl | 5 | Also moves on the horizontal axis; the avocado slides in from the right (−30%→15%) |
  | About | 4 | pepper 60%→120%; mushroom 40%→−35%; radish 100%→−20%; roller −50%→0 |

- **Observed:** layers move at different speeds and some in **opposite directions**, rising while others fall, which gives a strong sense of objects drifting past. The text also drifts.
- **Exact range [A]:** skrollr's "top-bottom" anchor means the end keyframe is reached when the element's top meets the viewport's bottom. The exact scroll window per layer was not measured.
- **Cost [V]:**
  - Layout properties are animated.
  - skrollr also runs `smoothScrolling` for 1000ms, which hijacks the scroll.
- **Gate [V]:** only initialised when the window is wider than 1180px.
- **Adapt: yes, this is the core idea, rebuilt properly:**
  - Brand cut-outs on three depth bands.
  - `transform` only, driven by CSS `animation-timeline: view()`.
  - **Text never moves.**
  - Opposite-direction drift for at most one prop per chapter.

### E5. Paper panels laid on a dark table, broken by objects (Home)
- **Evidence:** `02`, `03`.
- **Technique [V]:**
  - Panels 75% wide and 70–85vh tall, absolutely placed half off-centre, alternating left and right.
  - The panels are kraft-paper and wood photographs.
  - A huge 150px blurred black shadow under each panel.
  - A dark wood or chalkboard ground behind.
- **Observed:** produce cut-outs break the panel edges, which reads as a still life on a table.
- **Adapt: yes.**
  - Our `surface-paper` "ledger" sheets over the `surface-night` ground, with brand objects breaking the sheet edges.
  - Use hard-offset `--lift-2` shadows, not a blurred shadow that repaints on scroll.

### E6. Fixed-background windows (Home and inner pages)
- **Technique [V]:** `background-attachment: fixed` with `cover` on the intro and chalkboard sections. It is turned off at 1024px and below because iOS ignores it.
- **Adapt:** use a sticky pinned layer inside a tall track, which is our existing pattern.

### E7. Typography [V]
- **Display:** Bebas Neue, uppercase.
  - Desktop h1 is 85px; phone h1 is 70px, forced with `!important`.
  - On a 375px phone the 70px h1 wraps to two tight lines (`05`).
- **Body:** Helvetica Neue.
- **Pattern:** one big imperative line, one supporting line and one outline button per section.
- **Adapt:** the pattern only. Our fonts stay American Typewriter and Lora Medium Italic.

### E8. Hover and micro-interactions [V]
- **Transitions:** `all` at 0.05s, 0.2s, 0.25s or 0.3s, always `ease-out`. There is **no** custom easing curve in the stylesheet.
- **Keyframes:** one, a form spinner.
- **Anchor scroll:** jQuery animates the "scroll down" anchor over 1000ms.
- **Adapt:** nothing new; our tokens are richer (`--curve-out`, the stamp overshoot).

### E9. Colour grading and lighting [V, visual]
- **Grade:** warm and low-saturation: kraft beige, dark walnut, chalk black.
- **Cut-outs:** lit from the top left, with soft contact shadows baked into the PNGs.
- **Adapt:** one consistent top-left light for all Fatt Pundit cut-outs, with shadows baked in. See `visual-asset-production.md`.

### E10. Loading [V]
- No page preloader.
- The hero paints from the poster while the video streams.
- **Adapt:** matches our rule that nothing delays the hero text or the LCP image.

### E11. Section transitions [V]
- **Cuts:** hard cuts between full-height sections.
- **Blending:** only the panels and cut-outs crossing section edges blend one section into the next.
- **Adapt:** objects cross chapter seams; for example, a tiger paw reaches into the next chapter. No fades.

## 3. Responsive behaviour [V]

| Viewport | skrollr | Video | Slider | Fixed backgrounds | Notes |
|---|---|---|---|---|---|
| 1440 | on | on | on | on | Full experience; scroll hijacked |
| 768 | off | hidden | off | off | Static poster hero; cut-outs still present but static |
| 375 | off | off | off | off | No horizontal overflow (scrollWidth 375); hamburger; cut-outs clipped at the edges (`06`) |

**Lesson:** Green Rebel's motion is desktop-only, yet the phone still looks good, because **the composition carries without motion**. We adopt that as a rule.

## 4. Accessibility [V]

| Check | Finding |
|---|---|
| `prefers-reduced-motion` | **Absent.** Zero occurrences in the CSS or JS. |
| Scroll hijack | 1000ms interpolation: vestibular risk, and keyboard scrolling lags |
| Auto-rotating headlines | 6s autoplay, no pause, duplicated in the DOM |
| Images | All CSS backgrounds, so there is no alt text |
| Text over video | White on a 45% scrim; not measured [A] |
| Security | A Google Maps API key is visible in the page source (not reproduced here) |

## 5. Performance bottlenecks

| Area | Finding |
|---|---|
| Video | 15.8 MB on desktop [V] |
| Cut-out PNGs | Large: `carrot.png` is 440 KB [V]. No WebP or AVIF anywhere [V] |
| Scroll animation | Animates layout properties [V], so layout and paint run every frame [A] |
| Fixed backgrounds | Full-viewport repaint on scroll [A, a known browser behaviour] |
| Scripts | jQuery, jQuery UI and Maps load in `<head>` [V] |

## 6. Hoppers: hospitality usability [V from the delivered HTML; motion not inspected]

- **Hero:**
  - One h1: a cuisine and a place.
  - One sentence.
  - Two actions: Book and Menus.
  - All four locations linked straight from the hero.
- **Location cards:**
  - Address.
  - **"Today: 12:00 – 22:45".**
  - "View all opening hours", which deep-links to `#hours`.
  - A per-branch **"Book Soho"** button that goes straight to SevenRooms.
- **Practical tail:**
  - FAQ: walk-ins, dietary, groups, dogs, charity.
  - Delivery, gift vouchers and careers tiles.
  - Proof row: Bib Gourmand, Google 4.5+, "since 2015".
- **Season banner:** a festive notice at the top.

**Not verified:** Hoppers' scroll motion and responsive layout.

## 7. Take and leave

| Take | Leave |
|---|---|
| Cut-out objects on independent depth tracks, some in counter-motion | Animating `top`/`left`; moving text |
| Paper sheets laid over a dark ground, with objects breaking the edges | 150px blurred shadows; fixed backgrounds |
| A composition complete when static (phones, reduced motion) | Motion gated only by width; no reduced-motion support |
| One line, one supporting line, one action per chapter | Rotating headlines; smooth-scroll hijack |
| A warm scrim over the film | 15.8 MB video; images without alt text |
| From Hoppers: today's hours plus Book per branch on Home, FAQ, proof row | — |
