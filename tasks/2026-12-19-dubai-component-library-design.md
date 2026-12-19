# "Majlis Kit": a Fatt Pundit Dubai component library (brainstorm, 50 components)

Status: **draft brainstorm, not approved.** No code yet.
Date: 19 Dec 2026.

## Why
- The Dubai page ("New yet familiar", live since PR #63) should feel like Soho's Indo-Chinese kitchen *arriving* in Dubai. It shouldn't look like a generic luxury-Dubai template.
- 21st.dev is "npm for design engineers": a shadcn/Tailwind marketplace with 10k+ components, Magic MCP (generate and search from the editor), a private `registry` CLI, and Agent Elements. Our gap is a **private registry of our own components**, not their components.
- The aim is reusable parts that can later go to Soho and Covent Garden, or to another city.

## What we take from 21st.dev, and what we don't
| Take | Leave |
|---|---|
| Registry model: one folder per component, a demo, props docs, an install line | Their React/Tailwind/framer-motion source as a dependency |
| Categories as a taxonomy: heroes, text, galleries, cards, CTAs, footers | Shader/aurora/liquid-glass tech gloss (it fights the vintage brand) |
| "Copy bench" idea: every component has a recorded reference clip | AI chat, pricing, dashboards, logo clouds |
| Scroll-expansion and text-reveal patterns (already proven on /dubai/) | 3D helix galleries (too heavy on phones) |

## Library rules (all 50 components)
1. Astro first: CSS plus a small `<script>`. React islands only where the site already uses them. No framer-motion.
2. Brand is fixed: `tokens.css` roles only (ink, night, tiger fill, gold, sand, paper, slate). **No new hues.** "Dubai gold" means our `gold`, "desert" means `sand`.
3. Typewriter face plus Lora italic. Arabic appears as **real bilingual copy**, checked by a native speaker, never as decorative fake script.
4. `prefers-reduced-motion` gives a static final state. Scroll is never hijacked. Every control is a real `<button>` or `<a>`.
5. Phone first (375). The motion budget is checked against the Dubai hero, so motion isn't stacked on motion.
6. Each component ships: `Name.astro`, `Name.demo.astro`, a props table, a reduced-motion snapshot, and a 375/1440 screenshot.

Effort: S under ½ day · M 1–2 days · L 3+ days. ★ = shortlist candidate.

---

## A. Thresholds: arrival and heroes (8)
| # | Component | What it does | Dubai tie | Effort |
|---|---|---|---|---|
| 1 ★ | **Mashrabiya Reveal** | The hero image sits behind a carved lattice. On scroll the lattice cells open one by one, like shutters, until the dish is fully visible. | Mashrabiya screens: privacy that lets light in | M |
| 2 | **Heat-Haze Headline** | The title shimmers with a CSS/SVG turbulence filter that settles to crisp on load. | Desert air over Sheikh Zayed Road | S |
| 3 ★ | **Two Clocks Hero** | London and Dubai clocks side by side. Soho's kitchen time ticks in sync with Dubai's, with a line like "When Soho closes, Dubai's still eating." | London → Dubai, +4h | S |
| 4 | **Dune Horizon Divider** | Layered SVG dune ridges between sections. They parallax a few px and are flat when reduced motion is on. | Liwa dunes | S |
| 5 | **Abra Crossing Intro** | A small abra boat crosses the hero baseline once, carrying the wordmark from left to right. | Creek abras: the old way across | M |
| 6 | **Wind-Tower Light Shafts** | Gold light shafts fall through barjeel slots onto the headline as you scroll. | Al Fahidi wind towers | M |
| 7 | **Dusk Gradient Clock** | The page tint follows the real Dubai sunset (sand → gold → night). It is tied to Dubai local time, not the visitor's. | Maghrib light | M |
| 8 | **Arrival Stamp** | A passport-style stamp, "ARRIVED · DXB · 2027", thumps onto the hero in tiger fill. Fires once only. | Immigration stamp; fits the "new yet familiar" feel | S |

## B. Type and language (7)
| # | Component | What it does | Dubai tie | Effort |
|---|---|---|---|---|
| 9 ★ | **Bilingual Echo** | An English line types out on the typewriter. Its Arabic translation then writes right-to-left underneath, in Lora's spirit. A screen reader gets both languages with the right `lang`. | A bilingual city | M |
| 10 | **Calligraphic Underline** | The marker underline is drawn as a single kashida-like stroke that stretches with the word. | Arabic kashida elongation | S |
| 11 | **Dish Name Transliterator** | "Chilli Chicken" morphs into its Arabic transliteration, then back. Doubles as a pronunciation aid. | Menu legible to locals | S |
| 12 | **Rotating Welcome** | "Welcome / Ahlan / Swagat / Huanying" rotate through. Indo-Chinese plus Gulf. | Dubai's 200 nationalities | S |
| 13 | **Ticker of the Souk** | A slow marquee of real dish names and spice weights ("Sichuan pepper 200g · Kashmiri chilli…"). It pauses on hover and has a pause button. | Spice souk chalkboards | S |
| 14 | **Typewriter Ledger Line** | A line types with a carriage-return sound (off by default) and leaves an ink ribbon smudge. | Brand typewriter meets the trading ledger | S |
| 15 | **Numerals Flip** | Prices and dates flip between Western and Eastern Arabic numerals (١٢٣). | Local numerals | S |

## C. Surfaces and textures (7)
| # | Component | What it does | Dubai tie | Effort |
|---|---|---|---|---|
| 16 ★ | **Sand Settle Card** | A card's contents start as scattered sand grains (canvas) and settle into the image. Hover blows a little away. Reduced motion shows the image straight away. | Shifting dunes | L |
| 17 | **Gold Leaf Edge** | A card border with a slow gold-leaf sheen that catches the "light" from the cursor angle. | Gold souk | S |
| 18 | **Zellige Tile Grid** | A bento grid with tile-pattern grout lines. Each tile is a dish, the room or a quote. | Islamic geometry in Al Seef | M |
| 19 | **Majlis Cushion Panel** | Soft-edged paper panels arranged like majlis seating around a central "table" card. | Majlis hospitality | M |
| 20 | **Brass Tray Spotlight** | A round brass-tray mask follows the cursor over a dark photo and shows the dish under the "lamp". | Hammered brass trays | M |
| 21 | **Lantern Glow Section** | Fanous lanterns cast pierced-pattern light (CSS mask) over a night section. They flicker gently. | Ramadan lanterns | M |
| 22 | **Wok Smoke Veil** | A section transition through rising wok smoke (SVG blur), linked to the existing `DubaiWok`. | Wok hei, the kitchen's soul | M |

## D. Menu and food (9)
| # | Component | What it does | Dubai tie | Effort |
|---|---|---|---|---|
| 23 ★ | **Spice Scale** | Heat level shown as a brass merchant's balance that tips by chilli count. Tap a dish to weigh it. | Souk scales | M |
| 24 ★ | **Tiffin Stack** | A menu set as a stacked steel tiffin. Each tier slides out to show a course. Built from real menu data. | Indian roots, Gulf lunch culture | M |
| 25 | **Plate Deck** | Dish photos stacked like plates; "Next plate" deals the top one. Reused from the 21st picks plan. | — (reuse) | M |
| 26 | **Two Kitchens Map** | One dish, two origins: a line from Kolkata's Tangra Chinatown to Soho to Dubai, with the dish's story at each stop. | Hakka → Kolkata → London → Dubai | M |
| 27 | **Karak Pour Loader** | The loading state is karak chai pouring from height into a glass. Shown for under 1s only. | The Dubai ritual | S |
| 28 | **Iftar Menu Mode** | During Ramadan a variant shows iftar sets and sunset time, with a countdown to maghrib. Off outside Ramadan. | Ramadan | M |
| 29 | **Friday Brunch Board** | A chalkboard-style brunch card that only shows Fri/Sat. Drink rules follow licensing. | The Dubai brunch institution | S |
| 30 | **Dish Steam Hover** | A thin steam curl rises from the hovered dish photo. | Hot food in an AC city | S |
| 31 | **Allergen Compass** | Dietary icons (halal, veg, nut) on a small compass rose. Filters the menu. | Halal clarity is required | S |

## E. Booking, waitlist and utility (8)
| # | Component | What it does | Dubai tie | Effort |
|---|---|---|---|---|
| 32 ★ | **Boarding-Pass Waitlist** | The waitlist form is a boarding pass, LHR → DXB. Submitting tears the stub, and the stub is the confirmation. Hooks into the existing `bindWaitlists`. | Arrival from London | M |
| 33 | **Dirham Counter** | Countdown to opening as flip-tiles, with a dirham-coin flip on the final day. | Local currency | S |
| 34 | **Table Lattice Picker** | Time slots set as lattice cells that open when selected. | Mashrabiya again, as a system | M |
| 35 | **Heat-Aware CTA** | A "Book indoors" nudge when Dubai is over 40°C (static rule by month, no weather API). | Summer reality | S |
| 36 | **Majlis Party Size** | Party size chosen by placing cushions around a table (1–12+). Has a keyboard path. | Group dining culture | M |
| 37 | **WhatsApp Concierge Card** | A primary contact card styled as a chat bubble with prefilled text. Dubai runs on WhatsApp. | Local behaviour | S |
| 38 | **Valet Ticket Directions** | Directions printed on a valet ticket: parking, metro stop, landmark. | Valet culture | S |
| 39 | **Opening-Night Postcard** | The share card OG image is a postcard from Soho with a Dubai postmark. | Sharing | S |

## F. Navigation and wayfinding (5)
| # | Component | What it does | Dubai tie | Effort |
|---|---|---|---|---|
| 40 ★ | **Metro Line Progress** | Scroll progress shown as a Dubai Metro line: stations are the sections ("Story · Kitchen · Room · Find us"). Click a station to jump. | Red Line map | M |
| 41 | **Compass Back-to-Top** | The back-to-top control points to Soho (bearing ~310°) with the label "Back to Soho". | Distance as a story | S |
| 42 | **Dhow Sail Nav** | The mobile menu opens as a sail unfurling from the right edge, with RTL awareness. | Dhow sails | M |
| 43 | **Landmark Breadcrumb** | Breadcrumbs use landmarks for the site hierarchy. Small easter egg. | — | S |
| 44 | **Language Toggle Pill** | EN / عربي toggle that flips page `dir` with a mirrored slide transition. | RTL readiness | M |

## G. Story, proof and closing (6)
| # | Component | What it does | Dubai tie | Effort |
|---|---|---|---|---|
| 45 ★ | **Two-Cities Split Scroll** | The screen splits into Soho (rainy slate) and Dubai (sand gold). Scrolling slides the seam until Dubai takes over. | Core story: new yet familiar | M |
| 46 | **Receipt Testimonials** | Reviews printed as kitchen tickets. Blocked on real reviews. | — (reuse) | M |
| 47 | **Falcon Flyover Footer** | A gold falcon silhouette glides once across the footer wordmark. | National bird | S |
| 48 | **Postcard Wall** | Guest/press postcards pinned on a sand wall; drag to read the back. Has a keyboard path. | Tourist city | M |
| 49 | **Chef's Logbook** | Kitchen notes from the opening, as dated typewriter entries, built from a content collection. | Behind the scenes | S |
| 50 | **Sandglass Section End** | Each section ends with a tiny hourglass that flips as the next section enters. | Time, the desert, "coming soon" | S |

---

## Shortlist (★): the 10 that most say "Fatt Pundit arrived in Dubai"
1 Mashrabiya Reveal · 3 Two Clocks Hero · 9 Bilingual Echo · 16 Sand Settle Card · 23 Spice Scale · 24 Tiffin Stack · 32 Boarding-Pass Waitlist · 40 Metro Line Progress · 45 Two-Cities Split Scroll · (plus 1 more of your choice)

## Approaches for the library itself
| Option | How | Trade-off |
|---|---|---|
| **A. In-repo kit (recommended)** | `src/components/kit/<name>/` plus a hidden `/kit/` demo page | Zero tooling, matches Astro. Can't be reused outside this repo yet. |
| B. 21st `registry` CLI, private | Publish each component to a private 21st registry | Install anywhere, agent-searchable. React-shaped tooling; our Astro parts fit awkwardly. |
| C. Separate npm package | `@fattpundit/kit` workspace | Most portable. Overhead not justified until a second site exists. |

Pick A now and move to B or C when a second site needs the kit.

## Anti-goals
- Clichés: Burj Khalifa silhouettes, camels, generic "luxury gold gradients".
- Fake Arabic, or Arabic used only as texture.
- New colours, heavy WebGL, or anything that slows the 375px phone hero.

## Open
- Which 10 to build first (the shortlist above is a proposal).
- Arabic copy: who writes and checks it?
- Is there a confirmed opening date, for Dirham Counter (#33)?
