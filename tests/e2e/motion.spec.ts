import { test, expect } from '@playwright/test';

// AUDIT B-25: "Pause motion" stops every loop that never ends on its own (WCAG 2.2.2).
for (const path of ['/', '/soho/', '/our-story/']) {
  test(`Pause motion stills every infinite loop: ${path}`, async ({ page }) => {
    await page.addInitScript(() => { try { localStorage.setItem('fp-arrived', '1'); localStorage.setItem('fp-motion', 'paused'); } catch {} });
    await page.goto(path);
    for (let i = 0; i < 25; i++) { await page.mouse.wheel(0, 700); await page.waitForTimeout(60); }
    await page.waitForTimeout(600);
    const running = await page.evaluate(() => document.getAnimations()
      .filter((a) => a.playState === 'running' && a.effect?.getComputedTiming().iterations === Infinity)
      .map((a) => (a as CSSAnimation).animationName ?? 'js'));
    expect([...new Set(running)]).toEqual([]);
  });
}

// Living canvas guards: every [data-depth] layer rests (empty inline transform) when motion is off.
const arrive = (page: import('@playwright/test').Page) => page.addInitScript(() => { try { localStorage.setItem('fp-arrived', '1'); } catch {} });
const transforms = (page: import('@playwright/test').Page) => page.evaluate(() => [...document.querySelectorAll<HTMLElement>('[data-depth]')].map((e) => e.style.transform).filter(Boolean));
const scrollBy = async (page: import('@playwright/test').Page, frac: number) => {
  const h = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  for (let y = 0; y < h * frac; y += 700) { await page.mouse.wheel(0, 700); await page.waitForTimeout(60); }
  await page.waitForTimeout(400);
};

test('reduced motion leaves every layer at rest', async ({ page }) => {
  await arrive(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await scrollBy(page, 1);
  expect(await transforms(page)).toEqual([]);
});

test('no horizontal overflow at 375px', async ({ page }) => {
  await arrive(page);
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
});

test('Pause motion mid-scroll returns layers to rest', async ({ page }) => {
  await arrive(page);
  await page.goto('/');
  await scrollBy(page, 0.5);
  await page.locator('[data-motion-toggle]').click();
  await page.waitForTimeout(400);
  expect(await transforms(page)).toEqual([]);
});
