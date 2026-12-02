---
name: Fatt Pundit
description: One site for Fatt Pundit Soho, Covent Garden and Dubai, told as a traveller's paper trail from Tangra.
colors:
  ink: "#2c2925"
  tiger: "#f15d3d"
  gold: "#cba052"
  sand: "#dac7b5"
  slate: "#758591"
  tiger-deep: "#93321b"
  gold-deep: "#6b4c18"
  slate-deep: "#465460"
  tiger-bright: "#f5836a"
  slate-bright: "#a9b6bf"
  ink-deep: "#1a1714"
  night: "#0d0b09"
  paper: "#f6efe4"
  paper-light: "#faf6ef"
  ink-muted: "#4d463e"
  rule-sand: "#a8957f"
  tiger-pressed: "#d95437"
typography:
  display:
    fontFamily: "American Typewriter, FP Typewriter Fallback, Courier New, monospace"
    fontSize: "clamp(2.75rem, 1.636rem + 4.571vw, 5.75rem)"
    fontWeight: 700
    lineHeight: 0.92
    letterSpacing: "0.1em"
  headline:
    fontFamily: "American Typewriter, FP Typewriter Fallback, Courier New, monospace"
    fontSize: "clamp(2.375rem, 1.261rem + 4.571vw, 5.375rem)"
    fontWeight: 600
    lineHeight: 0.98
    letterSpacing: "0.1em"
  title:
    fontFamily: "American Typewriter, FP Typewriter Fallback, Courier New, monospace"
    fontSize: "clamp(1.375rem, 1.143rem + 0.952vw, 2rem)"
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: "0.1em"
  spoken:
    fontFamily: "Lora, Georgia, serif"
    fontSize: "clamp(1.25rem, 1.018rem + 0.952vw, 1.875rem)"
    fontWeight: 500
    lineHeight: 1.3
  body:
    fontFamily: "American Typewriter, FP Typewriter Fallback, Courier New, monospace"
    fontSize: "clamp(1.0625rem, 1.016rem + 0.19vw, 1.1875rem)"
    fontWeight: 400
    lineHeight: 1.55
    letterSpacing: "0.05em"
  label:
    fontFamily: "American Typewriter, FP Typewriter Fallback, Courier New, monospace"
    fontSize: "clamp(0.875rem, 0.852rem + 0.095vw, 0.9375rem)"
    fontWeight: 700
    lineHeight: 1.3
  tag:
    fontFamily: "American Typewriter, FP Typewriter Fallback, Courier New, monospace"
    fontSize: "clamp(0.75rem, 0.727rem + 0.095vw, 0.8125rem)"
    fontWeight: 700
    letterSpacing: "0.1em"
rounded:
  none: "0px"
spacing:
  "1": "4px"
  "2": "8px"
  "3": "12px"
  "4": "16px"
  "5": "24px"
  "6": "32px"
  "7": "48px"
  "8": "64px"
  "9": "96px"
  "10": "128px"
components:
  button-primary:
    backgroundColor: "{colors.tiger}"
    textColor: "{colors.ink-deep}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "0 24px"
    height: "50px"
  button-primary-hover:
    backgroundColor: "{colors.tiger-pressed}"
    textColor: "{colors.ink-deep}"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "0 24px"
    height: "50px"
  button-secondary-hover:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.sand}"
  button-small:
    padding: "0 16px"
    height: "44px"
  input:
    backgroundColor: "{colors.paper-light}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "10px 14px"
    height: "48px"
  chip:
    backgroundColor: "{colors.paper-light}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "0 16px"
    height: "44px"
  chip-selected:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.sand}"
  ticket-band:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper-light}"
    padding: "10px 24px"
  ticket-body:
    backgroundColor: "{colors.paper-light}"
    textColor: "{colors.ink}"
    padding: "24px"
---

# Design System: Fatt Pundit

## Overview

**Creative North Star: "The Voyage Ledger"**

