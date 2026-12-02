import { test, expect } from '@playwright/test';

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
