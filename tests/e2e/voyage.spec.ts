import { test, expect, type Page } from '@playwright/test';

// The home voyage: a canvas globe turning under the scroll, postcards per stop, a ticket strip that jumps,
// drag to spin, no drawing off screen, and still frames (no canvas, no pin) for calm visitors.

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => { try { localStorage.setItem('fp-arrived', '1'); } catch {} });
});

const canvas = (page: Page) => page.locator('#story canvas');
const card = (page: Page) => page.locator('#story .voyage-card.is-on');
const frame = (page: Page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));

/** Scroll (instant, Lenis or not) until the page stays at y; returns when it held over two frames. */
async function aim(page: Page, sel: string, p: number) {
  await expect.poll(() => page.evaluate(async ([sel, p]) => {
    const s = document.querySelector<HTMLElement>(sel as string)!;
    let top = 0;
    for (let e: HTMLElement | null = s; e; e = e.offsetParent as HTMLElement | null) top += e.offsetTop;
    const y = top + (p as number) * Math.max(0, s.offsetHeight - innerHeight);
    const l = (window as unknown as { __lenis?: { scrollTo: (y: number, o: object) => void } }).__lenis;
    if (l) l.scrollTo(y, { immediate: true, force: true });
    else scrollTo({ top: y, behavior: 'instant' });
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    return Math.abs(scrollY - y) < 2;
  }, [sel, p] as const)).toBe(true);
}

/** Scroll the pinned voyage to progress p (as Voyage measures it), once the globe is drawing. */
async function goStory(page: Page, p: number) {
  await page.mouse.wheel(0, 100);
  await aim(page, '#story', p);
  await expect(canvas(page)).toHaveAttribute('data-frames', /\d+/);
  await aim(page, '#story', p); // re-aim: hydration and fonts may have moved things
  await frame(page);
}

test('globe paints and each stop shows its postcard', async ({ page }) => {
  await page.goto('/');
  for (const [p, name] of [[0.12, 'Guangdong'], [0.34, 'Calcutta'], [0.62, 'London'], [0.84, 'Dubai']] as const) {
    await goStory(page, p);
    await expect(card(page)).toHaveCount(1);
    await expect(card(page)).toContainText(name);
    const px = await canvas(page).evaluate((c: HTMLCanvasElement) => [...c.getContext('2d')!.getImageData(c.width >> 1, c.height >> 1, 1, 1).data]);
    const sky = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--color-ink-deep').trim());
    expect(`#${px.slice(0, 3).map((v) => v.toString(16).padStart(2, '0')).join('')}`, `${name}: centre pixel is not the sky`).not.toBe(sky.toLowerCase());
    // The port sits on land (and wears its marker): its pixel must not be the sea.
    const port = (await page.locator('#story .voyage-journey').getAttribute('data-port'))?.split(' ').map(Number);
    expect(port?.length, `${name}: the page exposes the port position`).toBe(2);
    const sea = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--color-slate-deep').trim());
    const pp = await canvas(page).evaluate((c: HTMLCanvasElement, [x, y]) => { const k = c.width / c.clientWidth; return [...c.getContext('2d')!.getImageData(Math.round(x * k), Math.round(y * k), 1, 1).data]; }, port as number[]);
    expect(`#${pp.slice(0, 3).map((v) => v.toString(16).padStart(2, '0')).join('')}`, `${name}: port pixel is not the sea`).not.toBe(sea.toLowerCase());
  }
});

test('a living world: layers per device and beat', async ({ page }) => {
  await page.goto('/');
  await goStory(page, 0.34); // Calcutta hold (stars only where the sky shows round the globe)
  await expect(canvas(page)).toHaveAttribute('data-layers', /^(stars )?clouds lanes night lights landmark/);
  await goStory(page, 0.48); // sailing to London: the whole globe in a sky of stars
  await expect(canvas(page)).toHaveAttribute('data-layers', /stars.*lanes night/);
  await expect(canvas(page)).toHaveAttribute('data-layers', /^(?!.*landmark)/);
});

test('low-end devices skip clouds and lights', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'hardwareConcurrency', { get: () => 4 }));
  await page.goto('/');
  await goStory(page, 0.34);
  await expect(canvas(page)).toHaveAttribute('data-layers', /^(stars )?lanes night landmark/);
  const layers = await canvas(page).getAttribute('data-layers');
  expect(layers).not.toMatch(/clouds|lights/);
});

