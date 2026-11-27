# Story: true notes, premium motion, depth — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** /our-story/ tells guests what really happened beside the fable, reads at any scroll speed, and moves like a premium scrollytelling piece with real depth.

**Architecture:** Content goes in `src/data/story.ts` (a `truth` block per chapter) and renders through one new `TruthNote.astro` between chapters in normal flow. Motion stays pure CSS in `src/styles/global.css` "Story scenes" plus each chapter's style block; desktop ranges stay % of track, and tracks lengthen so holds become readable. Depth adds optional foreground/haze slots to the story-art manifest that render nothing until art exists.

**Tech Stack:** Astro 7, TypeScript strict, CSS scroll-driven animations (`animation-timeline: --scene`), Vitest (`tests/unit`), Playwright (`tests/e2e`), `docs/qa/story-motion/check.mjs`.

**Spec:** `docs/superpowers/specs/2026-11-27-story-truth-and-premium-motion-design.md` (read it; this plan argues from it).

**Branch:** all work on `story-truth-motion`, cut from `door-video-squash` at `c04af17`. Never commit to `main`.

## Global Constraints
- Transform and opacity only; never animate `filter`/blur. ≤12 animated layers per stage.
- Every new motion rule sits inside the existing gate: `@supports (animation-timeline: view())` + `prefers-reduced-motion: no-preference` + `:root.js:not([data-story='comic'])`. Idle loops also stop under `html[data-motion='paused']`.
- Perf budget on /our-story/: perf ≥85, CLS ≤0.05, page weight ≤1100 KB, dropped frames ≤2% (`npm run perf:budget`).
- No history claim without a source URL from the spec's list; founder sentence hidden (`needsClient: true`).
- "Don't claim" phrases never appear in `src/` copy (list in spec §1).
- Phones keep their beat pacing (`--beat: 30svh`, `beats` prop). No caption text cut to save length.
- Colours: brand inks/tokens only, no new raw hex.
- `npm run verify` green before every commit that touches `src/`. Commit messages end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus
1. **Reader stops scrolling mid-caption on desktop** → caption stays fully readable, never parked half-faded. Pinned by the readability check in Task 8.
2. **"Read as a comic" switched on mid-page, or reduced motion** → every truth note and the Sources list still show, once. Pinned in Task 2's e2e test.
3. **Screen reader while scenes play** → each note heard once (not in transcript and card both). Pinned in Task 2.
4. **A depth slot with no art file** → stage looks exactly as today, no broken image, no empty box. Pinned in Task 9's unit test.
5. **Pause motion toggle** (`data-motion='paused'`) → idle sway stops. Pinned in Task 6's e2e test.

---

### Task 1: Truth notes in the data, fable fixes

**Files:**
- Modify: `src/data/story.ts` (types at :45-51, chapters p04 :100, p08 :147, p12 :195, header comment)
- Create: `tests/unit/story-truth.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export interface TruthSource { label: string; url: string }
  export interface TruthSentence { text: string; needsClient?: boolean }
  export interface Truth { sentences: TruthSentence[]; sources: TruthSource[] }
  // Chapter gains: truth: Truth
  export function truthText(c: Chapter): string        // confirmed sentences only, joined by ' '
  export function allSources(): TruthSource[]          // unique by url, story order
  export const DONT_CLAIM: RegExp[]
  ```

- [ ] **Step 1: Branch.** `git switch -c story-truth-motion` (from `c04af17`). Expected: `Switched to a new branch 'story-truth-motion'`.
- [ ] **Step 2: Write the failing test** `tests/unit/story-truth.test.ts`:
  - `every chapter has a truth note with at least one https source` — for each chapter: `truthText(c).length > 40`, `c.truth.sources.length >= 1`, every `url` starts with `https://`.
  - `sources come only from the spec list` — every `allSources()` host ∈ `['www.telegraphindia.com','scroll.in','www.bbc.com','www.livemint.com','research.open.ac.uk','www.smithsonianmag.com','london.eater.com','www.restaurantonline.co.uk','www.timeoutdubai.com']`.
  - `founder line stays hidden` — `truthText(london)` does not match `/Sajawal|Huzefa|Hamza|grandmother/`; the raw `london.truth.sentences` does contain one sentence with `needsClient: true` matching `/Sajawal/`.
  - `fable fixes` — p04 caption does not match `/In Tangra, the city's Chinatown/`; p08 caption does not credit momos to the pair (`!/^Momos from steel steamers/.test(p08.caption)`) and contains `/Himalayan/`; p12 caption does not contain `The Hangout`.
  - `no don't-claim phrase in any story text` — for every caption, bubble, alt and `truthText`, no `DONT_CLAIM` regex matches.
