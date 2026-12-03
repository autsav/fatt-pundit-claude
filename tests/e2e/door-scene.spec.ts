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
  const { height, content, leaf } = await page.evaluate(() => {
    const s = document.querySelector('[data-doors]')!;
    const art = [...document.querySelectorAll('[data-doors] .art')].find((el) => getComputedStyle(el).display !== 'none')!;
    return { height: s.getBoundingClientRect().height, content: [...s.children].reduce((n, c) => n + c.getBoundingClientRect().height, 0), leaf: getComputedStyle(art.querySelector('[data-leaf]')!).transform };
  });
  expect(Math.abs(height - content)).toBeLessThanOrEqual(1);
  expect(leaf).not.toBe('none');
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

test('motion paused: static open door, no pin, no arrival', async ({ page }) => {
  await page.addInitScript(() => { try { localStorage.setItem('fp-motion', 'paused'); } catch {} });
  await page.goto('/');
  const { height, content, leaf, cls } = await doors(page).evaluate((s) => {
    const art = [...s.querySelectorAll('.art')].find((el) => getComputedStyle(el).display !== 'none')!;
    return { height: s.getBoundingClientRect().height, content: [...s.children].reduce((n, c) => n + c.getBoundingClientRect().height, 0), leaf: getComputedStyle(art.querySelector('[data-leaf]')!).transform, cls: s.className };
  });
  expect(Math.abs(height - content)).toBeLessThanOrEqual(1);
  expect(leaf).not.toBe('none');
  expect(cls).not.toMatch(/will-draw|is-drawing/);
});

const finished = async (page: Page) => {
  await expect(doors(page)).toHaveClass(/is-drawn/, { timeout: 300 });
  await expect(doors(page)).not.toHaveClass(/will-draw|is-drawing/);
  const fill = await page.locator('[data-doors] .art-fill').first().evaluate((el) => { const s = getComputedStyle(el); return { o: s.opacity, tr: s.translate, tf: s.transform }; });
  expect(fill.o).toBe('1');
  expect(['none', '0px']).toContain(fill.tr === 'none' ? 'none' : fill.tr.split(' ')[0]);
  expect(['none', 'matrix(1, 0, 0, 1, 0, 0)']).toContain(fill.tf);
};

const countDrawing = (page: Page) => page.evaluate(() => {
  const w = window as unknown as { __drawing: number };
  w.__drawing = 0;
  const el = document.querySelector('[data-doors]')!;
  let had = false;
  new MutationObserver(() => { const h = el.classList.contains('is-drawing'); if (h && !had) w.__drawing++; had = h; }).observe(el, { attributes: true, attributeFilter: ['class'] });
});
const drawing = (page: Page) => page.evaluate(() => (window as unknown as { __drawing: number }).__drawing);

test('arrival replays each time the doors come back into view', async ({ page }) => {
  await page.goto('/');
  await page.mouse.wheel(0, 100); // Lenis syncs on the first wheel; before it a programmatic jump snaps back to the top
  await countDrawing(page);
  await go(page, 0);
  await expect(doors(page)).toHaveClass(/is-drawing/);
  await expect(doors(page)).toHaveClass(/is-drawn/, { timeout: 4000 });
  expect(await drawing(page)).toBe(1);
  // Past the scene (the map has covered it) and back.
  await page.locator('#tables').scrollIntoViewIfNeeded();
  await expect(doors(page)).toHaveClass(/will-draw/);
  await go(page, 0);
  await expect(doors(page)).toHaveClass(/is-drawing/);
  await expect(doors(page)).toHaveClass(/is-drawn/, { timeout: 4000 });
  expect(await drawing(page)).toBe(2);
  // Up into the hero and back.
  await page.evaluate(() => { const l = (window as unknown as { __lenis?: { scrollTo: (y: number, o: object) => void } }).__lenis; if (l) l.scrollTo(0, { immediate: true, force: true }); else scrollTo({ top: 0, behavior: 'instant' }); });
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  await expect(doors(page)).toHaveClass(/will-draw/);
  await go(page, 0);
  await expect(doors(page)).toHaveClass(/is-drawing/);
  await expect(doors(page)).toHaveClass(/is-drawn/, { timeout: 4000 });
  expect(await drawing(page)).toBe(3);
});

