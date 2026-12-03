// Builds the world map for the voyage's second leg (Kolkata → London, and the Dubai branch).
// Run once (or when routes change): node scripts/build-world-map.mjs
// Outputs:
//   src/assets/images/brand/world-land.svg  — coastlines drawn in brand ink on paper (Natural Earth 1:50m, public domain)
//   src/assets/images/brand/voyage-sea.svg  — the same coast as a night chart (ink sea, gold engraved ripples, sand land)
//   src/data/world-route.json               — projected route paths + city points, same pixel box as the menu map
//   public/globe/land-50m|110m.json, still-*.svg and src/data/globe-route.json — the home voyage's turning globe (lon/lat)
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { geoArea, geoGraticule, geoIdentity, geoMercator, geoOrthographic, geoPath, geoStream } from 'd3-geo';
import { line, curveCatmullRom } from 'd3-shape';
import { feature } from 'topojson-client';

const W = 1295; // same box as the menu map, so the two layers swap cleanly
const H = 1320;

const topo = JSON.parse(readFileSync(new URL('../node_modules/world-atlas/land-50m.json', import.meta.url), 'utf8'));
const land = feature(topo, topo.objects.land);

// Frame: Atlantic edge of Europe to the South China Sea.
const frame = { type: 'MultiPoint', coordinates: [[-14, 60], [124, 60], [124, -6], [-14, -6]] };
const projection = geoMercator().fitExtent([[40, 150], [W - 40, H - 150]], frame);
projection.clipExtent([[0, 0], [W, H]]);
const path = geoPath(projection).digits(1);

const P = (lon, lat) => projection([lon, lat]).map((v) => Math.round(v * 10) / 10);
const curve = line().curve(curveCatmullRom.alpha(0.5)).digits(1);
const route = (pts) => curve(pts.map(([lon, lat]) => P(lon, lat)));

const points = {
  canton: P(113.26, 23.13),
  kolkata: P(88.36, 22.57),
  london: P(-0.13, 51.51),
  dubai: P(55.27, 25.2),
};

// Sea lanes (lon, lat), hand-placed so the line stays on water.
const leg1 = [[113.26, 23.13], [113.5, 21.2], [111, 17], [108.8, 11], [105.5, 4], [104.2, 1.3], [101, 2.6], [98.2, 6.5], [94.5, 13], [90.5, 19.5], [88.36, 22.57]];
const leg2 = [
  [88.36, 22.57], [88.2, 19], [84, 12], [81.4, 6.4], [79, 5.4], [74, 8.5], [66, 12.8], [56, 13.6], [48, 12.3], [43.4, 12.6],
  [40.2, 16.5], [37.4, 21.5], [34.4, 27.2], [32.6, 29.9], [32.3, 31.3], [27, 33.6], [19, 34.6], [12, 37.4], [7, 37.9],
  [0, 36.8], [-5.6, 35.95], [-9.6, 37.4], [-9.8, 42.5], [-7.5, 45.8], [-6.2, 48.4], [-3, 49.9], [0.6, 50.6], [1.6, 51.2], [0.6, 51.48], [-0.13, 51.51],
];
const dubai = [[64, 14.2], [61.2, 21.4], [59.2, 24.6], [57, 26.1], [55.9, 25.9], [55.27, 25.2]];
// London to Dubai for the Dubai page: leg 2 sailed backwards to the Arabian Sea, then the Gulf.
const toDubai = [...leg2.slice(6).reverse(), ...dubai];

const landPath = geoPath(projection).digits(0)(land);