The site is the paper trail of a journey from Tangra to London and on to Dubai. Facts sit in ruled ledgers like a ship's manifest. The things a guest holds or carries (a booking, a menu, a room, a souvenir) arrive as travel-paper objects: boarding-pass tickets, luggage tags, airmail postcards, prints. Everything is set in typewriter type, inked square and printed in the five brand colours of the B3 guidelines. Nothing is glossy, rounded or blurred.

Density follows the job. Story scenes and branch arrivals are large, spare and slow. The booking desk, menus and facts are tight, ruled and quick to scan, with tabular figures and 44px targets. Six surfaces (day sand, paper, light paper, night ink, deep ink, gold) carry the whole palette; each section picks one and the semantic tokens follow it. Motion is physical: things stamp down, swing in and settle, and scroll scenes move only transform and opacity.

**Key Characteristics:**
- Typewriter type everywhere, with tracked caps for names and titles; Lora Medium Italic only for the one spoken line.
- Square corners on every control and object (0px); circles appear only as status dots and ticket notches.
- Hard, unblurred offset shadows: printed lift, not soft elevation.
- Travel-paper objects, at most one object type per section.
- Brand hues for fills, rules and big type; deep or bright partners for small text.

## Colors

Five brand colours from the B3 guidelines (p.17) plus their text-safe partners, two papers and a night tone.

### Primary
- **Tiger** (Pantone 171 C): the action. Fills primary buttons on every surface but gold, Book links, and big accent type. Never used for small text on light grounds; Tiger Deep takes that job.
- **Tiger Deep**: section labels, links, accent words and error text on sand and paper (4.7:1 on sand).
- **Tiger Bright**: the same roles on night and deep ink (5.8:1 on ink).

### Secondary
- **Gold** (Pantone 7407 C): the gold surface and ornament. On gold the action turns to Ink.
- **Gold Deep**: warning text ("Opening soon") on light grounds.

### Tertiary
- **Slate** (Pantone 7544 C): fills, the airmail edge and illustration. Slate Deep is the success colour ("Open now"); Slate Bright is success on ink (7.0:1).

### Neutral
- **Ink** (Pantone Black C): body text, 2px control edges, strong rules, and the selected state.
- **Ink Deep**: text on Tiger and Gold (5.4:1+), the modal scrim at 60%, the deep surface.
- **Night**: the unlit room past the doors; vignettes and the door scene only.
- **Sand** (Pantone 482 C): the default day surface.
- **Paper**: card stock for menus, tickets and postcards. **Paper Light**: greaseproof sheets, field backgrounds and ticket bodies.
- **Ink Muted** and **Rule Sand**: secondary text and decorative hairlines on sand.

### Named Rules
**The Role, Not Hue Rule.** Components read the semantic `--fp-*` tokens of the surface they sit on (`.surface-day`, `-paper`, `-paper-light`, `-night`, `-deep`, `-gold`), never raw brand colours. A component that names `--color-tiger` directly is a bug.

**The Partner Rule.** Small text never uses a brand hue directly. Tiger, Gold and Slate fill, rule and headline; their Deep or Bright partner carries words under 24px. `scripts/check-contrast.ts` fails the build on any breach.

**The Five Inks Rule.** No hue outside the brand five and their tints. China, receipts and the menu book may keep their real material colours; nothing else may.

## Typography

**Display Font:** American Typewriter (Kameron when built with `FONT_BACKUP=1`; then Courier New, monospace)
**Body Font:** American Typewriter
**Note Font:** Lora Medium Italic (with Georgia, serif)

**Character:** One typewriter voice does everything, from 140px names to 14px captions, so the site reads like a typed manifest. Lora is the only other voice: a human aside, used once per section.

