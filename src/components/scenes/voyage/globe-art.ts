// Static art for the globe: cloud bands, stars and the gold landmark line drawings. Pure data, built once.
import { geoArea } from 'd3-geo';
import type { GeoJSON } from './globe';

type LL = [number, number];

/** A flat ellipse, wound clockwise (d3's rule for "the inside"; the other way it fills the whole sphere). */
const ellipse = ([lon, lat, w, h]: number[]): LL[][] => {
  const r: LL[] = [];
  for (let k = 0; k < 24; k++) {
    const a = -(k / 24) * Math.PI * 2; // east, then south: clockwise with north up
    r.push([lon + Math.cos(a) * w, lat + Math.sin(a) * h]);
  }
  return [[...r, r[0]]];
};
// Cloud bands [lon, lat, half-width, half-height in degrees], built once; they drift east by turning their
// own projection, so the polygons are never rebuilt. The hemisphere guard drops any ring wound wrong.
export const CLOUDS = {
  type: 'MultiPolygon',
  coordinates: [[110, 31, 22, 3.2], [72, 13, 16, 2.4], [38, 44, 24, 3.6], [-8, 56, 20, 3.2], [18, 26, 14, 2.4], [132, 9, 18, 2.8], [-42, 36, 20, 2.8], [162, 46, 22, 3.6], [86, -11, 20, 3]]
    .map(ellipse)
    .filter((p) => geoArea({ type: 'Polygon', coordinates: p } as GeoJSON) <= 2 * Math.PI),
} as GeoJSON;
// Sparse stars [x, y in 0..1, size px], seeded so they never jump between loads.
export const STARS = (() => {
  let n = 7;
  const r = () => ((n = (n * 16807) % 2147483647) - 1) / 2147483646;
  return Array.from({ length: 90 }, () => [r(), r(), r() < 0.15 ? 2 : 1]);
})();
// Gold line landmarks, polylines in a box 1 high, right edge at x = 0 (they stand left of the port).
export const LANDMARKS: LL[][][] = [
  (() => { // a pagoda over the harbour
    const cx = -0.45;
    const tiers: LL[] = [[-0.82, 0.14], [-0.6, 0.24], [-0.38, 0.34]];
    const p: LL[][] = [[[cx, -1], [cx, -0.82]], [[-0.95, 0], [0.05, 0]], [[-0.85, 0.1], [-0.65, 0.1]], [[-0.3, 0.1], [-0.1, 0.1]]];
    tiers.forEach(([y, h], i) => {
      const bot = i < 2 ? tiers[i + 1][0] : 0;
      p.push([[cx - h - 0.06, y + 0.05], [cx - h, y], [cx + h, y], [cx + h + 0.06, y + 0.05]], [[cx - h * 0.6, y], [cx - h * 0.6, bot]], [[cx + h * 0.6, y], [cx + h * 0.6, bot]]);
    });
    return p;
  })(),
  [ // Howrah Bridge: a cantilever truss over the river
    [[-1.8, -0.2], [0, -0.2]], [[-1.8, 0], [0, 0]],
    [[-1.8, -0.2], [-1.34, -0.72], [-0.9, -0.42], [-0.46, -0.72], [0, -0.2]],
    [[-1.34, 0], [-1.34, -0.72]], [[-0.46, 0], [-0.46, -0.72]],
    [[-1.56, -0.2], [-1.34, -0.46]], [[-1.12, -0.2], [-1.34, -0.46]], [[-0.68, -0.2], [-0.46, -0.46]], [[-0.24, -0.2], [-0.46, -0.46]], [[-0.9, -0.2], [-0.9, -0.42]],
  ],
  [ // Big Ben (the clock face a diamond: circles are only status dots)
    [[-0.32, 0], [-0.32, -0.6], [-0.08, -0.6], [-0.08, 0]], [[-0.32, -0.3], [-0.08, -0.3]],
    [[-0.36, -0.6], [-0.36, -0.77], [-0.04, -0.77], [-0.04, -0.6]], [[-0.2, -0.63], [-0.27, -0.685], [-0.2, -0.74], [-0.13, -0.685], [-0.2, -0.63]],
    [[-0.36, -0.77], [-0.2, -1], [-0.04, -0.77]], [[-0.45, 0], [0.05, 0]],
  ],
  [ // Burj Khalifa: stepped to a needle
    [[-0.3, 0], [-0.3, -0.3], [-0.24, -0.3], [-0.24, -0.55], [-0.19, -0.55], [-0.19, -0.76], [-0.16, -0.76], [-0.15, -1.05]],
    [[0, 0], [0, -0.3], [-0.06, -0.3], [-0.06, -0.55], [-0.11, -0.55], [-0.11, -0.76], [-0.14, -0.76], [-0.15, -1.05]],
    [[-0.15, 0], [-0.15, -0.76]], [[-0.42, 0], [0.12, 0]],
  ],
];
