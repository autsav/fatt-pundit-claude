// Pure map from scroll progress (0..1) to what the voyage globe shows.
import { geoDistance, geoInterpolate } from 'd3-geo';

export type StopId = 'guangdong' | 'calcutta' | 'london' | 'dubai';
export type Item = 'wok' | 'cleaver' | 'recipes' | 'green-chilli' | 'onion' | 'coriander' | 'garam-masala';
type LL = [number, number];

export interface JourneyState {
  phase: 'intro' | 'hold' | 'sail' | 'outro';
  stop: StopId | null;
  leg: 0 | 1 | 2 | null;
  f: number; // 0..1 within the current segment
  camera: { lon: number; lat: number; zoom: 'near' | 'mid' | 'far' | 'whole'; z: number };
  ship: LL | null;
  year: string;
  gathered: Item[];
  dish: boolean;
  book: boolean;
  boarding: boolean;
  scene: string | null;
}

export const SEGS = {
  intro: [0, 0.05],
  guangdong: [0.05, 0.19],
  sail0: [0.19, 0.26],
  calcutta: [0.26, 0.42],
  sail1: [0.42, 0.55],
  london: [0.55, 0.69],
  sail2: [0.69, 0.77],
  dubai: [0.77, 0.91],
  outro: [0.91, 1],
} as const;

const STOPS: StopId[] = ['guangdong', 'calcutta', 'london', 'dubai'];
// Items drop into the bundle at these fractions of their stop's hold.
const GATHER: Record<'guangdong' | 'calcutta', [Item, number][]> = {
  guangdong: [['wok', 0.1], ['cleaver', 0.25], ['recipes', 0.4]],
  calcutta: [['green-chilli', 0.15], ['onion', 0.3], ['coriander', 0.45], ['garam-masala', 0.6]],
};
const GUANGDONG_ITEMS: Item[] = ['wok', 'cleaver', 'recipes'];
const ALL_ITEMS: Item[] = [...GUANGDONG_ITEMS, 'green-chilli', 'onion', 'coriander', 'garam-masala'];

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t: number) => t * t * (3 - 2 * t);

// Point at fraction t of a lane, by great-circle distance.
function along(lane: LL[], t: number): LL {
  const d = lane.slice(1).map((p, i) => geoDistance(lane[i], p));
  let want = clamp(t) * d.reduce((a, b) => a + b, 0);
  for (let i = 0; i < d.length; i++) {
    if (want <= d[i] || i === d.length - 1) return geoInterpolate(lane[i], lane[i + 1])(d[i] ? clamp(want / d[i]) : 0) as LL;
    want -= d[i];
  }
  return lane[0];
}

const zoomOf = (z: number): 'near' | 'mid' | 'far' => (z > 0.7 ? 'near' : z > 0.4 ? 'mid' : 'far');

export function journey(p: number, legs: LL[][]): JourneyState {
  p = clamp(p);
  const ports: LL[] = [legs[0][0], legs[0].at(-1)!, legs[1].at(-1)!, legs[2].at(-1)!];
  const base = { leg: null, ship: null, dish: false, book: false, boarding: false, scene: null } as const;
  const seg = (k: keyof typeof SEGS) => {
    const [a, b] = SEGS[k];
    return clamp((p - a) / (b - a));
  };
  const inSeg = (k: keyof typeof SEGS) => p >= SEGS[k][0] && p < SEGS[k][1];

  if (inSeg('intro')) {
    const f = seg('intro');
    const [lon, lat] = ports[0];
    return { ...base, phase: 'intro', stop: null, f, camera: { lon, lat, zoom: 'far', z: 0.3 + 0.7 * ease(f) }, year: 'Setting sail', gathered: [] };
  }

  for (let i = 0; i < 4; i++) {
    const id = STOPS[i];
    if (!inSeg(id)) continue;
    const f = seg(id);
    const [lon, lat] = ports[i];
    const first = i === 0 ? GATHER.guangdong : GATHER.calcutta;
    const gathered: Item[] =
      i === 0 || i === 1 ? [...(i === 1 ? GUANGDONG_ITEMS : []), ...first.filter(([, t]) => f >= t).map(([it]) => it)] : ALL_ITEMS;
    const year = ['Setting sail', f < 0.5 ? '1770s' : 'Early 1900s', f < 0.5 ? '2019' : '2021', 'Opening soon'][i];
    const scene = ['packing', f < 0.5 ? 'spice' : 'wok', f < 0.5 ? 'soho' : 'covent-garden', 'dubai'][i];
    return {
      ...base, phase: 'hold', stop: id, f, camera: { lon, lat, zoom: 'near', z: 1 }, year, gathered, scene,
      // From London on the bundle is the dish (Dubai gathers nothing new).
      dish: (i === 2 && f >= 0.2) || i === 3, book: (i === 2 && f >= 0.2) || i === 3, boarding: i === 3,
    };
  }

  for (const [i, k] of (['sail0', 'sail1', 'sail2'] as const).entries()) {
    if (!inSeg(k)) continue;
    const f = seg(k);
    const ship = along(legs[i], ease(f));
    const z = 1 - 0.8 * Math.sin(Math.PI * f); // dips to 0.2 mid-sail, 1 at both ports
    return {
      ...base, phase: 'sail', stop: null, leg: i as 0 | 1 | 2, f, ship, camera: { lon: ship[0], lat: ship[1], zoom: zoomOf(z), z },
      year: ['Setting sail', 'Early 1900s', '2021'][i], gathered: i === 0 ? GUANGDONG_ITEMS : ALL_ITEMS, dish: i === 2, book: i === 2,
    };
  }

  const f = seg('outro');
  const [lon, lat] = ports[3];
  return {
    ...base, phase: 'outro', stop: null, f, camera: { lon: lon + (60 - lon) * ease(f), lat: lat + (25 - lat) * ease(f), zoom: 'whole', z: 1 - ease(f) },
    year: 'Today', gathered: ALL_ITEMS, scene: 'table', dish: true, book: true,
  };
}
