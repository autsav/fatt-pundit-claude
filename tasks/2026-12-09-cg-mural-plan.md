# Covent Garden mural: implementation plan

**Goal:** Show Covent Garden's brick-wall mural on `/covent-garden/`, with the painted tiger replaced by our Pundit stamp logo. The result should look as if the stamp were painted on the bricks.

**Decisions (user, 2026-12-09):**
- The artwork is `src/assets/images/brand/logo-stamp-negative-pundit.png`.
- The method is to edit the image once. One new photo file is generated and committed, and no CSS layering is used.

**Source photo:** the user's mural photo (1920×1289 webp). It is in session scratch now and gets copied into the repo as the generator's input.

## Files

| Action | Path | Purpose |
|---|---|---|
| Add | `src/assets/images/covent-garden/source/mural-wall.webp` | Untouched source photo, kept for regeneration |
| Create | `scripts/make-cg-mural.mjs` | One-off generator using `sharp`, already installed. Same pattern as `scripts/make-og.mjs` |
| Generate | `src/assets/images/covent-garden/mural-pundit.jpg` | 1920w output, committed |
| Modify | `src/pages/[branch]/index.astro` | Covent Garden room chapter: the mural figure |

## Task 1: Generator (`scripts/make-cg-mural.mjs`)

1. **Clear the old tiger.**
   - The old mural covers roughly x 420–1470, y 0–1200 of the 1920×1289 photo. Rebuild that area from clean brick taken from the same photo's side strips: x 0–420 and x 1470–1920, mirrored and tiled horizontally.
   - Copy whole columns so brick courses and the grey/white stripe band (y ≈ 430–540) stay aligned across the wall.
   - Feather the seams with a 40px soft-edged mask so no hard joins show.
2. **Paint the stamp on.**
   - Scale the stamp to about 1000px tall, centred where the old tiger was.
   - Make it read as paint, not a sticker:
     - Multiply the stamp colours by the brick's luminance, normalised to about 0.78–1.08, so mortar lines and brick texture show through.
     - Erode the stamp's alpha wherever the brick is darkest (the bottom 8% of luminance) to give worn, chipped paint.
     - Leave out any drop shadow.
   - Keep the stamp's own colours: tiger-orange ground and white line work.
3. **Output.** Write `mural-pundit.jpg` at quality 82, 1920 wide. Astro `<Image>` makes the smaller sizes.
4. **Check.** Open the output and compare it side by side with the source:
   - no visible seams
   - the stripe band runs straight through
   - the stamp reads as paint on brick

## Task 2: Covent Garden page

- **Where:** the start of the Covent Garden room chapter body, above the PlateWall (the existing `b.id === 'covent-garden'` branch, around line 316).
- **What:** a full-bleed figure. It uses `astro:assets` `<Image>` with widths `[800, 1280, 1920]`, `sizes="100vw"`, `loading="lazy"`, at aspect ratio 1920/1289.
  - On phones it crops with `object-fit: cover` and `object-position: center 40%`, so the stamp stays in frame.
- **Caption:** a `.fp-plaque` reading "The wall, Covent Garden". It sits on the existing `surface-deep` chapter, with gold underline only.
- **Alt text** (honest about what is shown): "The Fatt Pundit stamp logo painted on the exposed brick wall at Covent Garden."
- **Other branches:** Soho and Dubai are untouched.
- **Checks:**
  - No sideways scroll at 390, 768 and 1440.
  - `npm run verify` passes on Node 24.
  - A reviewer looks at the diff.
  - PR as usual.

## To confirm before shipping

The real wall at Maiden Lane still has the old tiger. Two ways to handle that:
1. The image is a concept of the repainted wall. Then the caption says so, e.g. "The wall, as it's being repainted", or the image waits until the wall is actually repainted.
2. The wall is being repainted to match. Then no change is needed.

Before this goes live, the user decides which applies. The rest of the plan is the same either way.
