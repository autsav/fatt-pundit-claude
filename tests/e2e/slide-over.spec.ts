import { test, expect, type Page } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => { try { localStorage.setItem('fp-arrived', '1'); } catch {} });
});

test('no fade bands at home section joins', async ({ page }) => {
  await page.goto('/');
  const fades = await page.evaluate(() => {
    const css = (sel: string, pseudo?: string) => { const el = document.querySelector(sel); return el ? getComputedStyle(el, pseudo) : null; };
    return {
      mist: document.querySelectorAll('.hero-mist').length,
      heroAfter: css('#top.hero', '::after')?.backgroundImage,
      glassMask: css('.hero-glass')?.maskImage,
      platesAfter: css('.plates', '::after')?.backgroundImage,
      menuAfter: css('#menu', '::after')?.backgroundImage,
      barBefore: css('.bar-dark', '::before')?.backgroundImage,
      roomBefore: css('#room', '::before')?.backgroundImage,
      roomMask: css('#room', '::after')?.maskImage,
      tablesAfter: css('#tables', '::after')?.backgroundImage,
    };
  });
  expect(fades).toEqual({ mist: 0, heroAfter: 'none', glassMask: 'none', platesAfter: 'none', menuAfter: 'none', barBefore: 'none', roomBefore: 'none', roomMask: 'none', tablesAfter: 'none' });
});

// Slide-over: each home section slides up over the last, which holds still and dims.
const JOINS = ['#top', '.doors', '#story', '#plates', '#menu', '#bar', '#room', '#tables'];

// Scroll (instant) so the incoming wrapper's layout top sits at `frac` × h below the viewport top, where
// h = min(outgoing wrapper height, viewport). Layout top = offsetTop chain (transforms ignored), as layoutTop().
async function coverAt(page: Page, out: string, inc: string, frac: number) {
  return page.evaluate(async ([out, inc, frac]) => {
    const top = (el: HTMLElement) => { let y = 0; for (let e: HTMLElement | null = el; e; e = e.offsetParent as HTMLElement | null) y += e.offsetTop; return y; };
    const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const o = document.querySelector(out as string)!.closest('.slide') as HTMLElement;
    const i = document.querySelector(inc as string)!.closest('.slide') as HTMLElement;
    const h = Math.min(o.offsetHeight, innerHeight);
    // Re-aim until it sticks: islands hydrate as they come near, and the page may reset scroll just after load.
    let ok = 0; // converged on two passes in a row, so a late reset can't slip past
    for (let n = 0; n < 20 && ok < 2; n++) {
      window.scrollTo({ top: top(i) - (frac as number) * h, behavior: 'instant' });
      await frame();
      await new Promise((r) => setTimeout(r, 300));
      ok = Math.abs(top(i) - scrollY - (frac as number) * h) <= 0.5 ? ok + 1 : 0;
    }
    return { outTop: o.getBoundingClientRect().top, incTop: top(i) - scrollY, h };
  }, [out, inc, frac] as const);
}

async function holdsStill(page: Page) {
  await page.goto('/');
  for (let k = 0; k < JOINS.length - 1; k++) {
    const a = await coverAt(page, JOINS[k], JOINS[k + 1], 0.6);
    const b = await coverAt(page, JOINS[k], JOINS[k + 1], 0.3);
    expect(Math.abs(a.incTop - 0.6 * a.h), `${JOINS[k + 1]} scroll converged at 0.6`).toBeLessThanOrEqual(1);
    expect(Math.abs(b.incTop - 0.3 * b.h), `${JOINS[k + 1]} scroll converged at 0.3`).toBeLessThanOrEqual(1);
    expect(Math.abs(a.outTop - b.outTop), `${JOINS[k]} drifts while ${JOINS[k + 1]} covers it`).toBeLessThanOrEqual(1);
  }
}

test('held section stays still while the next covers it (desktop)', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop viewport run');
  await page.setViewportSize({ width: 1280, height: 800 });
  await holdsStill(page);
});

test.describe('phone 375×812', () => {
  test.use({ viewport: { width: 375, height: 812 } });
  test('held section stays still while the next covers it (phone)', async ({ page }, info) => {
    test.skip(info.project.name !== 'phone', 'phone emulation run');
    await holdsStill(page);
  });
});

test('covered section takes no clicks', async ({ page }) => {
  await page.goto('/');
  for (let k = 0; k < JOINS.length - 1; k++) {
    const { incTop } = await coverAt(page, JOINS[k], JOINS[k + 1], 0.3);
    const hit = await page.evaluate(([inc, y]) => {
      const el = document.elementFromPoint(innerWidth / 2, y as number);
      return el?.closest('.slide') === document.querySelector(inc as string)!.closest('.slide');
    }, [JOINS[k + 1], incTop + 20] as const);
    expect(hit, `click at the top of ${JOINS[k + 1]} lands on it`).toBe(true);
  }
});

const gold = (page: Page) => page.evaluate(() => {
  const p = document.createElement('i'); p.style.color = 'var(--color-gold)'; document.body.append(p);
  const c = getComputedStyle(p).color; p.remove(); return c;
});

test('tables is not held over the footer', async ({ page }) => {
  await page.goto('/');
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('#tables')!.closest('.slide')!).animationName)).toBe('none');
});

