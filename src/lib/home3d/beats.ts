import type { Branch, Dish } from '../site-data';

export const CUISINE_DISH_IDS = ['hakka-chilly-paneer-lettuce-cups', 'momo-kid-goat', 'bombay-chilly-prawns'] as const;
export const DRINK_IDS = ['guava-chilli-sour', 'white-tiger', 'hakka-garden', 'the-scholar-and-the-priest'] as const;
// The brownie dish entry is named after its gelato; photo is sizzling-brownie.jpg.
export const DESSERT_ID = 'snowflake-gelato-sizzling-brownie';

export type HomeBeats = {
  cuisine: { dishes: Dish[]; drinks: Dish[]; dessert: Dish };
  rooms: Branch[];
  dubai: Branch;
  book: { groupNote: string };
};

export type BeatLoaders = {
  dish: (id: string) => Promise<Dish>;
  getBranches: () => Promise<Branch[]>;
  onlineSummary: (branches: Branch[]) => string;
};

// site-data imports astro:content, so load it lazily: unit tests inject loaders instead.
const siteData = async (): Promise<BeatLoaders> => {
  const m = await import('../site-data');
  return { dish: m.dish, getBranches: m.getBranches, onlineSummary: m.onlineSummary };
};

export async function getHomeBeats(load?: BeatLoaders): Promise<HomeBeats> {
  const l = load ?? (await siteData());
  const branches = await l.getBranches();
  const [dishes, drinks, dessert] = await Promise.all([
    Promise.all(CUISINE_DISH_IDS.map(l.dish)),
    Promise.all(DRINK_IDS.map(l.dish)),
    l.dish(DESSERT_ID),
  ]);
  const dubai = branches.find((b) => b.id === 'dubai');
  if (!dubai) throw new Error('branch dubai missing from src/data/branches.json');
  return {
    cuisine: { dishes, drinks, dessert },
    rooms: branches.filter((b) => b.id === 'soho' || b.id === 'covent-garden'),
    dubai,
    book: { groupNote: l.onlineSummary(branches) },
  };
}