test('ticket jumps land on the stop', async ({ page }) => {
  await page.goto('/');
  await goStory(page, 0.12);
  await page.getByRole('button', { name: 'Jump to London' }).click();
  await expect(card(page)).toContainText('London', { timeout: 8000 });
});

test('drag spins and eases back', async ({ page }) => {
  await page.goto('/');
  await goStory(page, 0.34);
  const box = (await canvas(page).boundingBox())!;
  const x = box.x + box.width / 2;
  const y = box.y + box.height * 0.3;
  const before = await page.evaluate(() => scrollY);
  await page.mouse.move(x - 100, y);
  await page.mouse.down();
  await page.mouse.move(x + 100, y, { steps: 10 });
  await expect(canvas(page)).not.toHaveAttribute('data-spin', '0');
  await page.mouse.up();
  await expect(canvas(page)).toHaveAttribute('data-spin', '0', { timeout: 2000 });
  expect(await page.evaluate(() => scrollY)).toBe(before);
});

test('rotation keeps the stop', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await goStory(page, 0.62);
  await expect(card(page)).toContainText('London');
  await page.setViewportSize({ width: 800, height: 1280 });
  await frame(page);
  await expect(card(page)).toContainText('London');
  await expect.poll(() => canvas(page).evaluate((c: HTMLCanvasElement) => {
    const r = c.getBoundingClientRect();
    const d = Math.min(2, devicePixelRatio || 1);
    return Math.abs(c.width - Math.round(r.width * d)) <= 1 && Math.abs(c.height - Math.round(r.height * d)) <= 1 && r.height > 1000;
  })).toBe(true);
});

test('off-screen stops drawing', async ({ page }) => {
  await page.goto('/');
  await goStory(page, 0.34);
  await aim(page, '#tables', 0);
  await page.waitForTimeout(300);
  const a = await canvas(page).getAttribute('data-frames');
  await page.waitForTimeout(1000);
  expect(await canvas(page).getAttribute('data-frames')).toBe(a);
});

test('calm: stills, no canvas, no pin', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.locator('#story').scrollIntoViewIfNeeded();
  await expect(page.locator('#story img[src*="/globe/still-"]')).toHaveCount(4);
  await expect(canvas(page)).toHaveCount(0);
  const { h, content } = await page.evaluate(() => {
    const s = document.getElementById('story')!;
    return { h: s.offsetHeight, content: [...s.children].reduce((n, c) => n + (c as HTMLElement).offsetHeight, 0) };
  });
  expect(Math.abs(h - content)).toBeLessThan(120); // padding and margins only: no tall pinned track
});

test('live mode never fetches stills', async ({ page }) => {
  const stills: string[] = [];
  page.on('request', (r) => { if (r.url().includes('/globe/still-')) stills.push(r.url()); });
  await page.goto('/');
  for (const p of [0, 0.25, 0.5, 0.75, 1]) await goStory(page, p);
  expect(stills).toEqual([]);
});

for (const mode of ['reduced motion', 'paused'] as const) {
  test(`calm (${mode}) never fetches globe data`, async ({ page }) => {
    if (mode === 'paused') await page.addInitScript(() => { try { localStorage.setItem('fp-motion', 'paused'); } catch {} });
    else await page.emulateMedia({ reducedMotion: 'reduce' });
    const land: string[] = [];
    page.on('request', (r) => { if (r.url().includes('/globe/land-')) land.push(r.url()); });
    await page.goto('/');
    for (const p of [0, 0.5, 1]) await aim(page, '#story', p);
    await expect(page.locator('#story img[src*="/globe/still-"]')).toHaveCount(4);
    await page.waitForTimeout(500);
    expect(land).toEqual([]);
  });
}

test.describe('phone 375×812', () => {
  test.use({ viewport: { width: 375, height: 812 } });
  test('URL bar resize does not move the page', async ({ page }) => {
    await page.goto('/');
    await goStory(page, 0.3);
    const before = await page.evaluate(() => scrollY);
    await page.setViewportSize({ width: 375, height: 740 });
    await page.waitForTimeout(800);
    expect(await page.evaluate(() => scrollY)).toBe(before);
  });
});

