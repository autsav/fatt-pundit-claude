import { test, expect } from '@playwright/test';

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