- [ ] **Step 3: Run** `npx vitest run tests/unit/story-truth.test.ts` → FAIL (`truthText` not exported).
- [ ] **Step 4: Implement** the types, `truthText`, `allSources` and `DONT_CLAIM` (regexes for: `first Indo-Chinese restaurant in (London|the UK|Britain)`, `momos? (are|is) (Indo-Chinese|Hakka)`, `traditional Hakka dish`, `Nelson Wang (invented|created)`, `200 years of Indo-Chinese`). Fill each chapter's `truth` from the spec §1 draft text, one sentence per entry, with the spec's URLs; the London founder sentence gets `needsClient: true`. Apply the three caption fixes (p04 → "In Calcutta's Chinatown…"; p08 → chilli chicken and Hakka noodles theirs, momos "from Himalayan kitchens across town"; p12 → "Mall of the Emirates", no "The Hangout") and the matching alt text. Update the header comment so it no longer states the founders as fact.
- [ ] **Step 5: Run** `npx vitest run tests/unit/` → PASS (story-art test still passes).
- [ ] **Step 6: Commit** `feat(story): what-really-happened notes in the data; fable fixes for momos, Tangra, Dubai`.

### Task 2: TruthNote card + Sources list on the page

**Files:**
- Create: `src/components/story/TruthNote.astro`
- Modify: `src/pages/our-story.astro` (chapter loop :70-90, before `#end`), `tests/e2e/story.spec.ts`

**Interfaces:**
- Consumes: `truthText`, `allSources`, `Chapter` from Task 1.
- Produces: `<TruthNote chapter={c} />` renders `<aside class="truth-note" aria-labelledby={`${c.id}-truth`}>` with an `h3` "What really happened", the confirmed text, and the chapter's source labels as links.

- [ ] **Step 1: Write failing e2e tests** in `tests/e2e/story.spec.ts`:
  - `five truth notes visible in scenes mode` — `page.locator('.truth-note')` count 5, each `toBeVisible()` after `scrollIntoViewIfNeeded()`.
  - `notes and sources in comic mode, reduced motion and JS off` — three contexts (`localStorage fp-story=comic`; `reducedMotion: 'reduce'`; `javaScriptEnabled: false`): 5 visible `.truth-note`, and `details.story-sources a` count = number of unique sources (9).
  - `each note is read once` — no `.story-transcript li` text contains the first 30 chars of any note.
  - `founder line not on the page` — `main` text does not match `/Sajawal/`.
- [ ] **Step 2: Run** `npx playwright test tests/e2e/story.spec.ts` → FAIL (no `.truth-note`).
- [ ] **Step 3: Implement** `TruthNote.astro`: off-white card (`.surface-paper-light` tokens), plain serif body (brand note font, upright), small-caps label, 56px gold rule (`--fp-rule-strong`), max 60ch, `.fp-link` source links. Place it after each `.story-chapter` wrapper (outside the sticky stage, in flow), and give the next stage's torn top edge room to tear in over it (reuse `--edge-h`). Add `<details class="story-sources"><summary>Sources</summary><ol>…</ol></details>` after the last chapter, before `#end`. Card is a reveal with the existing `reveal.ts` pattern; with JS off it is plain visible.
- [ ] **Step 4: Run** the e2e file → PASS. Run `npm run verify` → green.
- [ ] **Step 5: Screenshot** 1440×900 and 390×844 of one note in scenes and in comic to `docs/qa/story-motion/truth-*.png`.
- [ ] **Step 6: Commit** `feat(story): "What really happened" cards between chapters and a Sources list`.

### Task 3: Same facts on other pages + client questions

