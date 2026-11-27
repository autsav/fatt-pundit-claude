import { test, expect } from '@playwright/test';

// AUDIT B-05: with JavaScript off the story reads as the static comic; no heading or paragraph is left invisible.
test('our story without JavaScript: every heading and paragraph visible at load', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 375, height: 812 } });
  const page = await ctx.newPage();
  await page.goto('/our-story/');
  const hidden = await page.evaluate(() => [...document.querySelectorAll('main h2, main p')]
    .filter((e) => e.getClientRects().length > 0 && getComputedStyle(e).opacity === '0')
    .map((e) => e.textContent!.trim().slice(0, 40)));
  expect(hidden).toEqual([]);
  expect(await page.locator('main h2:visible, main p:visible').count()).toBeGreaterThan(20);
  await ctx.close();
});

test('our story with JavaScript and motion: the scroll scenes still play', async ({ page }) => {
  await page.goto('/our-story/');
  await expect(page.locator('.story-scenes').first()).toBeVisible();
});

// Sourced "What really happened" notes.
const NOTES = 5;
const ORIGIN = process.env.BASE ?? 'http://localhost:4321';
test('five truth notes visible in scenes mode', async ({ page }) => {
  await page.goto('/our-story/');
  const notes = page.locator('.truth-note');
  await expect(notes).toHaveCount(NOTES);
  for (let i = 0; i < NOTES; i++) {
    await notes.nth(i).scrollIntoViewIfNeeded();
    await expect(notes.nth(i)).toBeVisible();
    await expect(notes.nth(i)).toHaveCSS('opacity', '1'); // the reveal has run (toBeVisible ignores opacity)
  }
});

test('notes and sources in comic mode, reduced motion and JS off', async ({ browser }) => {
  const { allSources } = await import('../../src/data/story');
  const opts = [
    { storageState: { cookies: [], origins: [{ origin: new URL(ORIGIN).origin, localStorage: [{ name: 'fp-story', value: 'comic' }] }] } },
    { reducedMotion: 'reduce' as const },
    { javaScriptEnabled: false },
  ];
  for (const o of opts) {
    const ctx = await browser.newContext({ baseURL: ORIGIN, viewport: { width: 1280, height: 800 }, ...o });
    const page = await ctx.newPage();
    await page.goto('/our-story/');
    const notes = page.locator('.truth-note');
    await expect(notes).toHaveCount(NOTES);
    for (let i = 0; i < NOTES; i++) {
      await notes.nth(i).scrollIntoViewIfNeeded();
      await expect(notes.nth(i)).toBeVisible();
    }
    await expect(page.locator('details.story-sources a')).toHaveCount(allSources().length);
    await ctx.close();
  }
});

test('each note is read once', async ({ page }) => {
  await page.goto('/our-story/');
  const notes = await page.locator('.truth-note .truth-text').allTextContents();
  const transcript = (await page.locator('.story-transcript li').allTextContents()).join('\n');
  for (const n of notes) expect(transcript).not.toContain(n.slice(0, 30));
});

test('founder line not on the page', async ({ page }) => {
  await page.goto('/our-story/');
  expect(await page.locator('main').textContent()).not.toMatch(/Sajawal/);
});

// Idle sway: characters rock on their own clock (document timeline), pause with data-motion, and not under reduced motion.
const swayAnims = (page: import('@playwright/test').Page) => page.evaluate(() => {
  const el = document.querySelector('.tg-pundit .cast-art')!;
  return el.getAnimations().filter((a) => (a as CSSAnimation).animationName === 'fx-sway')
    .map((a) => ({ onDoc: a.timeline === document.timeline, state: a.playState }));
});
test('idle sway runs on time and pauses', async ({ browser }) => {
  const ctx = await browser.newContext({ baseURL: ORIGIN, viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  await page.goto('/our-story/');
  await page.locator('.tg-pundit').scrollIntoViewIfNeeded();
  expect(await swayAnims(page)).toEqual([{ onDoc: true, state: 'running' }]);
  await page.evaluate(() => { document.documentElement.dataset.motion = 'paused'; });
  expect(await swayAnims(page)).toEqual([{ onDoc: true, state: 'paused' }]);
  await ctx.close();
  const rctx = await browser.newContext({ baseURL: ORIGIN, viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
  const rpage = await rctx.newPage();
  await rpage.goto('/our-story/');
  expect(await swayAnims(rpage)).toEqual([]);
  await rctx.close();
});
