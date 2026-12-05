# Fatt Pundit website — handover

A static site (Astro). No server, no database: every page is built ahead of time and served from a CDN. Content lives in three JSON files; a few things switch on with settings in the host.

## Day-to-day changes

| I want to… | Where | Who |
| --- | --- | --- |
| Change tonight's specials | The Google Sheet (columns `branch`, `line`, `from`, `to`). `branch` = `soho`, `covent-garden` or `all`; `line` up to 24 characters; dates optional (YYYY-MM-DD). | Restaurant staff |
| Change opening hours, phone, address, booking link | `src/data/branches.json` | Developer |
| Change dishes, descriptions, prices, diet tags | `src/data/dishes.json` | Developer |
| Change which dishes are on which menu | `src/data/menus.json` | Developer |
| Gift vouchers link | `vouchersUrl` in `src/data/branches.json` | Developer |

After a JSON change: `npm run build`. `scripts/validate-data.mjs` runs first and stops the build if data is broken (missing dish, bad hours).

## Host settings (environment variables)

| Setting | What it does |
| --- | --- |
| `PUBLIC_LAUNCH=true` | **Launch day.** Removes the preview banner, lets search engines in (robots.txt, no `noindex`), and drops the sample lines on Tonight's board (the board hides until `SPECIALS_CSV_URL` is set; the build log warns). |
| `SPECIALS_CSV_URL` / `PUBLIC_SPECIALS_CSV_URL` | The Sheet's "Publish to web → CSV" link. Build reads the first; the page re-reads the second so changes show without a rebuild. |
| `PUBLIC_PLAUSIBLE_DOMAIN` | Turns on cookie-free analytics (visits, Book clicks, passport stamps, real-phone speed). |
| `PUBLIC_NEWSLETTER_ACTION` | The email tool's form address (Mailchimp, Klaviyo…). Shows the footer sign-up. |
| `PUBLIC_FORM_ENDPOINT` | A form-to-email service address (Formspree, Web3Forms…) for **group enquiries**. The form POSTs to it and shows "Enquiry sent" or keeps everything on failure. Unset: the form opens the guest's email app instead. |
| `PUBLIC_DUBAI_LIST_ENDPOINT` | The same kind of address for the **Dubai list** (sends to the verified Dubai email). Unset: no form, the page says the list opens soon. |

When either form address is set, add its domain to `connect-src` in the Content-Security-Policy (`vercel.json` and `public/_headers`), or the browser will block the send once the policy is enforced.

Group and deposit rules (online limit, set menu from, deposit, refund hours) and pre-theatre seating times live in `src/data/branches.json` under `groups` and `preTheatre`. Every page, the Book drawer and the booking terms print them from there.

## Launch checklist

