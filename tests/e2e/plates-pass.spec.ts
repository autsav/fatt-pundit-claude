import { test, expect, type Page as P, type Locator } from '@playwright/test';

// The Pass, unpinned layout: every plate described, numbers beside the photo, the ticket's links, no-script.

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => { try { localStorage.setItem('fp-arrived', '1'); } catch {} });
});

test('every plate is described', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const plates = page.locator('#plates li.plate');
  await expect(plates).toHaveCount(12);
  for (const p of await plates.all()) {
    await expect(p.locator('.plate-name')).toBeVisible();
    await expect(p.locator('.plate-desc')).toBeVisible();
    await expect(p.locator('.plate-meta .fp-num')).toBeVisible();
  }
});

test('numbers sit beside, not on, the photo', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  for (const p of await page.locator('#plates li.plate').all()) {
    const no = await p.locator('.plate-no').boundingBox();
    const photo = await p.locator('.plate-photo').boundingBox();
    expect(no && photo).toBeTruthy();
    const overlap = no!.x < photo!.x + photo!.width && no!.x + no!.width > photo!.x && no!.y < photo!.y + photo!.height && no!.y + no!.height > photo!.y;
    expect(overlap).toBe(false);
  }
});

test('ticket lists twelve links to courses', async ({ page }) => {
  await page.goto('/');
  const lines = page.locator('#plates .ticket-line');
  await expect(lines).toHaveCount(12);
  for (const l of await lines.all()) expect(await l.getAttribute('href')).toMatch(/^#plates-(momos|small-plates|wok|grill|curry|sweet)$/);
  await expect(lines.nth(4)).toContainText('Rabbit');
});

test('no script still shows everything', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await page.goto('/');
  for (const n of await page.locator('#plates .plate-name').all()) await expect(n).toBeVisible();
  await expect(page.locator('#plates .plate-name')).toHaveCount(12);
  await ctx.close();
});

// ---- Pinned stage (≥1024 × ≥700, script live): one course on the pass per step, then the service hold. ----

const COURSE_IDS = ['momos', 'small-plates', 'wok', 'grill', 'curry', 'sweet'];
const course = (page: P) => page.locator('#plates').getAttribute('data-course');
const lead = (page: P, n: number) => page.locator(`#plates .pass-course[data-course-index="${n}"] .plate[data-lead]`);
const raf2 = (page: P) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));

// A fresh visit is put back at the top after load (Base.astro) unless the guest has touched the page: a wheel marks it touched.
async function open(page: P) {
  await page.goto('/');
  await page.mouse.wheel(0, 1);
}

// Scroll so step n's marker straddles the middle of the screen (the IntersectionObserver's line).
async function goStep(page: P, n: number) {
  await page.locator('#plates.is-live').waitFor({ state: 'attached' });
  await page.evaluate((n) => {
    const m = document.querySelector<HTMLElement>(`#plates .pass-step[data-step="${n}"]`)!;
    const y = m.getBoundingClientRect().top + scrollY + m.offsetHeight / 2 - innerHeight / 2;
    const l = (window as unknown as { __lenis?: { scrollTo: (y: number, o: object) => void } }).__lenis;
    if (l) l.scrollTo(y, { immediate: true, force: true });
    else scrollTo({ top: y, behavior: 'instant' });
  }, n);
  await raf2(page);
}

// What the eye gets: boundingBox() ignores clip-path and opacity, and every course sits in the same box.
const look = (page: P, n: number) =>
  page.locator(`#plates .pass-course[data-course-index="${n}"]`).evaluate((el) => { const c = getComputedStyle(el); return `${c.opacity} ${c.clipPath}`; });
async function onPass(page: P, n: number) {
  await expect.poll(() => look(page, n)).toBe('1 inset(0px)');
  await expect.poll(() => inView(page, lead(page, n))).toBe(true);
}

// Fully inside the viewport.
async function inView(page: P, loc: Locator) {
  const b = await loc.boundingBox();
  const v = page.viewportSize()!;
  return !!b && b.width > 0 && b.x >= 0 && b.y >= 0 && b.x + b.width <= v.width + 0.5 && b.y + b.height <= v.height + 0.5;
}

