# /our-story/: true history notes, premium motion, depth art

Status: draft for owner approval, 27 Nov 2026. Builds on docs/STORY-MOTION-PLAN.md and
docs/STORY-AWARD-PLAN.md. Nothing in "What stays fixed" in those plans changes.

## Intent: who this is for
The visitor is a guest who wants to know **how the restaurant's concept was born, and where and how
the cuisine came from**. Every change is judged by one test: *does a guest leave knowing where this
food came from and how Fatt Pundit came to be, and could they read it at their own pace?*

Today the page tells that story only as a fable (Fatt the Hakka cook, Pundit the scholar). It never
says which parts are legend, three lines contradict the history, and on desktop the words go by too
fast to read. The motion also has tells that read cheap (see "Motion audit" below).

## Goals
1. **True notes.** Each of the 5 chapters gets a short "What really happened" note, sourced, so a
   guest can tell legend from history. The fable stays.
2. **Fix the fable's errors** (momos, Tangra as the first Chinatown, generations squeezed into one
   meeting).
3. **Readable at any scroll speed on desktop**, as phones already are.
4. **Premium motion:** no hard cuts, no blinking caption box, characters alive while the guest
   reads, calm title reveals, one easing family.
5. **Real depth:** parallax planes at distinct speeds, a slow camera push during holds, foreground
   pieces, haze baked into the art.
6. **A founders slot** in the London chapter, shown only once the client confirms the facts.

