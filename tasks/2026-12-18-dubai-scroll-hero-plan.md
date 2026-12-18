# Dubai hero: scroll-expansion plan

Reference: 21st.dev "Scroll media expansion hero" (@arunachalam). Behaviour: full-screen background image; a small centred media card grows to full-bleed as you scroll; the title splits in two and slides apart; once the card is full screen, the content below takes over.

## Our version
- **Background plate:** `generated/hero/bg-dunes-dusk-16x9.png` (empty dunes at dusk, skyline-free). It fades and darkens as the card grows.
- **Expanding card:** a seamless 6.8 s skyline loop, crossfaded so there's no jump: `generated/hero/web-16x9.webm|mp4` (1280×720, 105 KB / 444 KB) and `web-9x16.webm|mp4` (720×1280, 170 KB / 560 KB), with posters `poster-16x9.jpg` and `poster-9x16.jpg`. The raw 8 s renders are kept as `hero-loop-*.mp4`. It starts as a 300×400 portrait card (phone: 240×320) and grows to 100vw×100vh.
- **Split title:** "NEXT STOP" slides left and "DUBAI" slides right, set in paper colour with `mix-blend-mode: difference` (the original's `textBlend`).
- **Labels under the card:** "THE HANGOUT · MALL OF THE EMIRATES" and "SCROLL TO LAND". They move apart and fade.
- **At full size:** the existing hero overlay appears: Dubai clock, OPENING SOON, FOLLOW FOR THE DATE, FIND US.
- The sticky header CTA stays reachable the whole time.

## How, without the original's dependencies
The original is React + framer-motion and hijacks the wheel and touch events. We drop all three:
- A 250vh section with a `position: sticky; top: 0; height: 100vh` stage.
- CSS scroll-driven animation: `animation-timeline: view()` on the section, with keyframes for card width/height/radius, title translateX and background opacity.
- Fallback where `animation-timeline` is unsupported (older Safari): a small `IntersectionObserver` plus a rAF scroll handler that sets `--p` (0→1). The keyframes read `--p`.
- `prefers-reduced-motion`: no sticky track; render the expanded state (full-bleed poster, title together). The video becomes a poster `<img>` with play/pause.
- The video is `muted playsinline loop preload="metadata"` with a poster, served as WebM + MP4. Desktop source is max 1920w at about 2–3 MB; phone source is 720w.
- Accessibility: there is one `<h1>` ("Fatt Pundit Dubai"); the split words are visual only. Scrolling is never trapped, and keyboard / Page Down work natively.

## Steps
1. Canvas (Claude Design `Dubai · cinematic page`): replace the hero with the scroll-expansion stage and check it on the desktop and phone boards.
2. Approve the look, then build in code.
3. Code (feat/dubai-redesign): add the Dubai-only hero component, `src/components/dubai/ScrollHero.astro` (CSS plus about 30 lines of JS fallback). Assets go to `src/assets/images/dubai/` (posters, via astro:assets) and `public/video/dubai/` (loops).
4. Check in the browser at 375 / 768 / 1280 with reduced motion on and off, then run `npm run verify` and the reviewer agent.

## Risks
- The scroll-linked card plus video costs LCP. The poster image is the LCP element; lazy-start the video after load.
- The shared `[branch]` template: keep this behind a Dubai-only branch (`branch.id === 'dubai'`), so London pages don't change.
