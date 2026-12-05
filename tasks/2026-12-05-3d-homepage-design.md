# Fresh homepage: editorial story with one live 3D world — design

Date: 2026-12-05 · Branch base: `feat/sweet-pour` · Status: approved by owner 2026-12-05

## Intent and why

The owner wants the homepage to feel immersive, modern and story-led, with real
3D (three.js), 3D motion and parallax, built with current web techniques. The
current homepage (ten 2D scroll scenes) and today's ten prototype directions
(A–J) do not deliver that. This is a clean slate, not an evolution of J.

The look comes from the owner's references:
- **Ballena** (ballenacabo.com): a pinned object (postcard) that stays on screen
  while sections scroll past beneath it; refined, calm pacing.
- **Smala** (smala.catering): huge condensed type with playful line characters
  acting out each item; flat bold colour.
- **Nkora** (nkora.co.uk): full-bleed video hero, colour-block sections, big caps.
- **SíSí** (sisirooftop.com/gb/glasgow): giant wordmark with floating photo tiles,
  stacked menu words, terracotta field.

Shared traits to carry over: bold modern type, confident colour blocks, big food
imagery, smooth pinned/layered scroll. None of the references uses 3D; our 3D is
the extra layer that makes Fatt Pundit's version its own.

## Decisions made by the owner

1. **Core feel:** editorial (reference-site feel) leads; 3D moments sit inside it.
2. **Build approach:** A — one persistent three.js canvas fixed behind the whole
   homepage; editorial HTML sections scroll over it; 3D objects travel between
   sections so the page reads as one world.