### Hierarchy
- **Display XL** (700, 52 → 140px, 0.92, caps, 0.1em): the home hero only.
- **Display** (700, 44 → 92px, 0.92, caps, 0.1em): a branch name.
- **Headline** (600, 38 → 86px, 0.98, sentence case, 0.1em, balanced): section headlines. An italic Lora phrase may sit inside at 0.92em.
- **Title** (700, 22 → 32px, 1.05, caps, 0.1em): an object's title, such as a dish, ticket or tag.
- **Ledger row** (700, 19 → 22px, 1.25): ledger rows and tag titles.
- **Spoken** (Lora 500 italic, 20 → 30px, 1.3, max 22em): the one spoken line per section.
- **Body** (400, 17 → 19px, 1.55, 0.05em, max 32.7em ≈ 64 characters): copy.
- **Label** (700, 14 → 15px): section labels and form labels.
- **Tag** (700, 12 → 13px, caps, 0.1em): tracked caps on objects only.
- **Fine** (14px): captions and legal.

### Named Rules
**The Typed Manifest Rule.** American Typewriter is the only sans-or-serif face; Lora appears only as Medium Italic, only for spoken lines and accent words. No third family, no condensed cut.

**The Measure-in-em Rule.** Measures are set in em, not ch, because ch changes when the licensed font swaps in.

**The 16px Floor.** Inputs never go under 16px (17px today), or iOS zooms on focus.

## Layout

A 12-column grid capped at 1320px, with margins of clamp(20px, 5vw, 80px) and gutters of clamp(16px, 2vw, 24px). On wide screens a section head puts its label in columns 1–2 and the headline in 3–12 under a 1.5px ink rule. Sections breathe on a 64 → 128px pad, with a 36 → 56px gap from headline to content. Spacing steps on a 4px base (4, 8, 12, 16, 24, 32, 48, 64, 96, 128). Forms switch to two columns only when the form itself is 30rem wide (container query), never by screen width. On phones a 60px dock holds Book; a 72px sticky header sets scroll padding. Every tap target is at least 44px on both axes.

## Elevation & Depth

Printed lift. Surfaces and controls are flat at rest. Paper objects (tickets, tags, prints) sit on a hard, unblurred offset shadow in ink-deep at 35%, like a print slightly out of register. A button lifts 2px on hover over a 4px hard shadow and stamps back down on press. The one blurred shadow belongs to a photo or card lying on the page, and only on static layers.

### Shadow Vocabulary
- **Lift 1** (`3px 3px 0 rgb(26 23 20 / 0.35)`): small objects, a pinned note.
- **Lift 2** (`6px 6px 0 rgb(26 23 20 / 0.35)`): the default object lift (tickets, prints, tags) and a postcard link on hover.
- **Lift 3** (`8px 8px 0 rgb(0 0 0 / 0.45)`): the largest object on a dark surface.
- **Button hover** (`0 4px 0 rgb(26 23 20 / 0.35)`): paired with translateY(-2px).
- **Photo** (`0 10px 28px rgb(44 41 37 / 0.28)`): a photo lying on the page; static layers only.

### Named Rules
**The No-Blur Rule.** Shadows are hard offsets. Blur appears only on the photo shadow and never on anything that scrolls or animates (scroll scenes move only transform and opacity).

## Shapes

Square everywhere: buttons, fields, chips, dialogs and objects have 0px corners. Edges are ink: 1px hairlines for ledger rows, 1.5px for section and ledger top rules, 2px for controls, 3px for dialog panels. Recurring silhouettes come from travel paper: a ticket's dashed tear line with circular notches cut from the surface below; a luggage tag with 22px clipped corners and a punched hole; a postcard's 8px airmail border striped tiger-deep, paper and slate-deep; a print's wide bottom margin for its caption. Circles exist only as status dots. On desktop with motion allowed, prints and tags tilt by up to 1°.

## Components

Stamped and tactile: square, inked, physical. Things press like a rubber stamp and lift like card.