test('no replay while staying in the scene', async ({ page }) => {
  await page.goto('/');
  await page.mouse.wheel(0, 100);
  await countDrawing(page);
  await go(page, 0);
  await expect(doors(page)).toHaveClass(/is-drawn/, { timeout: 4000 });
  await go(page, 0.6);
  await go(page, 0);
  await page.waitForTimeout(300);
  await expect(doors(page)).toHaveClass(/is-drawn/);
  expect(await drawing(page)).toBe(1);
});

test('fast scroll lands on the finished front', async ({ page }) => {
  await page.goto('/');
  await go(page, 0.3);
  await finished(page);
});

test('interrupted arrival ends registered', async ({ page }) => {
  await page.goto('/');
  await go(page, 0);
  await expect(doors(page)).toHaveClass(/is-drawing/);
  await page.waitForTimeout(1000);
  await go(page, 0.12);
  await finished(page);
});

const toggle = (page: Page) => page.locator('[data-motion-toggle]').evaluate((b) => (b as HTMLButtonElement).click());
const pinned = (page: Page) => doors(page).evaluate((s) => Math.abs(s.getBoundingClientRect().height - [...s.children].reduce((n, c) => n + c.getBoundingClientRect().height, 0)) > 1);

test('Pause motion toggles the scene in place, no reload', async ({ page }) => {
  await page.goto('/');
  await page.mouse.wheel(0, 100);
  await page.evaluate(() => { (window as unknown as { __marker: number }).__marker = 1; });
  await go(page, 0.3);
  expect(await pinned(page)).toBe(true);
  await toggle(page);
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => (window as unknown as { __marker?: number }).__marker)).toBe(1);
  expect(await pinned(page)).toBe(false);
  // The doors are still what is in view.
  const inView = await doors(page).evaluate((s) => { const r = s.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; });
  expect(inView).toBe(true);
  await toggle(page);
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => (window as unknown as { __marker?: number }).__marker)).toBe(1);
  expect(await pinned(page)).toBe(true);
  await expect(doors(page)).not.toHaveClass(/will-draw|is-drawing/);
  const inView2 = await doors(page).evaluate((s) => { const r = s.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; });
  expect(inView2).toBe(true);
});

test('Pause motion with the doors above keeps the footer in place', async ({ page, isMobile }) => {
  test.skip(isMobile, 'the story touch gate (smooth-scroll.ts) holds touch scroll in this harness');
  await page.goto('/');
  await page.mouse.wheel(0, 100);
  await page.evaluate(() => { (window as unknown as { __marker: number }).__marker = 1; });
  await page.evaluate(() => {
    const y = document.querySelector('[data-motion-toggle]')!.getBoundingClientRect().top + scrollY - innerHeight / 2;
    const l = (window as unknown as { __lenis?: { scrollTo: (y: number, o: object) => void } }).__lenis;
    if (l) l.scrollTo(y, { immediate: true, force: true }); else scrollTo({ top: y, behavior: 'instant' });
  });
  await page.waitForTimeout(800);
  expect(await page.evaluate(() => scrollY)).toBeGreaterThan(5000);
  const y = () => page.locator('[data-motion-toggle]').evaluate((b) => b.getBoundingClientRect().top);
  const before = await y();
  await toggle(page);
  await page.waitForTimeout(400);
  expect(await page.evaluate(() => (window as unknown as { __marker?: number }).__marker)).toBe(1);
  await expect.poll(async () => Math.abs((await y()) - before), { timeout: 3000 }).toBeLessThanOrEqual(2);
});

test('no flash: hidden state is in place before first paint when not calm', async ({ page }) => {
  await page.addInitScript(() => {
    document.addEventListener('DOMContentLoaded', () => {
      const f = document.querySelector('[data-doors] .art-fill');
      (window as unknown as { __op: string }).__op = f ? getComputedStyle(f).opacity : 'none';
    });
  });
  await page.goto('/');
  expect(await page.evaluate(() => (window as unknown as { __op: string }).__op)).toBe('0');
});

