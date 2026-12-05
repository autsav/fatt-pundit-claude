import { describe, it, expect } from 'vitest';
import branchesJson from '../../src/data/branches.json';
import dishesJson from '../../src/data/dishes.json';
import heroVideo from '../../src/data/hero-video.json';
import { getHomeBeats, heroLine, heroVideoLabel, roomsIntro, CUISINE_DISH_IDS, DRINK_IDS, DESSERT_ID } from '../../src/lib/home3d/beats';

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

  // Branch facts come from the data, never typed into the copy (Task 4 review).
  const room = (shortName: string, city = 'London') => ({ shortName, address: { city } }) as any;
  it('hero line says what it is and names every London room', () => {
    expect(heroLine([room('Soho'), room('Covent Garden')])).toBe('Indo-Chinese restaurant · Soho & Covent Garden');
    expect(heroLine([room('A'), room('B'), room('C')])).toBe('Indo-Chinese restaurant · A, B & C');
    expect(heroLine([room('A')])).toBe('Indo-Chinese restaurant · A');
  });
  it('rooms intro counts the rooms and names the city', () => {
    expect(roomsIntro([room('Soho'), room('Covent Garden')], room('Dubai', 'Dubai'))).toBe('Two rooms in London. Dubai is next.');
    expect(roomsIntro([room('A'), room('B'), room('C')], room('Doha'))).toBe('Three rooms in London. Doha is next.');
    expect(roomsIntro([room('A', 'Leeds')], room('Doha'))).toBe('One room in Leeds. Doha is next.');
  });
  it('labels the hero video with its dishes from dishes.json, in edit order', () => {
    const name = (id: string) => (dishesJson as any[]).find((d) => d.id === id)!.name;
    expect(heroVideoLabel(heroVideo, name)).toBe(
      'Silent film of dishes: Crackling spinach; Lamb chops, black bean dust; Bombay chilly prawns; Szechuan honey duck; Shredded chilly venison; Crunchy pepper crab; Malabar monkfish curry; Rabbit wontons; Sticky sesame vegetables; a shared table; Snowflake Gelato sizzling brownie.',
    );
    for (const c of heroVideo.clips) {
      if ('dishId' in c) expect((dishesJson as any[]).some((d) => d.id === c.dishId), c.id).toBe(true);
      else expect(c.label, c.id).toBeTruthy();
    }
    expect(() => heroVideoLabel({ clips: [], edit: { order: ['99-new'] } }, name)).toThrow(/99-new/);
  });
});
