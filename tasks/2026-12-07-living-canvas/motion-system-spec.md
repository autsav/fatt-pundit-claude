# Living Canvas: motion system spec

Builds on the existing tokens; no new motion values are invented.
- **CSS tokens:** `src/styles/tokens.css:78-111`.
- **JS mirror:** `src/lib/motion-tokens.ts`.
- **Runtime:** `src/components/home3d/parallax-runtime.ts` (GSAP ScrollTrigger, loaded when idle, never under reduced motion).

## 1. Layer model

| Band | Speed | Cap desktop | Cap phone (< 640px) | Content | Attribute (proposed) |
|---|---|---|---|---|---|
| Ground | 0.2× | 40px | 30px | Sheets, map, mountains | `data-depth="ground"` |
| Mid | 0.5× | 40px (80px at the door) | 30px | Cut-out objects | `data-depth="mid"` |
| Front | 1× (static) | 0 | 0 | Text, Book, links, cards | none: never animated |
| Counter | −0.3× | 40px | 0 (off on phones) | One object per chapter | `data-depth="counter"` |

**Formula:**
`offset = clamp((1 − speed) × progress × range, −cap, cap)`
- `progress` runs from −1 to 1 across the element's `view()` timeline (entry → exit).
- Counter uses the same formula with the sign flipped.

## 2. Driver

**Order of preference**
1. **CSS scroll-driven animation first**, inside a no-preference media query:
   ```css
   @media (prefers-reduced-motion: no-preference) {
     [data-depth='mid'] {
       animation: depth-mid linear both;
       animation-timeline: view();
       animation-range: entry 0% exit 100%;
     }
   }
   @keyframes depth-mid {
     from { translate: 0 var(--cap); }
     to   { translate: 0 calc(var(--cap) * -1); }
   }
   ```
   `--cap` is set per band and per breakpoint.
2. **The existing GSAP runtime** handles only what CSS timelines cannot:
   - pinned tracks;
   - the ship path in Ch 3;
   - browsers without `animation-timeline`, through `@supports not (animation-timeline: view())`.
3. **No scroll listeners in app code.** Use one ScrollTrigger per scene.

## 3. One-shot reveals

| Event | Tokens | Rule |
|---|---|---|
| Stamp lands (Ch 2) | `--dur-spring` 460ms, `--curve-stamp` | Scale 1.15→1 plus opacity; once per page view |
| Print rises (Ch 4) | `--dur-story` 900ms, `--curve-out`, `--rise` 24px, `--stagger` 60ms (6 at most) | IntersectionObserver at a 20% threshold |
| Bill holder lifts (Ch 6) | `--dur-panel` 260ms, `--curve-panel` | Transform only |
| Hover on print or postcard | `--dur-fast` 200ms, `--lift-1` | Pointer `(hover:hover)` only |
| Button press | `--dur-press` 60ms | Existing `.fp-btn` |

**Never revealed:** h1, hero text, the LCP image, Book, hours, addresses or menus links. They paint at once.

## 4. Per-chapter motion budget

| Chapter | Mid objects | Counter | Pinned | Scroll length |
|---|---|---|---|---|
| 1 Arrival | 2 tigers | — | no | 100vh |
| 2 Stamps | 3 stamps | 1 stamp | no | about 120vh |
| 3 Route | ship, compass, 2 mountain plates | 1 mountain | yes (existing) | existing track |
| 4 Kitchen | up to 6 prints, 2 sheets | 1 sheet | no | content height |
| 5 Rooms | 1 token tiger | — | no | content height |
| 6 Book | bill holder | — | no | content height |

At most **8 moving layers on screen** at any moment. `will-change: transform` is set only while the chapter intersects the viewport.

## 5. Reduced motion and Pause motion
- `prefers-reduced-motion: reduce` or `html[data-motion="paused"]`:
  - every band's offset is 0;
  - reveals show their end state;
  - the GSAP runtime is not fetched (current behaviour);
  - pins are removed.
- **The static composition is the design.** Each chapter is approved first as a still (see the design canvas), then motion is layered on.

## 6. Responsive behaviour

| Breakpoint | Behaviour |
|---|---|
| < 640px | Cap 30px; counter-drift off; at most 2 mid objects per chapter; cut-outs scale by `vw`; no hover effects |
| 640–1023px | Cap 40px; counter on; same layering as desktop with tighter crops |
| ≥ 1024px | Full system |

## 7. Performance gates (unchanged, from DESIGN.md)
- Lighthouse mobile ≥ 90.
- LCP < 2.5s.
- CLS < 0.05.
- 60fps scroll on a mid-range Android.
- Check with `node scripts/perf-budget.mjs`.
- **Moving layers:**
  - only `transform` and `opacity`;
  - no `filter`, `clip-path`, `top`/`left` or `background-position`.
- Cut-outs are AVIF/WebP with alpha, each ≤ 120 KB at 2× (see `visual-asset-production.md`).

## 8. Verification plan (Phase 02)
- **Per chapter:** a static screenshot at 375, 768 and 1440, then a motion capture.
- `npm run verify` plus the perf budget.
- **Reduced-motion check:** screenshots with motion paused must match the approved stills.