**Files:**
- Modify: `src/components/scenes/HomeHero.astro:40`, `Doors.astro:95`, `Voyage.tsx:535`, `VoyageCalcutta.tsx:7`, `ThePlates.astro:59`, `src/components/site/SiteFooter.astro:28`, `Goodbye.astro:43`, `src/pages/index.astro:152,159`, `src/pages/our-story.astro:40`, `src/data/menus.json` (6 "All meals in Tangra start with these…" notes), `docs/CLIENT-INPUTS.md`
- Create: `tests/unit/site-facts.test.ts`

- [ ] **Step 1: Failing test** `tests/unit/site-facts.test.ts`: read every file under `src/` (fs glob, skip `assets/`); assert none matches `/Tangra, (its|Calcutta's) Chinatown/`, `/where Indo-Chinese food is born/`, `/All meals in Tangra start with these/`, or any `DONT_CLAIM` regex.
- [ ] **Step 2: Run** → FAIL listing the hits.
- [ ] **Step 3: Edit copy.** "Tangra, Calcutta's Chinatown" → "Tangra, Calcutta's Hakka Chinatown"; "Calcutta's Chinatown" alone (HomeHero) stays; "where Indo-Chinese food is born" → "where Indo-Chinese food grew up"; Voyage/VoyageCalcutta "In Tangra, its Chinatown" → "In Tangra, its Hakka Chinatown"; menus note → "Hearty steamed dumplings straight from the steel steamers, served with a spicy chutney, with influences from…" (keep the rest of each note verbatim). our-story description: "a scholar in Calcutta" instead of "in Calcutta's Chinatown".
- [ ] **Step 4: CLIENT-INPUTS** — add rows: confirm founders' names and grandmother line (Restaurant Online, 2021); "Fatt" meaning (site's surname line vs founder's 2023 "Tom Fatt" quote); "The Hangout" at Mall of the Emirates; menu momo note reworded on the site, printed menu unchanged.
- [ ] **Step 5: Run** `npx vitest run` and `npm run verify` → green.
- [ ] **Step 6: Commit** `fix(copy): Tangra and momo wording matches the story's true notes`.

### Task 4: One easing family; no linear entrances

**Files:** Modify `src/styles/global.css` (:242 `fx-pop`, :303 ease vars), `src/styles/tokens.css:84-104` (read only), `src/components/story/scenes/ChapterCanton.astro:42,92`, `ChapterLondon.astro:187`, `src/components/story/StoryOpening.astro:47`

- [ ] **Step 1:** Set `--ease-land: var(--curve-out); --ease-stamp: var(--curve-spring);`. Split `fx-pop` into a transform keyframe (overshoot) + an opacity keyframe on `--curve-out` (pattern: existing `fx-move-t`). Give `sh-compass`, London `lo-m` (`--e`) and the opening letters `fx-ease`.
- [ ] **Step 2: Verify** `grep -n "linear" src/components/story -r` shows no entrance using linear (repeat-only loops excepted, list them in the commit body). `node docs/qa/story-motion/check.mjs` passes; `npm run verify` green.
- [ ] **Step 3: Commit** `feat(story-motion): one easing family; overshoot on transform only`.

### Task 5: One caption plate per stage; calm titles

**Files:** Modify `src/styles/global.css` (:342-345 `.cap`/`.cap-plate`, :370-371 `.tl`), all 5 `scenes/Chapter*.astro` caption markup and title markup, `StoryOpening.astro`

- [ ] **Step 1:** Each stage's `.scene-text` gets one `.cap-plate` that fades in with the first caption and out with the last; individual `.cap` lose their own plate and crossfade text only with a 0.5em rise. Plate size: fixed to the longest caption of that stage (min-height via the existing `--cap-h` or measured in CSS), so it never resizes.
- [ ] **Step 2:** Replace per-letter `.tl` scatter with a word line-mask: each word in `overflow: clip` wrapper, inner span `translateY(100%)→0`, stagger 0.6% of track per word, no rotation; exit = lift 0.3em + fade. Remove the per-letter spans (`words` builders in chapters and opening) — keeps the `h2` text intact for SR.
- [ ] **Step 3: Verify** check.mjs passes at both widths; `npm run verify` green; screenshot a title mid-reveal and a caption swap (desktop) to `docs/qa/story-motion/`.
- [ ] **Step 4: Commit** `feat(story-motion): steady caption plate; titles rise word by word`.

