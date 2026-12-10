import { describe, it, expect, vi } from 'vitest';

// A branch with its own domain (Dubai → fattpundit.ae) is not listed in the .co.uk sitemap.
vi.mock('../../src/lib/site-data', () => ({
  getBranches: async () => [
    { id: 'soho', status: 'open' },
    { id: 'covent-garden', status: 'open' },
    { id: 'dubai', status: 'opening-soon', homeUrl: 'https://fattpundit.ae/' },
  ],
}));

describe('publicPaths', () => {
  it('skips branches that live on their own domain', async () => {
    const { publicPaths } = await import('../../src/lib/pages');
    const paths = await publicPaths();
    expect(paths).not.toContain('/dubai/');
    expect(paths).toContain('/soho/');
    expect(paths).toContain('/covent-garden/menu/');
  });
});