### Buttons
- **Shape:** square (0px), 2px edge, 50px tall (44px small), 24px side padding (16px small).
- **Primary:** Tiger fill and edge, Ink Deep label, bold, sentence case, 0.1em tracking. On the gold surface the action turns to Ink.
- **Secondary:** transparent with an ink edge; on hover it inverts (Ink fill, Sand label).
- **Text:** no box, 2px underline 5px below, thickening to 3px on hover.
- **Hover / Press:** hover lifts 2px over a 4px hard shadow (spring curve, 460ms); press drops 1px and scales to 0.98 in 60ms. Focus is a 3px ring at a 3px offset in the surface ring colour.
- **States:** disabled fades to 45% with a dashed edge (the non-colour cue); busy types three dots after the label; done inverts and shows a tick.

### Chips
- **Style:** the choice chip is a 44px square-cornered box with a 2px ink edge on Paper Light, bold small label. Checkboxes show a square 0.8em box.
- **State:** checked inverts to Ink with a Sand label; hover adds an inset 1px outline; press stamps 1px.

### Cards / Containers
- **Corner Style:** square.
- **Background:** Paper Light for objects; the section's surface otherwise.
- **Shadow Strategy:** Lift 2 for objects (see Elevation & Depth).
- **Border:** none on objects (the shadow and silhouette carry them); a 3px strong rule on dialog panels.
- **Internal Padding:** 24px (ticket body), 26px (postcard), 12px (print).

### Inputs / Fields
- **Style:** 48px tall, 2px ink edge, square, Paper Light fill, 17px text, 10px × 14px padding. Bold label above, muted hint below.
- **Focus:** a 3px ring 2px outside; date and time fields keep it on focus-within.
- **Hover:** a 1px inset outline thickens the edge with no layout shift.
- **Error / Disabled:** error turns the edge Tiger Deep and adds a 6px bar outside the left edge, plus a message; disabled fades to 45% with a dashed edge; read-only goes transparent with a dotted edge.

### Navigation
- **Style:** numbered like the sections (bold small number before the label). Hover reveals a 2px underline 6px below; the current page keeps the underline in the label colour. Links in copy are Tiger Deep with a 1px underline that thickens to 2px on hover. Standalone actions (Call, Directions) are bold, underlined and full tap height. Phones get the bottom dock with Book.

### Ledger
The signature fact list: a 1.5px ink top rule, then rows divided by hairlines, labels muted and bold, values in tabular figures. Hours, prices, facts and booking summaries all use it.

### Ticket
A boarding pass for a booking or a branch: an Ink band with Paper Light text, a Paper Light body, and a stub below a 2px dashed tear line whose circular notches show the surface beneath. Sits on Lift 2.

### Status Badge
A dot plus words, never colour alone: a solid slate-deep dot for open, a hollow ring for closed, a gold-deep diamond for opening soon.

## Do's and Don'ts

### Do:
- **Do** read colour from the surface's `--fp-*` roles and wrap every section in one `.surface-*` class.
- **Do** keep every corner square (0px) and every control edge 2px ink.
- **Do** lift objects on hard offset shadows (Lift 1–3); give a photo the one blurred shadow only on static layers.
- **Do** set names and titles in tracked typewriter caps (0.1em) and copy at a 32.7em measure.
- **Do** pair every state colour with a shape or word: dashed edge for disabled, left bar for errors, dot shapes for status.
- **Do** keep tap targets at 44px or more and inputs at 16px or more.
- **Do** use at most one object type (ticket, tag, postcard or print) per section.

### Don't:
- **Don't** round corners or use pill shapes, except status dots and ticket notches.
- **Don't** use a brand hue for small text; use its Deep or Bright partner.
- **Don't** add a hue outside Ink, Tiger, Gold, Sand and Slate and their tints.
- **Don't** add a third typeface or set body text in Lora.
- **Don't** blur, filter or animate width or height in scroll scenes; move only transform and opacity.
- **Don't** draw words into artwork; captions and speech stay live text.
- **Don't** rotate, crop or place the logo on busy pictures.