// The cook's journey (Task 4): year, bundle, scene circle, dish card and boarding badge over the globe.
const ov = (page: Page) => page.locator('#story .voyage-journey');
const bundle = (page: Page) => ov(page).getByRole('list', { name: "In the cook's bundle" }).locator('li');
const year = (page: Page) => ov(page).locator('.voyage-year');
const sceneNow = (page: Page) => ov(page).locator('.voyage-scene img.is-now');
const dishCard = (page: Page) => ov(page).locator('.voyage-dish');

test('years and items follow the journey', async ({ page }) => {
  await page.goto('/');
  await goStory(page, 0.12);
  await expect(year(page)).toHaveText('Setting sail');
  await expect(bundle(page)).toHaveText(['wok', 'cleaver', "grandmother's recipes"]);
  await goStory(page, 0.4);
  await expect(year(page)).toHaveText('Early 1900s');
  await expect(bundle(page)).toHaveCount(7);
  await expect(sceneNow(page)).toHaveAttribute('src', /the-wok/);
});

test('London serves Kolkata chilly chicken', async ({ page }) => {
  await page.goto('/');
  await goStory(page, 0.62);
  await expect(dishCard(page)).toContainText('Kolkata chilly chicken');
  const book = dishCard(page).getByRole('link', { name: 'Book a table' });
  await expect(book).toHaveAttribute('href', '/book/');
  await book.focus();
  await expect(book).toBeFocused();
});

test('scrolling back un-gathers', async ({ page }) => {
  await page.goto('/');
  await goStory(page, 0.62);
  await expect(dishCard(page)).toHaveCount(1);
  await goStory(page, 0.12);
  await expect(bundle(page)).toHaveCount(3);
  await expect(dishCard(page)).toHaveCount(0);
});

test('Dubai boarding, outro your table', async ({ page }) => {
  await page.goto('/');
  await goStory(page, 0.84);
  await expect(ov(page).getByText('Boarding soon')).toBeVisible();
  await goStory(page, 0.95);
  await expect(sceneNow(page)).toHaveAttribute('src', /your-table/);
  await expect(year(page)).toHaveText('Today');
});

test('intro title', async ({ page }) => {
  await page.goto('/');
  await goStory(page, 0.02);
  await expect(ov(page)).toContainText('From Guangdong to Calcutta');
  await expect(ov(page)).toContainText('Scroll to set sail');
  await goStory(page, 0.12);
  await expect(ov(page)).not.toContainText('Scroll to set sail');
});

test('calm postcards list what\'s gathered', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.locator('#story').scrollIntoViewIfNeeded();
  const calmCard = (name: string) => page.locator('#story .voyage-card.is-static').filter({ has: page.getByRole('heading', { name }) });
  await expect(calmCard('Guangdong').locator('li')).toHaveText(['wok', 'cleaver', "grandmother's recipes"]);
  await expect(calmCard('Calcutta').locator('li')).toHaveText(['green chilli', 'onion', 'coriander', 'garam masala']);
  await expect(calmCard('London')).toContainText('Kolkata chilly chicken');
  await expect(calmCard('London').getByRole('link', { name: 'Book a table' })).toHaveAttribute('href', '/book/');
});

test.describe('phone layout 375×812', () => {
  test.use({ viewport: { width: 375, height: 812 } });
  test('postcard is a bottom sheet; bundle and year top-right, clear of the ticket', async ({ page }) => {
    await page.goto('/');
    await goStory(page, 0.34);
    await page.waitForTimeout(1000); // card and items settle
    const r = await page.evaluate(() => {
      const box = (sel: string) => document.querySelector(sel)!.getBoundingClientRect().toJSON() as DOMRect;
      return {
        card: box('#story .voyage-card.is-on'),
        ticket: box('#story .voyage-ticket'),
        year: box('#story .voyage-year'),
        bundle: box('#story .voyage-bundle'),
        scene: box('#story .voyage-scene'),
      };
    });
    expect(r.card.top).toBeGreaterThanOrEqual(812 * 0.55);
    for (const k of ['year', 'bundle'] as const) {
      expect(r[k].left, k).toBeGreaterThanOrEqual(375 / 2);
      expect(r[k].bottom, k).toBeLessThanOrEqual(812 / 2);
    }
    for (const k of ['card', 'year', 'bundle', 'scene'] as const) {
      const a = r[k], t = r.ticket;
      const hit = a.left < t.right && a.right > t.left && a.top < t.bottom && a.bottom > t.top;
      expect(hit, `${k} overlaps the ticket`).toBe(false);
    }
  });
});
