import { test, expect } from '@playwright/test';

// Motion kit: ParallaxHeader, text-fx and the styleguide #motion-kit section.
// PW_CHANNEL=msedge lets machines without the bundled chromium run this spec.
test.use({ channel: process.env.PW_CHANNEL });

type P = import('@playwright/test').Page;
const arrive = (page: P) => page.addInitScript(() => { try { localStorage.setItem('fp-arrived', '1'); } catch {} });
const HEADER = 'section[data-scene="sg-parallax"]';
const top = (page: P, sel: string) => page.evaluate((s) => document.querySelector<HTMLElement>(s)!.getBoundingClientRect().top + scrollY, sel);
const wheel = async (page: P, total: number, step = 100) => {
  for (let y = 0; y < total; y += step) { await page.mouse.wheel(0, step); await page.waitForTimeout(40); }
};
const VIEWPORTS = [{ width: 390, height: 844 }, { width: 1440, height: 900 }];

for (const vp of VIEWPORTS) {
  const tag = `${vp.width}x${vp.height}`;

  test.describe(tag, () => {
    test.beforeEach(async ({ page }, testInfo) => {
      test.skip(testInfo.project.name !== 'desktop');
      await page.setViewportSize(vp);
      await arrive(page);
    });

    test('parallax header layers move at four speeds', async ({ page }) => {
      await page.goto('/styleguide/');
      await page.waitForTimeout(1500); // idle runtime + layout settle
      await page.evaluate((y) => window.scrollTo(0, y), await top(page, HEADER));
      await page.waitForTimeout(500);
      await expect.poll(() => page.evaluate((s) =>
        [...document.querySelectorAll<HTMLElement>(`${s} [data-depth]`)].some((e) => e.style.transform !== ''), HEADER),
      { timeout: 5000 }).toBe(true);
      await page.waitForTimeout(1000);
      await wheel(page, 300);
      await page.waitForTimeout(600);
      const ys = await page.evaluate((s) => {
        const out: Record<string, number> = {};
        document.querySelectorAll<HTMLElement>(`${s} [data-depth]`).forEach((e) => {
          out[e.dataset.depth!] = new DOMMatrix(getComputedStyle(e).transform).m42;
        });
        return out;
      }, HEADER);
      const y = (d: string) => ys[d] ?? NaN;
      expect(Object.keys(ys).length).toBe(4);
      expect(y('0.70')).toBeGreaterThan(y('0.55'));
      expect(y('0.55')).toBeGreaterThan(y('0.40'));
      expect(y('0.40')).toBeGreaterThan(y('0.10'));
      expect(y('0.10')).toBeGreaterThan(0);
      expect(y('0.40') - y('0.10')).toBeGreaterThan(5);
    });

    test('every text effect plays once', async ({ page }) => {
      await page.goto('/styleguide/');
      await page.waitForTimeout(1500); // idle runtime + layout settle
      const fx = page.locator('#motion-kit [data-fx]');
      const n = await fx.count();
      expect(n).toBe(6);
      for (let i = 0; i < n; i++) {
        const el = fx.nth(i);
        const kind = await el.getAttribute('data-fx');
        await el.scrollIntoViewIfNeeded();
        // Lenis owns scroll: finish with real wheel input so the target matches the position.
        const dy = await el.evaluate((e) => e.getBoundingClientRect().top - innerHeight / 2);
        await page.mouse.wheel(0, dy);
        await page.waitForTimeout(900);
        if (kind === 'ticker') {
          await expect(el).toHaveClass(/fx-armed/);
          await expect(el.locator('.fx-ticker__track')).toHaveCount(1);
          // One real group plus aria-hidden copies; an even total so the -50% loop is seamless, and wide enough to fill.
          const t = await el.evaluate((n) => { const tr = n.querySelector<HTMLElement>('.fx-ticker__track')!; return { total: tr.children.length, hidden: tr.querySelectorAll(':scope > [aria-hidden="true"]').length, half: tr.scrollWidth / 2, box: n.clientWidth }; });
          expect(t.hidden).toBe(t.total - 1);
          expect(t.total % 2).toBe(0);
          expect(t.half).toBeGreaterThanOrEqual(t.box - 1);
          continue;
        }
        await expect.poll(async () => (await el.getAttribute('class')) ?? '', { timeout: 5000, message: kind + ' sy=' + (await page.evaluate(() => scrollY)) }).toContain('is-in');
        await expect(el).toHaveClass(/fx-armed/);
      }
      await page.waitForTimeout(3000);
      await expect(page.locator('.fx-caret')).toHaveCount(0);
      const scramble = page.locator('#motion-kit [data-fx="scramble"]');
      expect(await scramble.evaluate((e) => [...e.querySelectorAll('[data-glyph]')].filter((c) => !c.classList.contains('is-set')).length)).toBe(0);
      expect(await scramble.getAttribute('aria-label')).toBe('Chilli Chicken');
      expect((await scramble.textContent())?.replace(/\s+/g, ' ').trim()).toBe('Chilli Chicken');
    });

    test('reduced motion shows end states', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto('/styleguide/');
      await page.waitForTimeout(1500); // idle runtime + layout settle
      expect(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(true);
      await page.evaluate((y) => window.scrollTo(0, y), await top(page, HEADER));
      await wheel(page, 300);
      await page.waitForTimeout(1500);
      const state = await page.evaluate((s) => ({
        moved: [...document.querySelectorAll<HTMLElement>(`${s} [data-depth]`)].filter((e) => e.style.transform !== '').length,
        layers: document.querySelectorAll(`${s} [data-depth]`).length,
        armed: document.querySelectorAll('.fx-armed').length,
        clones: document.querySelectorAll('#motion-kit [data-fx="ticker"] [aria-hidden="true"]').length,
      }), HEADER);
      expect(state.layers).toBe(4);
      expect(state.moved).toBe(0);
      expect(state.armed).toBe(0);
      expect(state.clones).toBe(0);
      const fx = page.locator('#motion-kit [data-fx]');
      for (let i = 0; i < (await fx.count()); i++) {
        await fx.nth(i).scrollIntoViewIfNeeded();
        await expect(fx.nth(i)).toBeVisible();
        expect(((await fx.nth(i).textContent()) ?? '').trim().length).toBeGreaterThan(0);
      }
    });

    test('no console errors', async ({ page }) => {
      for (const path of ['/styleguide/', '/']) {
        const errors: string[] = [];
        page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
        page.on('pageerror', (e) => errors.push(String(e)));
        await page.goto(path);
        const h = await page.evaluate(() => document.documentElement.scrollHeight);
        await wheel(page, h, 700);
        await page.waitForTimeout(300);
        expect(errors, path).toEqual([]);
        page.removeAllListeners('console');
        page.removeAllListeners('pageerror');
        if (path === '/' && vp.width === 1440) {
          await page.evaluate(() => window.scrollTo(0, 0));
          await page.waitForTimeout(300);
          const [t, hh] = await page.evaluate(() => { const e = document.querySelector<HTMLElement>('#stamps')!; return [e.getBoundingClientRect().top + scrollY, e.offsetHeight]; });
          await wheel(page, t + hh / 2, 600);
          await page.waitForTimeout(500);
          expect(await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('[data-depth]')].filter((e) => e.style.transform).length)).toBeGreaterThan(0);
        }
      }
    });
  });
}
