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

// Branch facts in the copy come from branches.json (Task 4 review): add a room and the words follow.
const list = (names: string[]) => new Intl.ListFormat('en-GB', { type: 'conjunction' }).format(names);
const COUNT = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'];
type Named = Pick<Branch, 'shortName'> & { address: Pick<Branch['address'], 'city'> };

/** The hero band's one line (design REVISION 2 point 5; house term per docs/CLIENT-INPUTS.md #22, as used site-wide). */
export const heroLine = (rooms: Named[]) => {
  const n = rooms.map((r) => r.shortName);
  return `Indo-Chinese restaurant · ${n.length > 1 ? `${n.slice(0, -1).join(', ')} & ${n[n.length - 1]}` : n[0]}`;
};

export const roomsIntro = (rooms: Named[], next: Named) =>
  `${COUNT[rooms.length] ?? rooms.length} ${rooms.length === 1 ? 'room' : 'rooms'} in ${list([...new Set(rooms.map((r) => r.address.city))])}. ${next.shortName} is next.`;

/**
 * The hero video's aria-label: what each clip shows, in edit order, named from dishes.json (each clip's dishId in
 * src/data/hero-video.json; scripts/validate-data.mjs fails the build on an unknown id). `name` looks a dish up.
 * Semicolons, because some names hold a comma ("Lamb chops, black bean dust").
 */
/** A clip names its dish (dishes.json), or carries its own `label` when it shows no one dish (a shared table). */
export const heroVideoLabel = (video: { clips: { id: string; dishId?: string; label?: string }[]; edit: { order: string[] } }, name: (dishId: string) => string) =>
  `Silent film of dishes: ${video.edit.order
    .map((id) => {
      const c = video.clips.find((x) => x.id === id);
      if (!c) throw new Error(`hero video: clip ${id} in edit.order is not in clips (src/data/hero-video.json)`);
      return c.dishId ? name(c.dishId) : (c.label ?? c.id);
    })
    .join('; ')}.`;
