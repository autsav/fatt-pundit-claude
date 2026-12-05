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

// What each hero-video clip shows (ids in src/data/hero-video.json). A clip without words here fails the build,
// so the video's label always matches the edit.
const CLIP_WORDS: Record<string, string> = {
  '01-momo': 'momos',
  '02-prawns': 'chilli prawns',
  '03-noodles': 'Hakka noodles',
  '04-lamb': 'lamb chops over the fire',
  '05-manchurian': 'Manchurian chicken',
  '06-brownie': 'a sizzling brownie',
  '07-guava-sour': 'guava chilli sour',
  '08-chai': 'saffron chai',
};

/** The hero video's aria-label: its clips in edit order. */
export const heroVideoLabel = (edit: { order: string[] }) => {
  const words = edit.order.map((id) => {
    const w = CLIP_WORDS[id];
    if (!w) throw new Error(`hero video clip ${id} has no words in CLIP_WORDS (src/lib/home3d/beats.ts)`);
    return w;
  });
  const s = list(words);
  return `Silent video: ${s[0].toUpperCase()}${s.slice(1)}`;
};
