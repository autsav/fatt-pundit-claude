import { describe, it, expect } from 'vitest';
import branchesJson from '../../src/data/branches.json';
import dishesJson from '../../src/data/dishes.json';
import { getHomeBeats, CUISINE_DISH_IDS, DRINK_IDS, DESSERT_ID } from '../../src/lib/home3d/beats';

// Real data, same lookup semantics as site-data (astro:content cannot run under vitest).
const load = {
  dish: async (id: string) => {
    const d = (dishesJson as any[]).find((x) => x.id === id);
    if (!d) throw new Error(`dish ${id} missing from src/data/dishes.json`);
    return d;
  },
  getBranches: async () => [...(branchesJson as any[])].sort((a, b) => a.order - b.order),
  // mirrors site-data onlineSummary
  onlineSummary: (bs: any[]) =>
    'Online up to ' + bs.filter((b) => b.groups).map((b) => `${b.groups.onlineMax} at ${b.shortName}`).join(', '),
};

describe('home3d beats', () => {
  it('every configured dish id resolves', async () => {
    for (const id of [...CUISINE_DISH_IDS, ...DRINK_IDS, DESSERT_ID]) await expect(load.dish(id)).resolves.toBeTruthy();
    expect(CUISINE_DISH_IDS).toHaveLength(3);
  });
  it('builds beats from site data', async () => {
    const b = await getHomeBeats(load as any);
    expect(b.cuisine.dishes.map((d: any) => d.id)).toEqual([...CUISINE_DISH_IDS]);
    expect(b.cuisine.drinks.map((d: any) => d.id)).toEqual([...DRINK_IDS]);
    expect(b.cuisine.dessert.id).toBe(DESSERT_ID);
    expect(b.rooms.map((r: any) => r.id)).toEqual(['soho', 'covent-garden']);
    expect(b.dubai.id).toBe('dubai');
    expect(b.book.groupNote).toBe(load.onlineSummary(await load.getBranches()));
  });
});
