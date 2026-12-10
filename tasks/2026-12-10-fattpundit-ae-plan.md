# fattpundit.ae → Dubai page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** fattpundit.ae shows the Dubai page, and the Dubai page names fattpundit.ae as its home.

**Architecture:** One host-based rewrite in `vercel.json`; an optional `canonical` prop on `Base.astro` that the Dubai branch page sets; `/dubai/` dropped from the .co.uk sitemap. Domain added to Vercel project `fatt-pundit-claude`.

**Tech Stack:** Astro (static), Vercel, vitest.

**Spec:** `tasks/2026-12-10-fattpundit-ae-design.md`

## Global Constraints
- Dubai URL on .ae: `https://fattpundit.ae/` (apex, trailing slash).
- Other .ae paths serve as normal — no redirects.
- `trailingSlash: true` stays.

## Review Focus
- `www.fattpundit.ae` must land on the apex, not 404 → Vercel domain redirect (Task 2).
- Dubai page links (`/dubai/menu/`, `/book/`, `/_astro/*` assets) on .ae host must still load → only `/` is rewritten (Task 1).
- Soho / Covent Garden canonicals must not change → checked in Task 1 Step 4.

---

### Task 1: Rewrite + canonical + sitemap

**Files:**
- Modify: `vercel.json` (add top-level `rewrites`)
- Modify: `src/layouts/Base.astro` (Props + canonical line)
- Modify: `src/pages/[branch]/index.astro` (pass canonical for dubai; JSON-LD `url`)
- Modify: `src/lib/pages.ts` (`publicPaths` skips branches with an off-site home)
- Modify: `src/data/branches.json` (dubai: `"homeUrl": "https://fattpundit.ae/"`)
- Test: `tests/unit/sitemap-paths.test.ts`

**Interfaces:**
- Produces: branch field `homeUrl?: string`; `Base` prop `canonical?: string` (absolute URL, overrides the computed one for `<link rel=canonical>` and `og:url`).

- [ ] **Step 1: Failing test** — `publicPaths()` does not contain `/dubai/`, still contains `/soho/` and `/covent-garden/`.
- [ ] **Step 2:** `npx vitest run tests/unit/sitemap-paths.test.ts` → FAIL.
- [ ] **Step 3: Implement** — `homeUrl` in branches.json (+ type if site-data types it); `publicPaths` filters `!b.homeUrl`; Base `canonical` prop; `[branch]/index.astro` passes `canonical={b.homeUrl}` and sets JSON-LD `url: b.homeUrl ?? …`; vercel.json:
  `"rewrites": [{ "source": "/", "has": [{ "type": "host", "value": "fattpundit.ae" }], "destination": "/dubai/" }]`
- [ ] **Step 4:** test PASS; `npm run verify` PASS; built `dist/dubai/index.html` contains `rel="canonical" href="https://fattpundit.ae/"`, `dist/soho/index.html` canonical unchanged.
- [ ] **Step 5: Commit** on branch `feat/fattpundit-ae`.

### Task 2: Deploy + Vercel domains

- [ ] Push branch, open PR, merge when CI green (user OK).
- [ ] Add `fattpundit.ae` (production) and `www.fattpundit.ae` (308 → apex) to project `fatt-pundit-claude`.
- [ ] Read the DNS records Vercel asks for; hand them to the user for Hamza (Tasjeel Zone Editor, nameservers unchanged).
- [ ] After DNS: `curl -sI https://fattpundit.ae/` → 200, page title contains "Dubai".
