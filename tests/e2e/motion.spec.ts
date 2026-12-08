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

// Living canvas guards: every [data-depth] layer rests (empty inline transform and opacity) when motion is off.
type P = import('@playwright/test').Page;
const arrive = (page: P) => page.addInitScript(() => { try { localStorage.setItem('fp-arrived', '1'); } catch {} });
// Inline styles the runtime sets on moving layers (it clears both).
const moving = (page: P) => page.evaluate(() => [...document.querySelectorAll<HTMLElement>('[data-depth]')].filter((e) => e.style.transform || e.style.opacity).length);
// Partway down the stamps track, where its layers move on desktop.
const intoStamps = async (page: P) => {
  const [top, h] = await page.evaluate(() => { const e = document.querySelector<HTMLElement>('#stamps')!; return [e.getBoundingClientRect().top + scrollY, e.offsetHeight]; });
  for (let y = 0; y < top + h / 2; y += 600) { await page.mouse.wheel(0, 600); await page.waitForTimeout(60); }
  await page.waitForTimeout(500);
};

for (const reduce of [false, true]) {
  test(`${reduce ? 'reduced motion leaves every layer at rest' : 'control: motion on moves layers'}`, async ({ page }) => {
    await arrive(page);
    await page.emulateMedia({ reducedMotion: reduce ? 'reduce' : 'no-preference' });
    await page.goto('/');
    await intoStamps(page);
    if (reduce) expect(await moving(page)).toBe(0);
    else expect(await moving(page)).toBeGreaterThan(0);
  });
}

test('no horizontal overflow at 375px', async ({ page }) => {
  await arrive(page);
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  // <=, not ===: the desktop project (no mobile emulation) reports root scrollWidth 360 < clientWidth 375 at this size; only wider-than-viewport is a fault.
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
});

test('Pause motion mid-scroll returns layers to rest', async ({ page }) => {
  await arrive(page);
  await page.goto('/');
  await intoStamps(page);
  expect(await moving(page)).toBeGreaterThan(0);
  await page.locator('[data-motion-toggle]').click();
  await page.waitForTimeout(400);
  expect(await moving(page)).toBe(0);
});