test('footer has the crisp edge', async ({ page }) => {
  await page.goto('/');
  const g = await gold(page);
  const f = await page.evaluate(() => { const s = getComputedStyle(document.querySelector('footer')!); return { c: s.borderTopColor, w: s.borderTopWidth }; });
  expect(f).toEqual({ c: g, w: '1px' });
});

test('incoming edge is gold', async ({ page }) => {
  await page.goto('/');
  const g = await gold(page);
  const edges = await page.evaluate(() => [...document.querySelectorAll('.slide')].slice(1).map((s) => { const b = getComputedStyle(s, '::before'); return { h: b.height, c: b.backgroundColor }; }));
  expect(edges.length).toBe(JOINS.length - 1);
  for (const e of edges) expect(e).toEqual({ h: '1px', c: g });
});

const hardCuts = (page: Page) => page.evaluate(() => [...document.querySelectorAll('.slide')].map((s) => { const c = getComputedStyle(s); return [c.animationName, c.translate]; }));

test('reduced motion: hard cuts', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const cuts = await hardCuts(page);
  expect(cuts.length).toBe(JOINS.length);
  for (const c of cuts) expect(c).toEqual(['none', 'none']);
});

test('motion paused: hard cuts', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => { document.documentElement.dataset.motion = 'paused'; });
  const cuts = await hardCuts(page);
  expect(cuts.length).toBe(JOINS.length);
  for (const c of cuts) expect(c).toEqual(['none', 'none']);
});

test('rail jump lands under the header from mid-exit', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'the rail shows on wide screens only');
  await page.goto('/');
  await coverAt(page, '#menu', '#bar', 0.3);
  await page.locator('.rail a[href="#menu"]').click();
  // Settled: scrollY unchanged across 300ms.
  await expect.poll(async () => page.evaluate(async () => { const a = scrollY; await new Promise((r) => setTimeout(r, 300)); return Math.abs(scrollY - a); }), { timeout: 10_000 }).toBe(0);
  const off = await page.evaluate(() => {
    const el = document.querySelector('#menu') as HTMLElement;
    let y = 0; for (let e: HTMLElement | null = el; e; e = e.offsetParent as HTMLElement | null) y += e.offsetTop;
    return (y - scrollY) - (document.querySelector('.bar')!.getBoundingClientRect().height + 16);
  });
  expect(Math.abs(off)).toBeLessThanOrEqual(2);
});

// Cold deep links: after islands hydrate and lazy pictures load, the target still sits under the header.
for (const id of ['bar', 'tables']) {
  test(`cold deep link /#${id} lands under the header`, async ({ page }) => {
    await page.goto(`/#${id}`);
    // Islands in view hydrate (Astro drops their `ssr` flag) and the pictures in view load; then a beat for the
    // ones that hydrate a screen early (rootMargin 100%) above the target.
    await page.waitForFunction(() => {
      const inView = (el: Element) => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight && r.width > 0; };
      // An island is display: contents; measure what it renders.
      return [...document.querySelectorAll('astro-island[ssr]')].every((i) => !inView(i.firstElementChild ?? i))
        && [...document.images].filter(inView).every((i) => i.complete);
    }, null, { timeout: 20_000 });
    await page.waitForTimeout(1500);
    const off = await page.evaluate((id) => {
      let y = 0; for (let e: HTMLElement | null = document.getElementById(id); e; e = e.offsetParent as HTMLElement | null) y += e.offsetTop;
      return (y - scrollY) - (document.querySelector('.bar')!.getBoundingClientRect().height + 16);
    }, id);
    expect(Math.abs(off)).toBeLessThanOrEqual(2);
  });
}

test('hero Book: header Book returns once Doors covers the hero Book', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'phones: the dock holds Book');
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await expect.poll(() => page.evaluate(() => document.documentElement.dataset.heroBook)).toBe('in');
  const c = await coverAt(page, '#top', '.doors', 0.3);
  expect(Math.abs(c.incTop - 0.3 * c.h)).toBeLessThanOrEqual(1);
  await expect.poll(() => page.evaluate(() => document.documentElement.dataset.heroBook)).toBe('out');
  await expect(page.locator('.bar .nav-book')).toBeVisible();
});

test('focus in a covered section scrolls it into view', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop viewport run');
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await page.waitForTimeout(1500); // the page may reset scroll just after load
  const c = await coverAt(page, '#menu', '#bar', 0.4);
  expect(Math.abs(c.incTop - 0.4 * c.h)).toBeLessThanOrEqual(1);
  const link = page.locator('#menu a, #menu button').last();
  await link.focus();
  await expect.poll(async () => page.evaluate(async () => { const a = scrollY; await new Promise((r) => setTimeout(r, 300)); return Math.abs(scrollY - a); }), { timeout: 10_000 }).toBe(0);
  const seen = await link.evaluate((el) => {
    const r = el.getBoundingClientRect();
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return !!hit && !!hit.closest('#menu');
  });
  expect(seen).toBe(true);
});

test('chapter rail and zones read layout positions: reload with a section held', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'the rail shows on wide screens only');
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  const c = await coverAt(page, '#menu', '#bar', 0.6);
  expect(Math.abs(c.incTop - 0.6 * c.h)).toBeLessThanOrEqual(1);
  await page.reload();
  await page.waitForLoadState('load');
  await expect(page.locator('.rail a[href="#menu"]')).toHaveAttribute('aria-current', 'step', { timeout: 10_000 });
});
