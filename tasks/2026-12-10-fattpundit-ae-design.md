# fattpundit.ae → Dubai page (short design)

## Why
Hamza (owner) wants fattpundit.ae live: email first (Tasjeel cPanel, not ours), and the domain showing the Dubai page.

## Goal / non-goals
- Goal: `fattpundit.ae` opens the Dubai page (`/dubai/`) with the address bar staying on .ae.
- Non-goal: email (Tasjeel cPanel), a separate Dubai site, SEO split between .ae and .co.uk (site is still noindex pre-launch).
- Anti-goal: breaking any link on the Dubai page (Book, menu, nav).

## Facts found
- Vercel project `fatt-pundit-claude` has only `fatt-pundit-claude.vercel.app`; fattpundit.co.uk is NOT on it (still the old site).
- Whole site is noindex + preview banner until `PUBLIC_LAUNCH=true`.
- fattpundit.ae: registered at Tasjeel, nameservers ns3/ns4.tasjeel.ae, no zone set up yet.

## Approaches
- **A (picked): same project, host-based rewrite.** `/` on fattpundit.ae shows `/dubai/`. Other paths (`/dubai/menu/`, `/book/`, assets) serve as normal, so every link on the page works.
- B: redirect .ae → .co.uk/dubai/. Rejected: address bar leaves .ae, and .co.uk isn't the new site yet.
- C: separate Dubai-only project. Rejected: two codebases to keep in step.

## Design
1. `vercel.json`: add `rewrites: [{ source: "/", has: [{type:"host", value:"fattpundit.ae"}], destination: "/dubai/" }]`.
2. Vercel: add `fattpundit.ae` (production) and `www.fattpundit.ae` (308 redirect → apex) to project `fatt-pundit-claude`.
3. Hand Hamza the two DNS records Vercel shows (A for apex, CNAME for www) to add in Tasjeel Zone Editor. Nameservers stay at Tasjeel so email works.

4. Dubai page belongs to .ae (user decision): canonical, og:url and JSON-LD `url` on `/dubai/` = `https://fattpundit.ae/`. Drop `/dubai/` from the .co.uk sitemap (a sitemap entry that canonicals to another domain is flagged by Search Console).

## Left for later (user decision)
- Other paths on .ae (`/book/`, `/dubai/menu/`, …) serve as normal; no redirects to .co.uk yet.