// Drawn like the menu map (guidelines p.24): white paper, ink coastline with engraved
// ripple lines on the sea side. Wide-to-narrow strokes, then the land itself on top.
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<defs><path id="l" d="${landPath}" stroke-linejoin="round"/></defs>
<rect width="${W}" height="${H}" fill="#ffffff"/>
<use href="#l" fill="none" stroke="#2c2925" stroke-width="15"/>
<use href="#l" fill="none" stroke="#ffffff" stroke-width="12.4"/>
<use href="#l" fill="none" stroke="#2c2925" stroke-width="8"/>
<use href="#l" fill="none" stroke="#ffffff" stroke-width="6.2"/>
<use href="#l" fill="#ffffff" stroke="#2c2925" stroke-width="2.6"/>
</svg>
`;
writeFileSync(new URL('../src/assets/images/brand/world-land.svg', import.meta.url), svg);

// Night chart for the home voyage: ink sea, gold graticule, gold ripple lines echoing the
// coast (the menu map's engraving, inverted), sand land with an ink coastline.
// The chart reaches past the route box on every side, so the camera never sees its edge.
const SEA = { x: -420, y: -160, w: W + 840, h: H + 320 };
projection.clipExtent([[SEA.x, SEA.y], [SEA.x + SEA.w, SEA.y + SEA.h]]);
const seaLand = geoPath(projection).digits(0)(land);
const grat = geoPath(projection).digits(0)(geoGraticule().step([10, 10])());
projection.clipExtent([[0, 0], [W, H]]);
const ripples = [40, 26, 14]
  .map((w, i) => `<use href="#l" fill="none" stroke="#cba052" stroke-opacity="${(0.34 - i * 0.07).toFixed(2)}" stroke-width="${w}"/>\n<use href="#l" fill="none" stroke="#2c2925" stroke-width="${w - 2}"/>`)
  .join('\n');
const sea = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${SEA.x} ${SEA.y} ${SEA.w} ${SEA.h}" width="${SEA.w}" height="${SEA.h}">
<defs><path id="l" d="${seaLand}" stroke-linejoin="round"/></defs>
<rect x="${SEA.x}" y="${SEA.y}" width="${SEA.w}" height="${SEA.h}" fill="#2c2925"/>
<path d="${grat}" fill="none" stroke="#cba052" stroke-opacity="0.16" stroke-width="1.2" stroke-dasharray="2 6"/>
${ripples}
<use href="#l" fill="#dac7b5" stroke="#cba052" stroke-width="7"/>
<use href="#l" fill="#dac7b5" stroke="#2c2925" stroke-width="2.4"/>
</svg>
`;
writeFileSync(new URL('../src/assets/images/brand/voyage-sea.svg', import.meta.url), sea);
writeFileSync(
  new URL('../src/data/world-route.json', import.meta.url),
  JSON.stringify(
    {
      w: W,
      h: H,
      points,
      // Where the brand's gold mountain drawings sit on this map.
      mountains: { himalaya: P(84, 31), alps: P(9, 46.5), caucasus: P(45, 41.5) },
      compass: P(-4, 2),
      sea: SEA,
      leg1: route(leg1),
      leg2: route(leg2),
      dubai: route(dubai),
      toDubai: route(toDubai),
    },
    null,
    2,
  ) + '\n',
);
console.log(`world-land.svg ${(svg.length / 1024).toFixed(0)} KB · points`, points);

// ---- Home voyage globe: lon/lat land, legs, and four still frames -------------------------------
const GLOBE = new URL('../public/globe/', import.meta.url);
mkdirSync(GLOBE, { recursive: true });
const r2 = (v, d) => Math.round(v * 10 ** d) / 10 ** d;

// Clip lon/lat polygons to a box (planar, via an identity projection) and round the coordinates.
function clipLand(fc, [x0, y0, x1, y1], d) {
  const polys = [];
  let ring, poly;
  const sink = {
    point: (x, y) => { const p = [r2(x, d), r2(-y, d)]; const q = ring.at(-1); if (!q || q[0] !== p[0] || q[1] !== p[1]) ring.push(p); },
    lineStart: () => { ring = []; },
    lineEnd: () => { if (ring.length > 3) poly.push(ring.concat([ring[0]])); },
    polygonStart: () => { poly = []; },
    // The planar clip can leave a degenerate sliver along a box edge (one ran -30..140 at lat -16.5) wound the
    // wrong way for d3's spherical rule, which fills the whole globe: drop anything bigger than a hemisphere.
    polygonEnd: () => { if (poly.length && geoArea({ type: 'Polygon', coordinates: poly }) <= 2 * Math.PI) polys.push(poly); },
    sphere: () => {},
  };
  // d3 rings are open (no repeated end); closed above. Outer ring first, holes after.
  const clip = geoIdentity().reflectY(true).clipExtent([[x0, -y1], [x1, -y0]]).stream(sink);
  for (const f of fc.features) geoStream(f, clip);
  return { type: 'FeatureCollection', features: [{ type: 'Feature', properties: {}, geometry: { type: 'MultiPolygon', coordinates: polys } }] };
}
function wholeLand(fc, d) {
  const walk = (c) => (typeof c[0] === 'number' ? [r2(c[0], d), r2(c[1], d)] : c.map(walk));
  return { type: 'FeatureCollection', features: fc.features.map((f) => ({ type: 'Feature', properties: {}, geometry: { type: f.geometry.type, coordinates: walk(f.geometry.coordinates) } })) };
}
const asFC = (f) => (f.type === 'FeatureCollection' ? f : { type: 'FeatureCollection', features: [f] });
const topo110 = JSON.parse(readFileSync(new URL('../node_modules/world-atlas/land-110m.json', import.meta.url), 'utf8'));
const land110 = asFC(feature(topo110, topo110.objects.land));
writeFileSync(new URL('land-50.json', GLOBE), JSON.stringify(clipLand(asFC(land), [-30, -20, 140, 70], 2)));
writeFileSync(new URL('land-110.json', GLOBE), JSON.stringify(wholeLand(land110, 1)));