### Task 6: Idle sway while reading

**Files:** Modify `src/styles/global.css` (:250-255 `.fx-rock`, :280 `@keyframes fx-rock`, :734 paused list), `tests/e2e/story.spec.ts`

- [ ] **Step 1: Failing e2e** `idle sway runs on time and pauses`: on desktop, scroll to Tangra, read `getAnimations()` of `.tg-pundit .cast-art` → one animation with `timeline` = document timeline and `playState` 'running'; set `document.documentElement.dataset.motion='paused'` → `playState` 'paused'; with `reducedMotion: 'reduce'` no such animation.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement** `@keyframes fx-sway` (rotate −amp → +amp, amp = `var(--rock-a)` deg capped at 2deg), `animation: fx-sway var(--sway-dur, 6s) ease-in-out infinite alternate; animation-delay: calc(var(--sway-i, 0) * -1.7s)` on `.cast-art.fx-rock`, replacing the scroll-linked rock; entrances stay scroll-linked on the parent. Add `.fx-rock` to the paused selector list. Per-character `--sway-i` in chapter markup.
- [ ] **Step 4: Run** e2e → PASS; check.mjs + verify green.
- [ ] **Step 5: Commit** `feat(story-motion): characters sway on their own while the guest reads`.

### Task 7: Torn-paper wipe replaces hard cuts

**Files:** Modify `src/styles/global.css` (new preset beside "Between stages" :268), `scenes/ChapterNextStop.astro:88,97-98`, `ChapterSomethingNew.astro:116,141`, `ChapterLondon.astro:215,304`

- [ ] **Step 1:** New preset `.fx-wipe`: a full-stage sand sheet (`--fp-*` paper token) with `--torn-top` mask turned 90° as its leading edge, `translateX(-105%) → 0 → 105%` over `--from`/`--to`, opaque at the midpoint where the outgoing and incoming layers swap. One element per cut.
- [ ] **Step 2:** Replace each listed hard cut with a wipe lasting ≥6% of track (or a 1-beat dip to the chapter `--sky` colour where a wipe would cross a caption). The swap of the outgoing/incoming layer happens inside the wipe's opaque window.
- [ ] **Step 3: Verify** check.mjs passes; a scripted scroll at 1440 captures the frame before, mid and after each cut (`docs/qa/story-motion/wipe-*.png`) with no frame showing both scenes overlapping or blank paper; verify green.
- [ ] **Step 4: Commit** `feat(story-motion): torn-paper wipes instead of hard cuts`.

### Task 8: Desktop pacing for reading

**Files:** Modify `src/styles/global.css:262-267` (delete the ≥600px halving rule), `StoryOpening.astro:35` (`h` ≥ 200vh), `h=` on every `StoryScene` in the 5 chapters; Create `docs/qa/story-motion/readability.mjs`

- [ ] **Step 1: Write** `readability.mjs` (Playwright, against `astro preview` on :4321, viewport 1440×900 and 390×844): for every `.scene-text .cap`, `.scene-bubble`, step-scroll the page in 1vh increments through its track, record the vh span where computed opacity ≥0.99, word count from `textContent`. Pass rule: span ≥ `ceil(words/2) × beatVh`, with `beatVh` = 22 at 1440, 30 at 390. Print a table (id, words, readable vh, target, pass) and the total page height in screens; exit 1 on any fail.
- [ ] **Step 2: Run** it → FAIL on desktop (record the table in the task report).
- [ ] **Step 3:** Delete the halving rule. Raise each chapter's desktop `h` (ranges stay %) until every caption and bubble passes; captions whose window is too narrow in % get their `--from/--to` widened rather than the whole track. Opening `h="200vh"`. Phones untouched (`beats` unchanged).
- [ ] **Step 4: Run** readability.mjs → PASS both widths; report desktop and phone screen totals (target about 34 / 42 incl. notes). check.mjs + verify green.
- [ ] **Step 5: Commit** `feat(story-motion): desktop paced for reading; opening no longer blows past`.

### Task 9: Depth engine with optional slots