- [ ] Licensed American Typewriter web fonts in `src/assets/fonts/american-typewriter/` (same file names)
  - Buy: ITC American Typewriter web licence (Regular + Bold) from Monotype / MyFonts, convert to woff2 with the same file names. Semi Bold (guidelines p.20) if the client wants subtitles exactly to spec.
  - Not bought by launch day? Build with `FONT_BACKUP=1` (set it in the host's build settings). The whole site switches to Kameron (SIL Open Font Licence, free for web) in one go; layout checked at 360–1440 px with no overflow. Remove the variable once the licensed files are in.
- [ ] Client confirms the draft wording marked in italics on Allergens, Privacy, Booking terms, Accessibility
- [ ] Test one real booking hand-off each: OpenTable Soho (rid 171789) and Covent Garden (rid 258864) open with party, date and time filled in. On 26 Nov 2026 the Covent Garden OpenTable page said "Not available on OpenTable": the client must switch online booking on before launch
- [ ] Real photos replace upscaled ones; Soho photos added
- [ ] `node scripts/make-og.mjs` after any name or address change (share cards in `public/og/`)
- [ ] Set `PUBLIC_LAUNCH=true`, deploy, submit `/sitemap.xml` in Google Search Console
- [ ] Phone check on one iPhone and one mid-range Android
- [ ] Node is pinned (`.nvmrc`, `package.json` engines `>=22.23.4`) and GitHub CI runs `npm run verify` on every PR. Keep `FONT_BACKUP=1` set in the host until the licensed font files are in.

## Cutover day

Pick a Tuesday or Wednesday morning. Never before weekend service.

- [ ] Two days before: lower the DNS TTL to 300 seconds.
- [ ] Change only the website records (apex and `www`) to Vercel. Do not move nameservers or touch MX/SPF/DKIM records, or the restaurant's email can stop.
- [ ] Set `PUBLIC_LAUNCH=true` and `PUBLIC_PLAUSIBLE_DOMAIN` in the host, then deploy.
- [ ] Check `https://fattpundit.co.uk` and `https://www.fattpundit.co.uk` both load the new site. Spot-check 10 old URLs from `docs/redirects.csv`: each should return 301 to a live page.
- [ ] Submit `/sitemap.xml` in Google Search Console. Update the Google Business Profile Reserve and Menu links and the Instagram bio to `/book/?branch=...`.
- [ ] Keep the old host running for 2 weeks. Roll back (point DNS back) if a booking link fails or 404s spike.
- [ ] For 2 weeks, read the Vercel 404 logs daily. Add a redirect for each real old URL.

## If a booking link breaks

1. Remove the room's `booking.widgetId` in `src/data/branches.json`.
2. Run `npm run build`.

The Book buttons then open the plain booking page (`booking.url`) and the phone number shows as before.

## Keeping it fast

`npm run perf:budget` (with `npx astro preview` running) checks every page against the budgets and fails if one slips: Lighthouse mobile ≥ 85, observed LCP ≤ 1.5 s, TBT ≤ 200 ms, CLS ≤ 0.05, page weight ≤ 1.1 MB, dropped scroll frames ≤ 2 %. These are lab numbers (simulated slow 4G, 4× slower CPU); the real-user figures come from the "Vitals" events once `PUBLIC_PLAUSIBLE_DOMAIN` is set, and those are the ones to judge the Core Web Vitals targets (LCP 2.5 s, INP 200 ms, CLS 0.1 at the 75th percentile) against. `docs/qa/phase9-optimisation/REPORT.md` has the last measurements. `npm run perf:taps` (same preview) is the lab stand-in for INP: the five taps that matter (Book from the dock, a plate, pausing the home video, a menu chip, a passport stamp) must paint within 200 ms at 4× CPU, median of three.

Rules that keep scrolling smooth (details in `tasks/lessons.md`):
- Scroll scenes only move `transform` and `opacity`. No `filter`, big blurred shadows, width or height.
- First screen paints finished; intros play over it.
- Detailed vector art that zooms is shipped as a picture.
- Rain and steam start after the page is idle and halve their frame rate on slow phones.

## Homepage

Six full-screen scroll scenes in `src/components/home3d/scenes/`: Hero (video), Cuisine, Rooms, Route, Stamps, Book. Copy and ids live in `src/lib/home3d/beats.ts`; each scene sits in `ParallaxScene.astro`; page is `src/pages/index.astro`.

- **Hero video:** `npm run video:hero` re-cuts and encodes `public/video/` from the raw clips in `assets/hero-clips/`. That folder is NOT in git: keep a backup. `src/data/hero-video.json` lists the clips in order, each with a `dishId` (the video label comes from it); `npm run validate:data` checks it.
- **Add a parallax layer:** give any element in a scene `data-depth` (0 still, 1 full travel), `data-travel` (px; `data-travel-sm` on phones) and optionally `data-fade="in,out"` (scroll progress 0..1). Maths in `src/lib/home3d/parallax.ts`, runtime in `src/components/home3d/parallax-runtime.ts`. Reduced motion shows the static layout.
- **Budget:** the home page has its own, looser budget (video and parallax) in `scripts/perf-budget.mjs` (`BUDGETS['/']`).

## Hosting

The site is hosted on **Vercel**, deploying from `main`. `vercel.json` sets a one-year cache on built files, basic security headers and a report-only Content-Security-Policy. `public/_headers` holds the same rules for Cloudflare Pages or Netlify; Vercel ignores it, so change both together. Build command `npm run build`, output folder `dist`.
