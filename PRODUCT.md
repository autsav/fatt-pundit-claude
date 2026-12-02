# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Two jobs, given equal weight:

- **Bookers.** A diner choosing a Fatt Pundit room in London (Soho or Covent Garden) for tonight or this week. They check the menu, prices, diet tags, hours and location, then book. Secondary bookers: theatregoers wanting a pre-theatre table at Covent Garden, organisers of groups of 8+ (set menu, deposit), and people joining the Dubai waiting list.
- **Discoverers.** People who don't yet know Fatt Pundit or Indo-Chinese food. The story of Fatt and Pundit draws them in; the food and the rooms make them want to visit.

## Product Purpose

One website for Fatt Pundit Soho, Covent Garden and Dubai (Dubai not yet open). It tells the brand's story, shows each room and its menus, and hands the guest to the right booking system with party, date and time filled in. Success: guests understand what Fatt Pundit is, find what they need for their visit, and book without friction.

## Positioning

Story-led. The tale of Fatt and Pundit is the differentiator: a Hakka cook from Guangdong and a Calcutta scholar who lives to eat. Together they turn Chinese technique and Indian spice into a new cuisine, which later travels to London and Dubai. The characters come from the restaurant's name ("Fatt", a Chinese surname; "Pundit", the Indian word for a scholar) and are an allegory of how Indo-Chinese food began in Tangra, Calcutta. They are not portraits of the founders. The cuisine lives inside that story.

## Operating Context

- Each room has its own booking system: OpenTable (Soho) and SevenRooms or ResDiary (Covent Garden, still to be confirmed). The site deep-links to them and runs no bookings itself.
- Restaurant staff change tonight's specials in a Google Sheet; developers change everything else in `src/data/*.json` (see `docs/HANDOVER.md`).
- Guests mostly visit on phones, often on the way or on the night.
- Static site on Vercel, no server or database. Forms post to third-party services set by environment variables.

## Capabilities and Constraints

- Branch pages (`/soho/`, `/covent-garden/`, `/dubai/`) and per-branch menus, all built from `src/data/` with Zod schemas and cross-file validation. Bad data fails the build.
- Book drawer and booking desk (`/book/`), groups page, pre-theatre times, Tonight's specials board, `/our-story/` scroll comic, and info pages (allergens, privacy, booking terms, accessibility).
- Performance budgets are build gates (`npm run perf:budget`): Lighthouse mobile ≥ 85, LCP ≤ 1.5 s, CLS ≤ 0.05, page weight ≤ 1.1 MB. Scroll scenes animate only `transform` and `opacity`.
- Pre-launch: `PUBLIC_LAUNCH` keeps the preview banner and `noindex` on until launch day.
- Undecided: the house term ("Chinese-Indian" or "Indo-Chinese"), the "chilli"/"chilly" spelling, Covent Garden's booking system, set-menu price, and Dubai's opening date, menu and address. All are tracked in `docs/CLIENT-INPUTS.md`, which stays the one list of client questions.

## Brand Commitments

- The B3 brand guidelines are binding; `src/styles/global.css` carries their tokens. The logo is never rotated, cropped or placed on busy pictures.
- The ITC American Typewriter web licence is still pending. `FONT_BACKUP=1` switches the whole site to Kameron.
- Fatt and Pundit are drawn as real, likeable people: no caricature or ethnic stereotyping (`docs/STORY-BRIEF.md`).
- Words are live text, never drawn into the artwork, so they stay readable, translatable and searchable.
- Copy states only facts with a source. Unsourced claims are removed or held for the client (e.g. the founder line, walk-in tables).

## Evidence on Hand

- Real menus, dishes, prices and diet tags: `src/data/dishes.json`, `src/data/menus.json`. The printed menu reference is in `docs/reference/menu-2026-11`.
- Branch facts: `src/data/branches.json`.
- Story script and illustration brief: `docs/STORY-BRIEF.md`, `docs/ILLUSTRATOR-BRIEF.md`.
- Missing, and never to be faked: Soho photos, professional dish photos, logo SVGs, named press quotes or awards, a confirmed Google review count, testimonials, and the allergen matrix per dish.

## Product Principles

1. The story earns attention; booking never waits behind it. The path to book is always one tap away.
2. Truth over flourish: every fact, claim and dish detail has a source, or it waits for the client.
3. One source of data: prices, hours and menus are written once and read everywhere.
4. Fast on a real phone: the first screen paints finished, and motion never costs smoothness.
5. Each room feels like its own place, inside one brand.

## Accessibility & Inclusion

WCAG 2.2 AA is required, including reduced-motion support for the scroll story and its scenes. Every token pair's contrast is checked at build (`scripts/check-contrast.ts`).
