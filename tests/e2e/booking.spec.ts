import { test, expect, type Page } from '@playwright/test';

// Returning guest (no intro); window.open stubbed so the provider hand-off can be read.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    try { localStorage.setItem('fp-arrived', '1'); } catch {}
    (window as unknown as { __opened: string[] }).__opened = [];
    window.open = ((u: string) => { (window as unknown as { __opened: string[] }).__opened.push(String(u)); return { opener: null } as Window; }) as typeof window.open;
  });
});

// AUDIT B-02: Covent Garden (opens 16:45) must get a time at the desk's default 7pm.
test('/book/ desk: each room resolves its own nearest time', async ({ page }) => {
  await page.goto('/book/');
  // A future Tuesday to Saturday: both rooms open (Soho closes Sundays, Covent Garden Mondays).
  const day = await page.locator('[data-desk-day] option').evaluateAll((os) =>
    (os as HTMLOptionElement[]).map((o) => o.value).find((v, i) => i > 0 && [2, 3, 4, 5, 6].includes(new Date(`${v}T12:00:00Z`).getUTCDay())));
  await page.selectOption('[data-desk-day]', day!);
  await page.selectOption('[data-desk-time]', '19:00');
  const fit = (id: string) => page.locator(`#book-${id} [data-desk-fit]`);
  await expect(fit('covent-garden')).toHaveText(/7\.15pm/);
  await expect(fit('soho')).toHaveText(/7pm/);
  await expect(page.locator('#book-covent-garden [data-desk-go]')).toHaveAttribute('href', /rid=258864.*datetime=\d{4}-\d\d-\d\dT19(%3A|:)15/);
});

// Brief §6: both rooms × 2/4/7/8 guests × today and a future day, through the Book drawer.
const RULES = { Soho: { online: 7 }, 'Covent Garden': { online: 4 } } as const;
const open = async (page: Page) => {
  if (await page.locator('dialog[data-book-drawer][open]').count()) return;
  const t = page.locator('[data-book]:visible').first();
  await t.scrollIntoViewIfNeeded();
  await t.click();
  await expect(page.locator('dialog[data-book-drawer][open]')).toBeVisible();
};
for (const room of Object.keys(RULES) as (keyof typeof RULES)[]) {
  for (const size of [2, 4, 7, 8]) {
    for (const day of ['today', 'future'] as const) {
      test(`drawer: ${room}, ${size} guests, ${day}`, async ({ page }) => {
        await page.goto('/book/');
        await open(page);
        const dlg = page.locator('dialog[data-book-drawer]');
        if (await dlg.locator('[data-book-where]').isVisible()) await dlg.locator('.book-chip', { hasText: room }).click();
        await dlg.locator('[data-book-size]').fill(String(size));
        await dlg.locator('[data-book-size]').dispatchEvent('change');
        // Future: the first Tuesday–Saturday from day 2 on (Soho closes Sundays, Covent Garden Mondays), so the
        // test always has times to check; a fixed +3 days fell on a closed day on Thursdays and Fridays.
        const labels = await dlg.locator('.book-day').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label') ?? ''));
        const idx = day === 'today' ? 0 : labels.findIndex((l, i) => i >= 2 && /^(Tuesday|Wednesday|Thursday|Friday|Saturday)/.test(l));
        await dlg.locator('.book-day').nth(idx).click();
        const deposit = dlg.locator('[data-book-deposit]');
        if (size >= 4) await expect(deposit).toBeVisible(); else await expect(deposit).toBeHidden();
        const tooMany = size > RULES[room].online;
        await expect(dlg.locator('[data-book-group]')).toBeVisible({ visible: tooMany });
        await expect(dlg.locator('[data-book-go]')).toBeVisible({ visible: !tooMany });
        if (size >= 8) await expect(dlg.locator('[data-book-group-text]')).toContainText('set menu');
        const times = dlg.locator('.book-time');
        if (tooMany) return;
        if (!(await times.count())) {
          // Only today may be over (or closed), and then the drawer must say so.
          expect(day).toBe('today');
          await expect(dlg.locator('[data-book-closed]')).toBeVisible();
          return;
        }
        await times.first().click();
        await dlg.locator('[data-book-go]').click();
        const url = await page.evaluate(() => (window as unknown as { __opened: string[] }).__opened.at(-1) ?? '');
        expect(url).toContain(`rid=${room === 'Soho' ? '171789' : '258864'}`);
        expect(url).toContain(`covers=${size}`);
      });
    }
  }
}

// AUDIT B-12: above a room's online limit, the desk's button says what it now does.
test('/book/ desk: the button names the group route above the online limit', async ({ page }) => {
  await page.goto('/book/');
  await page.selectOption('[data-desk-size]', '8');
  const go = page.locator('#book-soho [data-desk-go]');
  await expect(go).toHaveText('Plan a group at Soho');
  await expect(go).not.toHaveAttribute('target', '_blank');
  await page.selectOption('[data-desk-size]', '2');
  await expect(go).toHaveText(/Book at Soho/);
  await expect(go).toHaveAttribute('target', '_blank');
  // Covent Garden books online for up to 4: at 5 its button turns to the group route too.
  await page.selectOption('[data-desk-size]', '5');
  await expect(page.locator('#book-covent-garden [data-desk-go]')).toHaveText('Plan a group at Covent Garden');
  await expect(go).toHaveText(/Book at Soho/);
});

// AUDIT B-02: every Tuesday to Sunday of the coming week, 7pm gives Covent Garden a real time.
test('/book/ desk: Covent Garden has a time at 7pm on every open day', async ({ page }) => {
  await page.goto('/book/');
  const days = await page.locator('[data-desk-day] option').evaluateAll((os) =>
    (os as HTMLOptionElement[]).map((o) => o.value).filter((v, i) => i > 0 && i <= 7 && new Date(`${v}T12:00:00Z`).getUTCDay() !== 1));
  expect(days.length).toBe(6);
  for (const d of days) {
    await page.selectOption('[data-desk-day]', d);
    await page.selectOption('[data-desk-time]', '19:00');
    await expect(page.locator('#book-covent-garden [data-desk-fit]'), d).toHaveText(/opens with 2 guests, .*, (7pm|7\.15pm|6\.45pm)\./);
  }
});