**Files:** Modify `src/data/story-art-slots.ts` (LAYERS tuple at :43, add `optional`), `src/data/story-art.ts`, `src/components/story/SceneArt.astro:31-62`, `src/styles/global.css` (new depth rules), the 5 chapters + `StoryOpening.astro:66-67`; Modify `tests/unit/story-art.test.ts`

**Interfaces:**
- Produces: slot ids `canton-fg`, `canton-haze`, `tangra-fg`, `tangra-haze`, `sn-fg`, `london-fg`, `nextstop-fg`, `opening-master`; `ArtSlotSpec.optional?: boolean`; `<SceneArt name=… optional />` renders nothing when the slot has no image.

- [ ] **Step 1: Failing unit test** in `story-art.test.ts`: `optional depth slots render nothing without art` — each id above exists with `optional: true`; the existing "no placeholder" test skips optional slots; `storyArt(id).image` may be undefined only when `optional`.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement** the slots and `SceneArt` `optional` (no fallback art, no element). Depth rules: classes `.d-far` (0.2×), `.d-mid` (0.5×), `.d-near` (1×), `.d-fg` (1.6×) set the translate distance multiplier on the existing `fx-move` vars; a `.d-dolly` on each `-set` group: `scale 1 → 1.04` across the hold ranges; static haze `linear-gradient` between far and mid using the chapter `--sky` at 0→35% alpha. Assign classes to existing layers per scene; add the new optional fg/haze SceneArt elements. `will-change: transform` only on `.d-fg`/`.d-dolly` and only inside the gate. Opening: `srcset` entry for `opening-master` at 3840w, used only `(min-width: 2560px)`; push-in cap raised to 1.12 only when it loads.
- [ ] **Step 4: Run** unit tests → PASS; check.mjs passes; `npm run perf:budget` on /our-story/ within the Global Constraints budget (record numbers); verify green.
- [ ] **Step 5: Commit** `feat(story-motion): parallax planes, slow dolly, haze; optional depth-art slots`.

### Task 10: Depth art plates (owner approval gate)

**Files:** Create `src/assets/images/story/layers/{canton-fg,canton-haze,tangra-fg,tangra-haze,sn-fg,london-fg,nextstop-fg}.webp` and `opening-master.webp` (3840w); Modify `src/assets/images/story/layers/README.md`

- [ ] **Step 1: Stop and ask the user** before generating: list the 8 plates, the tool (Higgsfield per award plan), and the expected credit cost. Generate nothing without a yes.
- [ ] **Step 2:** On yes, generate each plate to style frame A (B1): five brand inks, matte, shared grain, torn edges, transparent where it's a foreground. Sizes: fg plates 2688w transparent; haze 2688w; opening 3840w. No characters.
- [ ] **Step 3:** Drop each approved file in place (the slot picks it up); README lists each plate, prompt and approval date.
- [ ] **Step 4: Verify** perf budget still holds (page weight ≤1100 KB at 1440 — the 3840 master must not load there); check.mjs passes; screenshots of every stage at 1440 and 390 into `docs/qa/story-motion/depth-*.png`.
- [ ] **Step 5: Commit** `feat(story-art): depth plates for every scene`.

### Task 11: Ride-along fixes and final review

**Files:** Modify `scenes/ChapterSomethingNew.astro:122,177-256`, `ChapterTangra.astro:87,129`, `ChapterNextStop.astro:99`, `tasks/todo.md:75`

- [ ] **Step 1:** Replace raw hex in the listed lines with brand tokens (`--color-*`/`--fp-*`); `npm run test:contrast` green. Fix the two stale comments and the todo line.
- [ ] **Step 2: Full proof:** `npm run verify`, `npx playwright test`, `node docs/qa/story-motion/check.mjs`, `node docs/qa/story-motion/readability.mjs`, `npm run perf:budget` (median of 3). All pass; record numbers in `tasks/todo.md` under a new "Story truth + premium motion" heading.
- [ ] **Step 3:** Run the `reviewer` agent once on `git diff c04af17...HEAD` against the spec; fix real gaps.
- [ ] **Step 4: Commit** `chore(story): brand inks only, stale notes cleared, proof recorded`. Leave the branch unmerged for the user's preview (`npm run dev` → http://localhost:4321/our-story/).
