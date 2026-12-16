import { describe, it, expect } from 'vitest';
import middleware from '../../middleware.js';

// Vercel marks a rewrite with this header; next() sets x-middleware-next.
const run = (url: string) => middleware(new Request(url)) as Response;
const rewritten = (url: string) => run(url).headers.get('x-middleware-rewrite');

describe('fattpundit.ae holding page', () => {
  it('rewrites every page on .ae, .html paths included', () => {
    for (const p of ['/', '/dubai/', '/index.html', '/styleguide/index.html', '/og/home/', '/soho/menu/']) {
      expect(rewritten(`https://fattpundit.ae${p}`), p).toBe('https://fattpundit.ae/under-construction/');
    }
  });
  it('lets files and other hosts through', () => {
    for (const u of ['https://fattpundit.ae/og/home.png', 'https://fattpundit.ae/icon-512.png', 'https://fattpundit.ae/robots.txt', 'https://www.fattpundit.co.uk/', 'https://fatt-pundit-claude.vercel.app/index.html']) {
      expect(rewritten(u), u).toBeNull();
    }
  });
});