## Non-goals
- No new story beats: the cold open, the argument staged as shadow play and the single ending
  (review items #9, #10, #11) stay out. They are a later piece.
- No change to booking, the gold #end section, the tasting strip or the tiger quiz.
- No new JS animation library, no smooth-scroll library (award plan decision 1 stands).
- No new character art. The tigers in place are final (owner, 25 Nov).

## Anti-goals (a failure even if it "works")
- Any history claim on the page without a source, or any founder fact the client hasn't confirmed.
- Motion that makes the text harder to read than today, on any device.
- Phones losing their current pacing, or reduced motion / "Read as a comic" / no-JS losing content.
- Breaking the fixed perf budget from STORY-MOTION-PLAN on /our-story/: perf ≥85, CLS ≤0.05,
  page weight ≤1100 KB, dropped frames ≤2%. If depth can't hold it, cut in this order: foreground
  plates on phones, the dolly, idle loops on phones. The 3840w opening master is served only via
  srcset to ≥2560px viewports. *(my call)*
- Art in a seventh visual language: every new plate follows style frame A (B1) and the five brand inks.

## Constraints
- Pure CSS scroll-driven animations; transform and opacity only; never animate filter/blur.
- Everything new lives inside the existing gate (supports `view()` + no reduced motion + not comic,
  global.css "Story scenes"). Idle loops also stop under `html[data-motion='paused']`.
- Text lives in `src/data/story.ts`; schema/validation changes go with it.
- AI art is allowed for backgrounds, props and plates, not characters (award plan decision 2), and the
  owner approves every image before it ships.
- `npm run verify` green, `docs/qa/story-motion/check.mjs` passes, perf budget held.

## Approaches considered
| | What | Trade-off |
|---|---|---|
| A | Motion polish in code only | Low risk, fixes readability; depth stays flat. |
| **B (chosen)** | **A + real depth with new art plates** | Most cinematic; each image needs owner approval, medium perf risk, about twice the work. |
| C | A + new story beats (cold open, shadow play, one ending) | Biggest story gain but restructures chapters; deferred. |

Content: "keep the fable, add true notes" was chosen over "fable only, sharpened" because the fable
alone can't answer the guest's real question.

## The design

### 1. True notes
**Data.** Each chapter in `story.ts` gets a `truth` block:
`{ text: string; sources: { label: string; url: string }[]; needsClient?: boolean }`.
Founder lines carry `needsClient: true` and are not rendered until set to false.

**Draft note text** (sources gathered 27 Nov; final wording is the builder's within these facts):
- *Guangdong:* Chinese settlers reached Bengal in the 1770s. A trader remembered as Tong Achew was
  granted land on the Hooghly near Budge Budge, where his countrymen grew sugarcane. Many later
  arrivals were Hakka. (Telegraph India; Scroll.in)
- *Calcutta:* After Achew, the settlers moved into Calcutta. The first Chinatown grew around Tiretta
  Bazar in the 1800s; Tangra, on the eastern edge, came in the early 1900s, when Hakka families ran
  its tanneries and shoe trades. (BBC Travel; Mint; Open University)
- *Something new:* It took generations, not one meeting. Calcutta's first Chinese restaurant, Nanking,
  opened in 1924. Cooks added green chilli, onion, coriander and garam masala to Chinese technique,
  giving dishes like chilli chicken that are unknown in China. Momos came separately, from Tibetan
  and Nepali kitchens. (Scroll.in; BBC Travel; Smithsonian)
- *London:* Fatt Pundit opened at 77 Berwick Street, Soho, in March 2019, with interiors drawn from
  Tangra; Covent Garden followed on Maiden Lane in October 2021. **[needsClient]** Founded by
  brothers Huzefa and Hamza Sajawal, inspired by their grandmother's cooking. (Eater London;
  Restaurant Online)
- *Next stop:* Kolkata-style Chinese food has travelled the world. Next: Mall of the Emirates, Dubai.
  (Time Out Dubai)

**Source URLs** (read 27 Nov; if one no longer supports its exact claim, drop the claim rather than
substitute an unread source):
- Telegraph India, Tong Achew and Kolkata's Chinatowns: https://www.telegraphindia.com/my-kolkata/places/the-story-of-tong-achew-of-achipur-and-how-kolkatas-chinatowns-grew/cid/1991536
- Scroll.in, how India fell in love with Chinese food (Achew 1778, Nanking 1924): https://scroll.in/magazine/898067/the-story-of-how-india-fell-in-love-with-chinese-food
- BBC Travel, India's disappearing Chinese community: https://www.bbc.com/travel/article/20230511-indias-disappearing-chinese-community
- Mint, Tangra cuisine: https://www.livemint.com/mint-lounge/food/tangra-cuisine-indian-chinese-kolkata-11721630993854.html
- Open University, 1962 internment and community trades: https://research.open.ac.uk/news/1962s-sino-indian-border-war-lasted-four-weeks-internment-indias-chinese-community-lasted
- Smithsonian, history of momo: https://www.smithsonianmag.com/travel/a-history-of-momo-the-dumpling-that-defines-nepali-cuisine-180988395/
- Eater London, Fatt Pundit opening (Berwick St, March 2019, Tangra interiors): https://london.eater.com/2019/2/28/18244451/desi-chinese-indo-chinese-restaurants-london-fatt-pundit-soho-opening
- Restaurant Online, Covent Garden opening and founders: https://www.restaurantonline.co.uk/Article/2021/10/18/Latest-opening-Fatt-Pundit-Covent-Garden/
- Time Out Dubai, Mall of the Emirates 2026: https://www.timeoutdubai.com/news/new-mall-of-the-emirates-2026-spots

`needsClient` is per sentence (the London note shows without the founders line).

The hero line "Fatt is a common Chinese surname…" stays: it is the restaurant's own published
explanation (fattpundit.co.uk). The CLIENT-INPUTS row only asks whether to keep it. *(my call)*

"Don't claim" list (never on the page): first Indo-Chinese restaurant in London/UK; momos as
Indo-Chinese or Hakka; Hakka noodles as a traditional Hakka dish; Nelson Wang inventing Manchurian as
fact; a named inventor or date for chilli chicken; a single peak population figure; "200 years of
Indo-Chinese cuisine".

**Fable fixes in `story.ts`:**
- p04: "In Tangra, the city's Chinatown" → "In Calcutta's Chinatown" (Tangra detail moves to the note).
- p08: "Momos from steel steamers. Chilli chicken. Hakka noodles." → chilli chicken and Hakka noodles
  as theirs; momos credited to Himalayan kitchens across town.
- p12: drop "The Hangout" until the client confirms it (keep "Mall of the Emirates").
- Alt text that mentions momos follows the same fix.

**How the note looks and plays (my call):** a "What really happened" index card, a different paper
and type from the comic (a plain serif on off-white card, small gold rule, the label in small caps)
so it reads as the historian's voice, not a character's.
- *Scenes (owner, 27 Nov):* the card sits **between chapters in normal page flow**, not on a pinned
  stage and not scroll-timed, so the guest reads it at their own pace. It enters with the page's
  usual reveal and the next stage's torn edge tears in over it. Real text (not aria-hidden); the
  transcript does not repeat it, so screen readers hear it once.
- *Comic / reduced motion / no JS:* the same card sits after the chapter's panels.
- *Sources:* a "Sources" `<details>` after the last chapter, before #end, listing every source once.

**Founders slot:** the London note has the founder sentence wired but hidden behind `needsClient`.
New CLIENT-INPUTS rows: confirm founders' names and grandmother line; "Fatt" meaning (surname vs
"Tom Fatt", the founder's 2023 quote); "The Hangout" at Mall of the Emirates.

### 2. Motion polish
1. **Desktop on the beat score.** Desktop uses the same beat system phones use (`--beat`, StoryScene
   `beats`): entrance 1 beat, exit ≥0.5 beat, caption hold ≥ ceil(words/2) beats, bubble ≥2 beats.
   Delete the "halve the fades on wider screens" rule (global.css ~262). Opening track ≥200vh.
   Desktop may use a shorter beat than phones (about 22svh vs 30svh). **Length (owner, 27 Nov):
   readability wins over length; target about 34 desktop screens and 42 phone screens including the
   notes** (today about 19 and 37). No caption text is cut to save length. Builder reports the final
   counts.
2. **No hard cuts.** A reusable torn-paper wipe preset (a sand sheet with the existing `--torn-top`
   edge, translateX across the stage) or a 1-beat dip to colour replaces the cuts in Next Stop (Dubai
   out), Something New (wok out, photos) and London (sky, bubble out). London's door push is the
   model for motivated moves.
3. **One persistent caption plate** per stage (the existing `.cap-plate`); only the words crossfade,
   with a small rise.
4. **Idle life.** Character sway becomes a time-based loop (5-7 s, ease-in-out, alternate, per-character
   offset) layered on the scroll-linked entrance, so characters breathe while the guest reads. Stops
   for Pause motion and reduced motion.
5. **Calm titles.** Chapter and opening titles reveal as a word-by-word line mask (clip, rise from
   100%, no rotation); exit as lift and fade. Replaces the per-letter scatter.
6. **One easing family.** `--ease-land` = `--curve-out`, `--ease-stamp` = `--curve-spring`; overshoot on
   transform only (split `fx-pop`); no linear entrances left (Canton compass, London `lo-m`).
7. **Optional, builder decides after a Safari check:** text never parked half-faded, via a step-end
   scroll flip of a registered property plus a short transition. Skip if Safari support is shaky.

### 3. Depth
- **Speed ratios** per scene: far 0.2×, mid 0.5×, near 1×, foreground ≥1.5×.
- **Slow dolly** on the set group during holds (scale 1→1.04).
- **Haze** as a static gradient between planes or baked into the far plate; never animated blur.
- Budget: ≤12 animated layers per stage; `will-change` only while pinned.

**New art (owner approves each image):**
| Scene | Plate |
|---|---|
| Harbour / at sea | foreground quay posts and rigging; far hills with baked haze |
| Tangra | foreground lanterns or a rickshaw wheel; far lane with baked haze |
| Something new | foreground steam/counter edge |
| London | foreground window frame or Soho railing |
| Next stop | foreground plate framing the Dubai skyline |
| Opening | 3840w master so the push-in can go past 1.06 |

All plates: style frame A, five brand inks, matte, shared grain, torn edges, AVIF/WebP via the
existing image pipeline, slots registered in the story-art manifest (`src/data/story-art*.ts`). Code
ships with each plate behind its slot so a missing or unapproved image falls back to today's look.

### 4. The same facts on other pages (owner, 27 Nov)
Small wording edits only, no motion or layout changes, so the site never contradicts the notes:
- Home: "Tangra, Calcutta's Chinatown, where Indo-Chinese food is born" (Voyage, VoyageCalcutta,
  Doors) → wording that doesn't call Tangra *the* Chinatown or the single birthplace.
- SiteFooter and Goodbye: "Hakka cooking from Tangra, Calcutta's Chinatown" → same fix.
- `menus.json`: the line tying steamed dumplings/momos to Tangra.
Builder greps `src/` for "Chinatown", "Tangra" and "momo" and lists every hit it changed or kept.

### 5. Small fixes riding along
- Remove raw hex colours outside the brand inks in ChapterSomethingNew and ChapterTangra.
- Fix stale comments ("characters stay storyboard cards", "travellers card stays a quiet placeholder")
  and `tasks/todo.md:75`.

## Order
1. True notes + fable fixes + other-page wording + CLIENT-INPUTS rows (content, no motion risk).
2. Motion polish 2.1-2.6.
3. Depth code with fallbacks, then art plates one scene at a time as the owner approves them.

## Left to the builder
- Exact note wording within the facts and sources above; card typography within the brand fonts.
- Exact beat counts per caption, wipe direction, idle-sway amplitude (≤2°).
- Whether 2.7 ships.
- Art generation tool and prompts (Higgsfield per the award plan), within style frame A.
- How to split the work into commits/PRs.

## Proof
- `npm run verify` green; `docs/qa/story-motion/check.mjs` all passed at both widths.
- Perf budget on /our-story/ no worse than the baseline above.
- Screenshots 1440 and 390 of every note card, in scenes and comic; reduced motion and JS-off show
  every note.
- A measured readability table: per caption/bubble/note, the vh it is fully readable on desktop and
  phone (target ≥ ceil(words/2) beats).
