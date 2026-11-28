Cut-out layers for the scroll scenes on /our-story/ (docs/STORY-BRIEF.md "Delivery",
docs/STORY-MOTION-PLAN.md "The scenes"). Transparent PNG (or WebP), named `<scene>-<layer>.png`,
e.g. `tangra-lane-rickshaw.png`. A file here replaces that slot's storyboard card or brand stand-in;
nothing else needs to change. The slot names are the `name` props of SceneArt in
src/components/story/scenes/.

## Generated art (provenance)
The owner approved AI generation for backgrounds, props and textures, but not for characters
(docs/STORY-AWARD-PLAN.md, decision 2, 22 Nov 2026). Everything here was generated on Higgsfield with
GPT Image 2.6 on 22 Nov 2026. Each layer used the approved style frame (style A, an open harbour at
dawn) as its reference image, with "no people, no characters, no text" in the prompt. The layers were
trimmed and converted to WebP. No person or character appears in any of them.

| File | What | Prompt gist |
|---|---|---|
| opening-harbour.webp | the approved style frame A itself, the opening backdrop | paper-cut harbour at dawn: jade hills, gold sun, junks, pavilion |
| harbour-hills-far.webp | distant misty jade mountains, transparent | far mountain range only |
| harbour-hills-near.webp | nearer mountains, pines and a small village, transparent | near range plus village only |
| harbour-water.webp | torn blue-grey paper sea with wave crests, transparent above | water band only |
| harbour-ship.webp | junk with orange batten sails, bow left, transparent | one junk, side view, no crew |
| tangra-lane-far.webp | Calcutta Chinatown facades, lanterns, blank signboards | facades only, no writing |
| tangra-lane-near.webp | empty rickshaw, crates, pots, tea-stall corner | foreground only, no people |
| tangra-stall.webp | street-food cart, awning, wok on a stove | empty stall |
| spice-sacks.webp | six sacks: chillies, turmeric, cumin, ginger, garlic | no labels |
| chilli-red.webp, chilli-green.webp | one chilli each | single prop |
| wok-street-night.webp | Calcutta street at night, lanterns, fire glow (opaque) | empty street |
| wok.webp | wok with noodles and chillies flying up | no hands |
| steamer-lid.webp | woven bamboo steamer lid | lid only |
| soho-night.webp | RETIRED (no longer used by any scene; replaced by storefront/*). Was a Soho street in the rain (opaque) | no people, no lettering |
| storefront/s0-sky.webp | wet slate night sky, Soho rooftops, lit windows (opaque, 2752x1536) | no lettering |
| storefront/s1-neighbours.webp | brick buildings far left and far right, lamp post, bollards, empty middle gap (3168x1319) | no people; sign blank |
| storefront/s2-interior.webp | warm amber paper-cut restaurant interior: pendant lamps, bar, tables (opaque, 2400x1340) | no people; seen through the glass and as the room |
| storefront/s3-facade.webp | shopfront: grey upper storey, empty sign fascia, ox-blood timber front, transparent openings (2400x1792) | no lettering; openings at x 564-1138 and 1646-2218, y 744-1392; door 1286-1504 x 960-1390 |
| storefront/s5-door.webp | glazed ox-blood door with brass handle, for the central opening (1200x2370) | single piece, hinged left in CSS |
| storefront/s7-awning.webp | striped scalloped canvas awning (2400x794) | no lettering |
| storefront/s10-pavement.webp | wet flagstone pavement and kerb (3168x511) | no people |
| dubai-skyline.webp | dusk skyline with a tall spire | no logos |
| dubai-dunes.webp | dunes, low buildings, palms | no people |
| dubai-suitcases.webp | two stickered suitcases with a wok tied on | stickers without writing |
| your-table.webp | laid table, steamer basket, lantern, empty chair turned to the reader | no people |
| ../paper-crumpled.webp | tileable crumpled sand paper (title cards, wipes) | texture, no reference image |

The 2K re-render of opening-harbour.webp also used style frame A as its reference.

## Depth plates (spec 2026-11-27 §3; Task 10, 28 Nov 2026)
Optional slots (src/data/story-art-slots.ts, `optional: true`): each renders nothing until its file is here.
**Owner approval: pending** (the owner approves each plate before ship).

Foreground plates were generated on Higgsfield with GPT Image 2.6 (`gpt_image_2_6`, quality high, 4k, 21:9,
`background: transparent`), one attempt each except London (two), 3.25 credits per attempt. References for every plate: harbour-hills-far.webp and
opening-harbour.webp (style frame A), plus the scene's own far layer where named. Output 3840x1648 PNG, resized to
2688x1154 WebP with alpha (sharp, q76). Every prompt ended with the same style and palette block:

> ...matching the reference images' style exactly: layered matte cut paper, visible shared paper grain, torn deckled
> edges, a hard offset shadow under each paper layer, flat even light. [subject] Everything else ... is completely empty
> transparent background. Palette strictly limited to five inks and their tints: warm ink black-brown, tiger orange,
> muted gold, sand, slate blue-grey. No people, no characters, no animals, no tigers, no text, no letters, no signage,
> no watermark.

| File | Extra reference | Subject in the prompt | Credits |
|---|---|---|---|
| canton-fg.webp | none | "a Chinese harbour quayside seen up close. At the far LEFT edge, two weathered timber mooring posts with coiled rope, cropped by the frame. At the far RIGHT edge, one tall timber post with rigging ropes slanting out of frame and a corner of a furled sail. Along the very BOTTOM edge, a thin strip of dark quay planks." (+ "no boats in the centre") | 3.25 |
| tangra-fg.webp | tangra-lane-far.webp | "At the far LEFT edge, a large spoked wooden rickshaw wheel, cropped by the bottom-left corner. At the far RIGHT edge, three round paper lanterns hanging on a string from the top-right corner, cropped by the frame. Along the very BOTTOM edge, a thin strip of worn kerb stones." Edited after generation: the rickshaw (left 27%) redrawn at 60% about its foot, kerb refilled from the strip beside it, so it clears tg-bubble1 at 1440. | 3.25 |
| sn-fg.webp | wok-street-night.webp | "At the far LEFT edge and the far RIGHT edge, tall curling plumes of steam cut from pale sand paper, rising from the bottom corners. Along the very BOTTOM edge, the dark timber edge of a street-food counter, with a stack of small bowls only at the far left end and a ladle only at the far right end." | 3.25 |
| london-fg.webp | storefront/s1-neighbours.webp | "At the far LEFT edge and the far RIGHT edge, the dark painted timber jamb of a sash window frame, cropped by the frame. Along the very BOTTOM edge, a low black cast-iron railing with spear-head finials running the full width, short and close to the bottom." | 3.25 |
| nextstop-fg.webp | dubai-skyline.webp | "At the far LEFT edge, the fronds of a date palm reaching in from the top-left corner and its trunk cropped by the frame. At the far RIGHT edge, a smaller cluster of palm fronds and a clay lantern on the ground. Along the very BOTTOM edge, the low rippled lip of a near sand dune." (+ "no buildings") | 3.25 |
| opening-master.webp | — | Not a new picture: opening-harbour.webp upscaled on Higgsfield (Bytedance Image Upscale, 4k), then resized to 3840x2172 (sharp, q76). Served only at 2560px and up. | 2 |

canton-fg.webp stays at q76. A q60 source was tried, but Astro re-encodes every variant at q72, and the coarser source then
grew the 2000w variant served at 1440 from 107 KB to 121 KB.

london-fg.webp is the second attempt, because the first read as metal and photo rather than paper (that first attempt is the
London row in the table above: 3.25 credits, not used). The second used the same references and this full prompt:

> Cut-paper silhouette foreground plate for a paper-cut theatre London Soho street at night, made entirely of layered card
> stock exactly like the reference images: matte paper, torn deckled edges on every piece, a hard offset paper shadow under
> each layer, visible paper grain, flat even light, flat brand inks, no metal sheen, no gloss, no photorealism. At the far
> LEFT edge and the far RIGHT edge, a cut-paper window frame jamb in dark ink card with a sand-paper sill, cropped by the
> frame. Along the very BOTTOM edge, a low railing cut from dark ink card stock as a flat silhouette with simple spear-tip
> finials, short and close to the bottom, with a torn sand-paper pavement strip beneath it. Everything else - the whole
> centre and the upper two thirds between the jambs - is completely empty transparent background. Palette strictly limited
> to five inks and their tints: warm ink black-brown, tiger orange, muted gold, sand, slate blue-grey. No people, no
> characters, no animals, no tigers, no text, no letters, no signage, no watermark.

The haze slots (canton-haze, tangra-haze) have no file: the static CSS haze (.d-haze) does that job, and a tinted copy of
the far layer would load the same art twice.

Total: 21.5 credits (18.25 + 3.25 for the London second attempt), 28 Nov 2026. No person, character or lettering in any plate.
