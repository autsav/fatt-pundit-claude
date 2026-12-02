import { test, expect, type Page } from '@playwright/test';

// The doors scene, drawn: the whole front is always in view, nothing is fetched for it, the page chrome
// steps back while it is pinned, the story opening shows, and the calm / no-script versions are static.

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => { try { localStorage.setItem('fp-arrived', '1'); } catch {} });
});

/** Scroll to pinned progress t, as the scene reads it; waits for the scene's rAF to paint. */
async function go(page: Page, t: number) {
  await page.evaluate((t) => {
    const s = document.querySelector<HTMLElement>('[data-doors]')!;
    const stage = s.querySelector<HTMLElement>('.stage')!;
    const bar = parseFloat(getComputedStyle(s).getPropertyValue('--bar')) || 72;
    const y = s.getBoundingClientRect().top + scrollY - bar + t * (s.offsetHeight - stage.offsetHeight);
    const l = (window as unknown as { __lenis?: { scrollTo: (y: number, o: object) => void } }).__lenis;
    if (l) l.scrollTo(y, { immediate: true, force: true });
    else scrollTo({ top: y, behavior: 'instant' });
  }, t);
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
}

const doors = (page: Page) => page.locator('[data-doors]');
const camera = (page: Page) => page.locator('[data-camera]');

test('page chrome steps back while the scene is pinned', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await page.mouse.wheel(0, 100);
  await go(page, 0.5);
  const rail = page.locator('nav.rail');
  await expect(rail).toHaveClass(/is-on/);
  await expect(rail).toHaveClass(/is-quiet/);
  // The rail's own opacity transition settles on the quiet value.
  await expect.poll(() => rail.evaluate((el) => Number(getComputedStyle(el).opacity))).toBeCloseTo(0.35, 2);
});

test('the story opening shows', async ({ page }) => {
  await page.goto('/');
  await page.mouse.wheel(0, 100);
  await go(page, 0.92);
  await expect(page.locator('.flood')).not.toHaveCSS('display', 'none');
  await expect.poll(() => page.locator('.opening').evaluate((el) => Number(getComputedStyle(el).opacity))).toBeGreaterThanOrEqual(0.99);
});

for (const [w, h] of [[1440, 900], [1280, 800], [2560, 1080], [375, 812]]) {
  test(`whole front visible at ${w}×${h}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await page.goto('/');
    await go(page, 0);
    await expect(camera(page)).toBeVisible();
    const { front, stage } = await page.evaluate(() => {
      const box = (el: Element) => { const r = el.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; };
      const art = [...document.querySelectorAll('[data-doors] .art')].find((el) => getComputedStyle(el).display !== 'none')!;
      return { front: box(art.querySelector('[data-front]')!), stage: box(document.querySelector('[data-doors] .stage')!) };
    });
    expect(front.l).toBeGreaterThanOrEqual(stage.l - 1);
    expect(front.t).toBeGreaterThanOrEqual(stage.t - 1);
    expect(front.r).toBeLessThanOrEqual(stage.r + 1);
    expect(front.b).toBeLessThanOrEqual(stage.b + 1);
  });
}

test('no clip frames are requested', async ({ page }) => {
  const urls: string[] = [];
  page.on('request', (r) => { if (r.url().includes('/doors/')) urls.push(r.url()); });
  await page.goto('/');
  await page.mouse.wheel(0, 100);
  for (const t of [0, 0.5, 1]) await go(page, t);
  await page.waitForTimeout(500);
  expect(urls).toEqual([]);
});

test('no-JS: finished front with lines visible', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto('/');
  const { lines, fills } = await page.evaluate(() => ({
    lines: [...document.querySelectorAll('[data-doors] .art-line > *')].map((el) => {
      const s = getComputedStyle(el);
      return s.strokeDasharray === 'none' || parseFloat(s.strokeDashoffset) === 0;
    }),
    fills: [...document.querySelectorAll('[data-doors] .art-fill')].map((el) => getComputedStyle(el).opacity),
  }));
  expect(lines.length).toBeGreaterThan(0);
  expect(lines.every(Boolean)).toBe(true);
  expect(fills.length).toBeGreaterThan(0);
  expect(fills.every((o) => o === '1')).toBe(true);
  await ctx.close();
});

test('calm: static open door, no pin', async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: 'reduce' });
  await ctx.addInitScript(() => { try { localStorage.setItem('fp-arrived', '1'); } catch {} });
  const page = await ctx.newPage();
  await page.goto('/');
  const { height, content } = await doors(page).evaluate((s) => ({
    height: s.getBoundingClientRect().height,
    content: [...s.children].reduce((n, c) => n + c.getBoundingClientRect().height, 0),
  }));
  expect(Math.abs(height - content)).toBeLessThanOrEqual(1);
  const leaf = await page.evaluate(() => {
    const art = [...document.querySelectorAll('[data-doors] .art')].find((el) => getComputedStyle(el).display !== 'none')!;
    return getComputedStyle(art.querySelector('[data-leaf]')!).transform;
  });
  expect(leaf).not.toBe('none');
  await ctx.close();
});