async function numbersBeside(plates: Locator) {
  for (const p of await plates.all()) {
    const no = await p.locator('.plate-no').boundingBox();
    const photo = await p.locator('.plate-photo').boundingBox();
    expect(no && photo).toBeTruthy();
    const overlap = no!.x < photo!.x + photo!.width && no!.x + no!.width > photo!.x && no!.y < photo!.y + photo!.height && no!.y + no!.height > photo!.y;
    expect(overlap).toBe(false);
  }
}

test.describe('pinned pass', () => {
  test.beforeEach(async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'desktop viewport run');
    await page.setViewportSize({ width: 1440, height: 900 });
  });

  test('steps move the pass', async ({ page }) => {
    await open(page);
    await goStep(page, 1);
    // Off-stage plates are only clipped: all twelve stay in the accessibility tree.
    await expect(page.locator('#plates').getByRole('heading', { level: 3 })).toHaveCount(12);
    for (let n = 1; n <= 6; n++) {
      await goStep(page, n);
      await expect.poll(() => course(page)).toBe(String(n));
      await onPass(page, n);
      for (const k of [1, 2, 3, 4, 5, 6].filter((k) => k !== n)) await expect.poll(() => look(page, k)).toBe('0 inset(50%)');
      for (const l of await page.locator('#plates .ticket-line').all()) {
        const c = Number(await l.getAttribute('data-ticket-course'));
        const cls = (await l.getAttribute('class')) ?? '';
        expect(cls.includes('is-done'), `line of course ${c} at step ${n}`).toBe(c < n);
        expect(cls.includes('is-now'), `line of course ${c} at step ${n}`).toBe(c === n);
      }
      await numbersBeside(page.locator(`#plates .pass-course[data-course-index="${n}"] .plate`));
    }
  });

  test('service holds before the menu', async ({ page }) => {
    await open(page);
    await goStep(page, 7);
    await expect.poll(() => course(page)).toBe('7');
    await expect.poll(() => inView(page, page.locator('#plates .ticket-stamp'))).toBe(true);
    await expect.poll(() => page.locator('#plates .ticket-stamp').evaluate((el) => getComputedStyle(el).opacity)).toBe('1');
    await expect.poll(() => inView(page, page.locator('#plates').getByRole('link', { name: 'Open the menus' }))).toBe(true);
    await onPass(page, 6);
    const menuTop = await page.evaluate(() => document.getElementById('menu')!.getBoundingClientRect().top);
    expect(menuTop).toBeGreaterThanOrEqual(900);
  });

  test('ticket link moves the pass', async ({ page }) => {
    await open(page);
    await goStep(page, 1);
    await expect.poll(() => course(page)).toBe('1');
    await page.locator('#plates .ticket-line').nth(6).click();
    await expect.poll(() => course(page)).toBe('3');
    await onPass(page, 3);
    expect(await page.evaluate(() => location.hash)).toBe('#plates-wok');
  });

  test('ticket link by keyboard puts focus on the course', async ({ page }) => {
    await open(page);
    await goStep(page, 1);
    await expect.poll(() => course(page)).toBe('1');
    await page.locator('#plates .ticket-line').nth(6).focus();
    await page.keyboard.press('Enter');
    await expect.poll(() => course(page)).toBe('3');
    await expect.poll(() => page.evaluate(() => !!document.activeElement?.closest('.pass-course[data-course-index="3"]'))).toBe(true);
    await onPass(page, 3);
  });

  test('the menus button is not clickable before the service', async ({ page }) => {
    await open(page);
    await goStep(page, 3);
    await expect.poll(() => course(page)).toBe('3');
    const btn = page.locator('#plates').getByRole('link', { name: 'Open the menus' });
    expect(await btn.evaluate((el) => getComputedStyle(el).pointerEvents)).toBe('none');
    const hit = await btn.evaluate((el) => { const r = el.getBoundingClientRect(); return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === el; });
    expect(hit).toBe(false);
  });

  test('deep link sets the course', async ({ page }) => {
    await page.goto('/#plates-wok');
    await expect.poll(() => course(page)).toBe('3');
    await onPass(page, 3);
  });

  test('calm mode swaps without motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page);
    await goStep(page, 2);
    await expect.poll(() => course(page)).toBe('2');
    const durs = await lead(page, 2).evaluate((el) => [el, el.closest('.pass-course')!].map((e) => getComputedStyle(e).transitionDuration));
    // Calm mode's global reset leaves 0.01ms (1e-05s): no visible motion.
    for (const d of durs) expect(d.split(',').every((s) => parseFloat(s) < 0.001)).toBe(true);
  });

  test('paused motion swaps without motion', async ({ page }) => {
    await page.addInitScript(() => { try { localStorage.setItem('fp-motion', 'paused'); } catch {} }); // Base.astro turns this into html[data-motion=paused]
    await open(page);
    await goStep(page, 2);
    await expect.poll(() => course(page)).toBe('2');
    const d = await lead(page, 2).evaluate((el) => getComputedStyle(el.closest('.pass-course')!).transitionDuration);
    expect(await page.evaluate(() => document.documentElement.dataset.motion)).toBe('paused');
    expect(d.split(',').every((s) => parseFloat(s) < 0.001)).toBe(true);
  });

  test('resize to narrow shows every plate', async ({ page }) => {
    await open(page);
    await goStep(page, 3);
    await expect.poll(() => course(page)).toBe('3');
    await page.setViewportSize({ width: 390, height: 844 });
    await raf2(page);
    for (const p of await page.locator('#plates .plate').all()) {
      // Narrow, plates still rise in as they come on screen (fp-reveal): look at each where it is.
      await p.scrollIntoViewIfNeeded();
      await expect.poll(() => p.evaluate((el) => getComputedStyle(el).opacity)).toBe('1');
      const s = await p.evaluate((el) => { const c = getComputedStyle(el); const k = getComputedStyle(el.closest('.pass-course')!); return [c.visibility, c.opacity, k.opacity, k.clipPath]; });
      expect(s).toEqual(['visible', '1', '1', 'none']);
    }
    // Links go back to each course's first card (the course li has no box on narrow screens).
    for (const id of COURSE_IDS) expect(await page.locator(`#plates-${id}`).getAttribute('class')).toContain('course-anchor');
  });

  test('numbers beside the photo with no script, wide', async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await page.goto('/');
    await numbersBeside(page.locator('#plates li.plate'));
    await ctx.close();
  });
});