3. **3D source:** AI-generated 3D assets (connected media tool's 3D generator).
4. **3D subjects:** a mix of food, objects, places and rooms. Fatt and Pundit are
   **not** 3D; they stay 2D illustrations (existing story art / Smala-style line work).
5. **Scope:** homepage rebuilt as the 3D story. Other pages get the new look
   (type, colour, motion) but stay mostly 2D and keep working as now.
6. **Brand:** free to rebrand the look — new type and expanded palette; B3 is a
   starting point, not binding for this work. Needs client sign-off (see Constraints).
7. **Performance:** budgets relaxed for the homepage.

## Goals

- A guest lands and immediately feels a world: a live 3D hero, not a slideshow.
- The story reads in order: Guangdong → Tangra, Calcutta → the cuisine → the
  voyage → London rooms (Soho, Covent Garden) → Dubai (waiting list).
- One continuous 3D thread: objects transform from beat to beat rather than
  separate widgets appearing and disappearing.
- Booking stays one tap away on every scroll position.
- Feels modern and award-grade on desktop **and** a mid-range phone.

## Non-goals

- No 3D on branch, menu, booking, groups, story or info pages this round.
- No change to data, booking hand-off, specials sheet, or forms.
- No 3D characters of Fatt or Pundit.
- No sound.

## Anti-goals (fails even if it "works")

- Booking or key facts (hours, address, open now) hidden behind the experience.
- Jank: dropped frames while scrolling on a phone, or scroll-jacking that fights
  the user's thumb.
- AI assets that look cheap, uncanny, culturally stereotyped, or carry baked-in text.
- A blank or broken page when WebGL is missing, slow, or motion is reduced.
- Invented facts (dishes, prices, awards, quotes) to fill sections.

## Constraints

- **Stack stays:** Astro 7 + React islands + Tailwind 4, TypeScript strict,
  static on Vercel. All facts via `src/lib/site-data.ts` (dishes, branches,
  hours, menus, prices). Existing `BookDrawer`, `SiteHeader`, `SiteFooter`,
  open-now logic and waitlist CTA are reused.
- **Accessibility (WCAG 2.2 AA, non-negotiable):** all text is live HTML over
  the canvas; the canvas is `aria-hidden`; full keyboard path; reduced-motion
  and no-WebGL users get a complete static version (poster frames rendered from
  the same models) with identical content. Contrast still checked by
  `scripts/check-contrast.ts` (new palette tokens must pass).
- **Truth:** copy and dish details come from `src/data/`; nothing unsourced.
- **Brand rules that remain:** logo never rotated/cropped/placed on busy imagery;
  no words drawn into artwork; Fatt and Pundit never caricatured.
- **Client sign-off needed** (add to `docs/CLIENT-INPUTS.md`): the rebrand look
  (new display font + palette) and the new font's web licence.
- **Performance (relaxed, my numbers — owner may adjust):** first screen is a
  finished poster frame + HTML that paints without waiting for 3D:
  LCP ≤ 2.5 s, CLS ≤ 0.05, Lighthouse mobile ≥ 70; 3D runtime + models load
  after first paint, total homepage weight ≤ 6 MB; 3D scene holds ~60 fps on
  desktop and ≥ 45 fps on a mid-range phone. `scripts/perf-budget.mjs` is
  updated to these numbers for `/` only; other pages keep current budgets.

## Approaches considered

| | Approach | Trade-off | Verdict |
|-|-|-|-|
| A | One persistent canvas behind the page; objects travel between sections | Most immersive and continuous; one WebGL context (good on phones); more coupled code; fallback is poster frames | **Chosen** by owner |
| B | Separate 3D islands, one canvas per moment, loaded near viewport | Simpler, failures isolated; moments feel disconnected | Rejected |
| C | Pre-rendered 3D frame sequences scrubbed on scroll | Reliable and cinematic on phones; not live or interactive | Rejected |

## The page (beats)

The canvas is fixed full-viewport behind everything. Each beat is an HTML
section with its own colour block and huge type; the 3D object for that beat is
framed in the space the layout leaves for it. Scroll drives camera and object
transforms (scrubbed, eased — never hijacked).

1. **Hero — "the wok".** Giant display wordmark/headline; a live 3D wok with
   flame and sparks centre stage, reacting gently to pointer/tilt. Book button
   and open-now pill visible. Poster frame of the wok is the LCP image.
2. **Guangdong.** The wok's flame rises and becomes a low sun over a stylised
   3D hill/river diorama. 2D Fatt illustration and short story copy.
3. **Tangra, Calcutta.** Camera drifts into a 3D Tangra street diorama
   (lanterns, spice sacks, tram wires); spice particles drift. 2D Pundit.
4. **The cuisine.** Three signature dishes from `dishes.json` as 3D models
   (e.g. chilli paneer, Hakka noodles, momos — final picks from real menu data)
   turn and swap as the guest scrolls; name, price and diet tags in live HTML;
   link to the menu. Stacked menu words à la SíSí.
5. **The voyage.** The last dish's plate becomes a globe; route arcs
   Calcutta → London → Dubai (reuse `src/data/world-route.json`).
6. **The rooms.** The globe lands as a pin; camera enters a 3D diorama of each
   London room (Soho, Covent Garden) in turn; HTML branch cards with address,
   hours, open-now, Book. Dubai card offers the waiting list.
7. **Book.** Closing colour block, big CTA, groups and pre-theatre links; 3D
   settles to a quiet idle (lantern glow). Footer.

A persistent Book button (existing drawer) stays on screen from beat 1 onward.

## 3D system

- **Libraries (new deps):** `three`, `@react-three/fiber`, `@react-three/drei`,
  `gsap` (ScrollTrigger). `lenis` (already installed) for smooth scroll, synced
  to ScrollTrigger. One React island owns the canvas; sections publish their
  scroll progress to it.
- **Scene graph:** one scene, one camera; each beat is a "station" (camera pose
  + visible objects + light rig). Transitions interpolate between stations by
  scroll progress; object hand-offs (flame→sun, plate→globe) are cross-fades or
  morphs between models at matched screen positions.
- **Quality tiers:** detect GPU/DPR/`navigator.hardwareConcurrency`; high tier
  (desktop), low tier (phones: DPR ≤ 1.5, fewer particles, no post-processing).
  If frame time stays poor, drop a tier at runtime.
- **Fallback:** no WebGL, `prefers-reduced-motion`, or failed asset load →
  canvas not mounted; each beat shows its poster frame (pre-rendered still of
  the same 3D shot) as a normal image. Content identical.
- **Loading:** poster frame + HTML first; 3D runtime and models load after
  first paint, models in beat order; a beat's poster stays until its model is ready.

## AI 3D asset pipeline

1. Generate with the connected media tool's 3D generator. **Quote credits and
   get the owner's OK before each batch.** List: wok (+flame VFX done in code),
   3 dishes, Guangdong diorama, Tangra street diorama, globe (may be code-only),
   Soho room diorama, Covent Garden room diorama, lanterns/props.
2. Review every asset against the brand rules (no stereotypes, no baked text,
   appetising food, consistent art style across assets) before it enters the repo.
3. Optimise with `gltf-transform` (meshopt/Draco geometry, KTX2 textures,
   resize ≤ 1024–2048 px); target ≤ 1.5 MB per model, ≤ 4 MB all models.
4. Render poster frames from the final shots for fallback and LCP.
5. Store in `public/models/` and `src/assets/images/home3d/`; record source
   and prompt per asset.

## Rest of the site

New type, palette and motion tokens applied site-wide through `tokens.css` /
`components.css` / `global.css`, so branch, menu, booking, groups, story and info
pages pick up the new look without structural change. Astro View Transitions
for page-to-page continuity.

## Removed

The ten current homepage scenes (`HomeHero`, `Arrival`, `Voyage`, `Doors`,
`BoardingPasses`, `MenuBook`, `ThePlates`, `RoomContactSheet`, `BarAfterDark`,
`SweetPour`) leave the homepage. Components used nowhere else are deleted in a
final cleanup step. `ChapterRail` is replaced or restyled to match the beats.

## REVISION 2 (owner, 2026-12-05) — supersedes conflicting parts below

The owner redirected after seeing the first build. Where this section and
anything below disagree, this section wins.

1. **Strict B3 brand guidelines** (`~/Downloads/260803FattPundit_BrandingGuidelines.pdf`).
   Fonts: American Typewriter (Bold / Semi Bold / Regular) + Lora Medium Italic
   only (p.20–21; `FONT_BACKUP=1` → Kameron until licence). Colours: the five
   only — tiger #f15d3d, gold #cba052, ink #2c2925 (main), slate #758591,
   sand #dac7b5 (additional) (p.18), plus their existing derived tones in
   `tokens.css`. No Bricolage, no lantern/jade/harbour. Logos: approved
   artwork only, never rotated/cropped/on busy imagery (p.16).
   *Supersedes "Decisions" 6 (free rebrand) and the `.surface-home` palette.*
2. **Vintage look from the guidelines:** engraved/woodcut tigers, the
   perforated **postage-stamp logos** ("stickers on the letters", p.6–7, 24,
   36–43) used as stickers/seals across the page, ornate engraved menu
   border, hand-drawn Canton→Kolkata route map with ship, mountains and
   compass (p.24), greaseproof tiger pattern (p.42), paper/sand grounds.
   The p.4 moodboard (sepia archive photos, Mughal floral frames) sets the
   mood only — those photos are third-party, never shipped.
3. **No three.js and no AI 3D models.** Immersion = **full-screen,
   scroll-driven parallax** of layered brand art (stamps, tigers, map, ship,
   mountains, compass, story panels, food photos) moving at different
   depths like a paper pop-up diorama. Transform/opacity only; GSAP
   ScrollTrigger + Lenis (installed) or native CSS scroll-driven animations.
   *Supersedes "Decisions" 2–4, "3D system", "AI 3D asset pipeline".*
4. **Food & drinks hero video:** AI-animated clips made from the real dish
   and drink photos in `assets/images/` (+ `assets/images/drinks/`,
   `src/assets/images/dishes/`), edited into one 20–30 s muted loop.
   Credits quoted and approved by the owner in chat before any generation.
   Plays **full-screen as the hero**, never covered by text or overlays.
5. **"What is this place?" in one glance:** the first screen states plainly
   *Fatt Pundit — Indo-Chinese restaurant, Soho & Covent Garden* (house term
   per CLIENT-INPUTS), with Book. With a full-screen video, the hero is the
   video plus a solid brand band (namemark, the one-line "what it is",
   compact open-now per room, Menu, Book) at the bottom of the first screen;
   full addresses/hours follow immediately below. *Refines principle 4.*

### Page, revised (full-screen scenes, scroll-driven)

1. **Hero:** full-screen food & drinks video + solid band (point 5).
2. **The two stamps:** the Indian-tiger and Chinese-tiger postage stamps
   pull apart on scroll to reveal the story: a Hakka cook (Fatt) and a
   Calcutta scholar (Pundit).
3. **The route:** pinned full-screen map (p.24 style); the ship sails
   Canton → Kolkata along the red route as you scroll; mountains, compass
   and sea layers at different depths. Story panels for Fatt/Pundit.
4. **The cuisine:** dishes and drinks (real photos) in engraved menu-border
   frames, stamp stickers as price/diet seals, parallax depth; HTML menu links.
5. **London rooms:** room photography full-bleed, branch cards with
   address, hours, open-now, Menu, Book; Dubai waiting list.
6. **Book:** greaseproof tiger pattern ground, big Book, groups/pre-theatre.

Reduced motion → every scene renders as a static, complete layout (no
pinning, no movement, video paused on its poster with a play control).

## Restaurant-site principles (owner, 2026-12-05)

From a restaurant-web-design review the owner asked us to apply. Binding:

1. **First impression = tone.** Colour, type and imagery must read
   "Indo-Chinese, Tangra street-wok energy, warm and playful" in the first
   second, before any copy is read.
2. **Show, don't tell.** The hero shows real food (3D wok + real dish photo),
   not an abstract mood. Claims (rooms, fire, flavour) are shown in imagery.
3. **Never obscure photography.** No dark overlays or text laid over photos,
   video or the 3D focal subject. Text sits on solid colour blocks beside the
   image; the canvas object is framed in space the text leaves clear.
4. **Essential info first.** Location, today's hours / open now, menu and Book
   for each London room sit on the first screen (an essentials strip in the
   hero), not only in beat 6. Dubai: waiting-list link.
5. **HTML menus, never PDFs.** Homepage dish highlights are live HTML; links go
   to the HTML branch menus. No PDF links anywhere on the homepage.
6. **Mobile first.** ~75 % of restaurant traffic is mobile; design and check at
   390 px first, then desktop.
7. **Writing:** specific and sensory, makes you hungry, sets the vibe. Banned
   filler: "made with love/care", "freshest", "authentic", "crafted",
   "culinary journey", "elevated", place names used as the selling line.
8. **Navigation is function before brand.** Header always visible and readable
   on a solid background: Menu, Find us, Book in plain text labels, sentence
   case, normal letter spacing (no spaced-out caps), never icon-only, never
   over a photo.

## Owner answers after builder review

- **Rebrand rollout:** new tokens are scoped to the homepage only (e.g. a
  `.home-3d` surface / homepage stylesheet). Other pages keep the current look
  until the client signs off; then one switch rolls it site-wide. The "Rest of
  the site" section below happens only after that sign-off.
- **Existing homepage content:** fold the key pieces into the beats —
  drinks (bar) and one dessert join beat 4 (cuisine); room photos join beat 6
  (rooms); the group / online-booking note joins beat 7 (Book). Menu books
  leave the homepage (menu pages already cover them).

## Calls made after builder review (owner can overrule)

- **Asset risk:** the station system is built first against stand-in shapes
  (primitives), so code never waits on AI output. Plan B per asset, in order:
  regenerate once → stylised code-built low-poly → poster/photo plane → drop
  the beat's 3D (beat still works as editorial HTML). Credits are quoted per
  batch; no batch runs without the owner's OK.
- **Fatt and Pundit 2D art:** use the existing painted story panels
  (`src/assets/images/story/p01–p13`), cropped/cut out. No new character art
  this round (avoids an illustrator dependency and AI caricature risk).
- **Perf numbers** above are adopted as the gate for `/`.
- **Git:** new branch `feat/home-3d` cut from `feat/sweet-pour` (keeps the
  redesign docs); SweetPour leaves the homepage in the cleanup step.

## Left to the builder

- The new display typeface and expanded palette (chosen during the design pass
  with the `impeccable` skill; must pass contrast checks; licence noted for client).
- Exact dish picks (from real menu data), camera paths, easing, light rigs,
  colour per beat, copy wording (sourced facts only).
- Whether the globe and flame are code-built or AI-generated.
- Component/file structure of the canvas island and station system.

## Verification

- `npm run verify` passes (astro check, build, data, tests, contrast).
- Updated `npm run perf:budget` passes for `/` at the new numbers.
- Browser preview checked at 1440 and 390 widths, reduced motion on/off,
  WebGL disabled; booking drawer reachable at every beat; keyboard-only pass.