test('scene script never loads: the inline backstop shows the finished front', async ({ page }) => {
  await page.route(/\/_astro\/.*\.js(\?|$)/, (route) => route.abort());
  await page.goto('/', { waitUntil: 'load' });
  const d = page.locator('[data-doors]');
  await expect(d).not.toHaveClass(/will-draw/);
  expect(await d.locator('.art-fill').first().evaluate((el) => getComputedStyle(el).opacity)).toBe('1');
});

// The walk in: boxes of the visible drawing's doorway and leaf, the stage, and the live transforms.
const scene = (page: Page) => page.evaluate(() => {
  const box = (el: Element) => { const r = el.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; };
  const art = [...document.querySelectorAll('[data-doors] .art')].find((el) => getComputedStyle(el).display !== 'none')!;
  const leaf = art.querySelector('[data-leaf]')!, cam = document.querySelector('[data-camera]')!;
  return {
    door: box(art.querySelector('[data-doorway]')!), leaf: box(leaf), stage: box(document.querySelector('[data-doors] .stage')!),
    leafTf: getComputedStyle(leaf).transform, camTf: getComputedStyle(cam).transform,
    flood: Number(getComputedStyle(document.querySelector('[data-doors] .flood')!).opacity),
  };
});
const centred = (s: Awaited<ReturnType<typeof scene>>) => {
  expect(Math.abs((s.door.l + s.door.r) / 2 - (s.stage.l + s.stage.r) / 2)).toBeLessThanOrEqual(0.04 * s.stage.w);
  expect(Math.abs((s.door.t + s.door.b) / 2 - (s.stage.t + s.stage.b) / 2)).toBeLessThanOrEqual(0.04 * s.stage.h);
};

test('door opens by 0.7', async ({ page }) => {
  await page.goto('/');
  await page.mouse.wheel(0, 100);
  await go(page, 0.2);
  expect(['none', 'matrix(1, 0, 0, 1, 0, 0)']).toContain((await scene(page)).leafTf);
  await go(page, 0.7);
  const s = await scene(page);
  expect(s.leaf.w).toBeLessThanOrEqual(0.2 * s.door.w);
});

test('camera arrives at the door', async ({ page }) => {
  await page.goto('/');
  await page.mouse.wheel(0, 100);
  await go(page, 0.55);
  const s = await scene(page);
  centred(s);
  expect(s.door.h / s.stage.h).toBeGreaterThanOrEqual(0.55);
  expect(s.door.h / s.stage.h).toBeLessThanOrEqual(0.65);
});

test('through the door', async ({ page }) => {
  await page.goto('/');
  await page.mouse.wheel(0, 100);
  await go(page, 0.85);
  const s = await scene(page);
  expect(s.door.l).toBeLessThanOrEqual(s.stage.l);
  expect(s.door.t).toBeLessThanOrEqual(s.stage.t);
  expect(s.door.r).toBeGreaterThanOrEqual(s.stage.r);
  expect(s.door.b).toBeGreaterThanOrEqual(s.stage.b);
  expect(s.flood).toBeGreaterThanOrEqual(0.99);
});

test('reverses exactly', async ({ page }) => {
  await page.goto('/');
  await page.mouse.wheel(0, 100);
  await go(page, 0.6);
  const down = await scene(page);
  expect(down.camTf).not.toBe('none');
  await go(page, 1);
  await go(page, 0.6);
  const up = await scene(page);
  expect(up.leafTf).toBe(down.leafTf);
  expect(up.camTf).toBe(down.camTf);
});

test('rotation keeps the door centred', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await page.mouse.wheel(0, 100);
  await go(page, 0.55);
  centred(await scene(page));
  await page.setViewportSize({ width: 800, height: 1280 });
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  await go(page, 0.55);
  centred(await scene(page));
});