test('short screens do not pin', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop viewport run');
  await page.setViewportSize({ width: 1366, height: 650 });
  await page.goto('/');
  await page.locator('#plates.is-live').waitFor({ state: 'attached' });
  expect(await page.locator('#plates .pass-stage').evaluate((el) => getComputedStyle(el).position)).not.toBe('sticky');
  const names = page.locator('#plates .plate-name');
  await expect(names).toHaveCount(12);
  for (const n of await names.all()) {
    await n.scrollIntoViewIfNeeded();
    await expect(n).toBeVisible();
    expect(await inView(page, n)).toBe(true);
  }
});

// Unpinned, a ticket link lands on the course: narrow on its first card (brought to the strip's start), wide-short on the block.
test('narrow ticket link lands on the course card', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.mouse.wheel(0, 1);
  const line = page.locator('#plates .ticket-line').nth(6);
  await line.scrollIntoViewIfNeeded();
  await line.click();
  await expect.poll(() => inView(page, page.locator('#plate-06')), { timeout: 10_000 }).toBe(true);
  expect(await page.evaluate(() => location.hash)).toBe('#plates-wok');
});

// Screen readers: the global handler focuses the empty course anchor; focus moves on to the plate.
test('narrow ticket jump leaves focus on the plate', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.mouse.wheel(0, 1);
  const line = page.locator('#plates .ticket-line').nth(6);
  await line.scrollIntoViewIfNeeded();
  await line.click();
  await expect.poll(() => page.evaluate(() => !!document.activeElement?.closest('#plate-06'))).toBe(true);
});

test('short-screen ticket link lands on the course block', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop viewport run');
  await page.setViewportSize({ width: 1366, height: 650 });
  await page.goto('/');
  await page.mouse.wheel(0, 1);
  const line = page.locator('#plates .ticket-line').nth(6);
  await line.scrollIntoViewIfNeeded();
  await line.click();
  const name = page.locator('#plates .pass-course[data-course-index="3"] .pass-course-name');
  await expect.poll(() => inView(page, name), { timeout: 10_000 }).toBe(true);
  expect((await name.boundingBox())!.y).toBeGreaterThanOrEqual(72); // clear of the header
});