const ports = { guangdong: leg1[0], calcutta: leg1.at(-1), london: leg2.at(-1), dubai: toDubai.at(-1) };
const cities = [
  [113.26, 23.13], [114.17, 22.32], [121.47, 31.23], [116.4, 39.9], [126.98, 37.57], [139.69, 35.69], [135.5, 34.69], [121.56, 25.03],
  [106.7, 10.78], [100.5, 13.75], [103.82, 1.35], [106.85, -6.2], [101.69, 3.14], [96.15, 16.87],
  [88.36, 22.57], [77.21, 28.61], [72.88, 19.08], [77.59, 12.97], [80.27, 13.08], [90.41, 23.81], [67.0, 24.86], [74.34, 31.52],
  [51.39, 35.69], [55.27, 25.2], [46.68, 24.71], [44.37, 33.31], [28.98, 41.01], [31.24, 30.04], [36.82, -1.29],
  [-0.13, 51.51], [2.35, 48.86], [13.4, 52.52], [12.5, 41.9], [-3.7, 40.42], [37.62, 55.75], [30.5, 50.45],
];
// Faint historic trade lanes (lon, lat); drawn behind the voyage.
const lanes = [
  // Calicut to the Horn of Africa and down to Mombasa
  [[75.8, 11.25], [68, 12], [58, 9], [51, 11.8], [47, 6], [43, 0], [39.7, -4.05]],
  // Malacca round Ceylon to Hormuz
  [[102.2, 2.2], [96, 5.5], [88, 6.5], [80, 5.8], [74, 10], [66, 18], [60, 23.5], [56.3, 26.5]],
  // The Cape route: Lisbon to Goa
  [[-9.2, 38.6], [-17, 28], [-17, 12], [-10, 0], [3, -22], [18, -35.5], [33, -29], [45, -18], [60, -5], [73.8, 15.5]],
];
writeFileSync(
  new URL('../src/data/globe-route.json', import.meta.url),
  JSON.stringify({ legs: [leg1, leg2, toDubai], ports, cities, lanes }) + '\n',
);

// Still frames: an orthographic globe centred on each stop, flat palette fills, route drawn to the stop.
{
  const SZ = 480;
  const upTo = { guangdong: [], calcutta: [leg1], london: [leg1, leg2], dubai: [leg1, leg2, toDubai] };
  for (const [id, [lon, lat]] of Object.entries(ports)) {
    const proj = geoOrthographic().rotate([-lon, -lat]).translate([SZ / 2, SZ / 2]).scale(SZ * 0.46).clipAngle(90);
    const g = geoPath(proj).digits(0);
    const routeD = upTo[id].map((l) => g({ type: 'LineString', coordinates: l })).filter(Boolean).join('');
    const [px, py] = proj([lon, lat]);
    const still = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SZ} ${SZ}" width="${SZ}" height="${SZ}">
<rect width="${SZ}" height="${SZ}" fill="#1a1714"/>
<path d="${g({ type: 'Sphere' })}" fill="#465460"/>
<path d="${g(geoGraticule().step([30, 30])())}" fill="none" stroke="#cba052" stroke-opacity="0.25" stroke-width="1"/>
<path d="${g(land110)}" fill="#dac7b5" stroke="#cba052" stroke-width="1"/>
${routeD ? `<path d="${routeD}" fill="none" stroke="#93321b" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>\n` : ''}<path d="${g({ type: 'Sphere' })}" fill="none" stroke="#cba052" stroke-width="2"/>
<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="11" fill="#1a1714" stroke="#cba052" stroke-width="3"/>
<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="4" fill="#cba052"/>
</svg>
`;
    writeFileSync(new URL(`still-${id}.svg`, GLOBE), still);
  }
}
console.log('globe data written');

// The site shows the sea as a picture (an SVG this detailed re-rasterises on
// every camera zoom). Master PNG at 3200 px; Astro makes the AVIF from it.
{
  const { default: sharp } = await import('sharp');
  const out = new URL('../src/assets/images/brand/voyage-sea.png', import.meta.url);
  await sharp(Buffer.from(sea), { density: (72 * 3200) / SEA.w }).resize(3200).png({ compressionLevel: 9 }).toFile(out.pathname);
  console.log('voyage-sea.png written');
}
