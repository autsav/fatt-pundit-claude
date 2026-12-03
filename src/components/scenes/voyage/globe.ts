// The voyage's turning globe: one canvas, an orthographic d3-geo projection, redrawn from a JourneyState
// each frame. Flat poster colour from the site tokens: no blur, glow, gradient or haze.
import { geoArea, geoCircle, geoDistance, geoGraticule10, geoOrthographic, geoPath, type GeoObject } from 'd3-geo';
import type { JourneyState, StopId } from '@/lib/journey';

type LL = [number, number];
export type GeoJSON = GeoObject;
export interface GlobeRoute { legs: LL[][]; ports: Record<StopId, LL>; cities: LL[]; lanes: LL[][] }
/** `land50` may be null at first: the caller sets it on this same object once it has loaded. */
export interface GlobeData { land110: GeoJSON; land50: GeoJSON | null; route: GlobeRoute; shipImg: HTMLImageElement | null }
export interface Globe {
  draw(s: JourneyState, now: number): void;
  /** Turn the view by a user drag (degrees); held until `release()`, then eases back to the story. */
  spin(dLon: number, dLat: number): void;
  release(): void;
  resize(): void;
  destroy(): void;
  /** A port in CSS px from the canvas's top-left; null while it is on the far side. */
  portScreen(stop: StopId): [number, number] | null;
}

const STOPS: StopId[] = ['guangdong', 'calcutta', 'london', 'dubai'];
const NAMES = ['Guangdong', 'Calcutta', 'London', 'Dubai'];
const SPHERE = { type: 'Sphere' };
const GRATICULE = geoGraticule10();
// land-50.json is clipped to this lon/lat box (scripts/build-world-map.mjs); inset half a degree so the cut
// edges (and the coast stroke along them) fall outside, and 110m fills the rest.
const BOX = (() => {
  const [x0, y0, x1, y1] = [-29.5, -19.5, 139.5, 69.5];
  const ring: LL[] = [];
  for (let y = y0; y < y1; y += 2) ring.push([x0, y]); // parallels are not great circles: walk every edge in steps
  for (let x = x0; x < x1; x += 2) ring.push([x, y1]);
  for (let y = y1; y > y0; y -= 2) ring.push([x1, y]);
  for (let x = x1; x > x0; x -= 2) ring.push([x, y0]);
  ring.push([x0, y0]);
  return { type: 'Polygon', coordinates: [ring] }; // clockwise: d3's rule for "the inside"
})();
const SHIP_R = 20; // half the plate's side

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
const CLOUDS = {
  type: 'MultiPolygon',
  coordinates: [[110, 31, 22, 3.2], [72, 13, 16, 2.4], [38, 44, 24, 3.6], [-8, 56, 20, 3.2], [18, 26, 14, 2.4], [132, 9, 18, 2.8], [-42, 36, 20, 2.8], [162, 46, 22, 3.6], [86, -11, 20, 3]]
    .map(ellipse)
    .filter((p) => geoArea({ type: 'Polygon', coordinates: p } as GeoJSON) <= 2 * Math.PI),
} as GeoJSON;
const CLOUD_SPEED = 0.5; // degrees east per second
// The night hemisphere, centred on the anti-sun at 180 deg; drawn turned by the sun's longitude.
const NIGHT = geoCircle().center([180, 0]).radius(90).precision(2)() as GeoJSON;
// Sun longitude at each beat (intro, Guangdong, sail, Calcutta, sail, London, sail, Dubai, outro, end):
// sweeping west, placed so dusk falls just east of each port while the camera is there.
const SUN = [70, 45, 30, 20, -20, -70, -95, -115, -140, -170];
// Sparse stars [x, y in 0..1, size px], seeded so they never jump between loads.
const STARS = (() => {
  let n = 7;
  const r = () => ((n = (n * 16807) % 2147483647) - 1) / 2147483646;
  return Array.from({ length: 90 }, () => [r(), r(), r() < 0.15 ? 2 : 1]);
})();
// Gold line landmarks, polylines in a box 1 high, right edge at x = 0 (they stand left of the port).
const LANDMARKS: LL[][][] = [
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

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const wrap = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180;

/** Where `at` sits on a lane: the vertices before it, then `at` (the line sailed so far). */
function sailed(lane: LL[], at: LL): { line: LL[]; next: LL } {
  let best = 0;
  let err = Infinity;
  for (let i = 0; i < lane.length - 1; i++) {
    const e = geoDistance(lane[i], at) + geoDistance(at, lane[i + 1]) - geoDistance(lane[i], lane[i + 1]);
    if (e < err) [err, best] = [e, i];
  }
  return { line: [...lane.slice(0, best + 1), at], next: lane[best + 1] };
}

/**
 * Land ready to draw, once per file: rings thinned to a vertex every `step` degrees (50m has ~21k points; at
 * 0.16 deg it keeps ~11k, under 3 px apart close in on desktop; phones thin to the same px spacing), and any
 * polygon bigger than a hemisphere dropped: thinning can fold a tiny ring the wrong way, and a ring wound
 * the wrong way fills the whole sphere (the data itself is clean: scripts/build-world-map.mjs checks too).
 */
function tidy(g: GeoJSON, step = 0): GeoJSON {
  type Poly = LL[][];
  const thin = (r: LL[]) => {
    const out = [r[0]];
    for (let i = 1; i < r.length - 1; i++) {
      const q = out[out.length - 1];
      if (Math.abs(r[i][0] - q[0]) + Math.abs(r[i][1] - q[1]) >= step) out.push(r[i]);
    }
    out.push(r[r.length - 1]);
    return out;
  };
  const fix = (p: Poly): Poly[] => {
    const [outer, ...holes] = p.map(thin);
    if (outer.length < 4) return [];
    const rings = [outer, ...holes.filter((r) => r.length >= 4)];
    return geoArea({ type: 'Polygon', coordinates: rings } as GeoJSON) <= 2 * Math.PI ? [rings] : [];
  };
  const fc = g as unknown as { features: { geometry: { type: string; coordinates: Poly | Poly[] } }[] };
  const polys = fc.features.flatMap(({ geometry: geo }) => (geo.type === 'MultiPolygon' ? (geo.coordinates as Poly[]) : geo.type === 'Polygon' ? [geo.coordinates as Poly] : []));
  return { type: 'MultiPolygon', coordinates: polys.flatMap(fix) } as GeoJSON;
}

export function createGlobe(canvas: HTMLCanvasElement, data: GlobeData, opts: { lowEnd: boolean }): Globe {
  const ctx = canvas.getContext('2d')!;
  const css = getComputedStyle(document.documentElement);
  const tok = (n: string) => css.getPropertyValue(`--${n}`).trim();
  const C = { sky: tok('color-ink-deep'), sea: tok('color-slate-deep'), sand: tok('color-sand'), gold: tok('color-gold'), route: tok('color-tiger-deep'), paper: tok('color-paper'), ink: tok('color-ink'), night: tok('color-night') };
  const font = tok('font-lora') || 'Georgia, serif';
  const proj = geoOrthographic().clipAngle(90).precision(opts.lowEnd ? 1 : 0.5);
  const path = geoPath(proj, ctx);
  // The coasts are dense already (a point every few px close in): skip adaptive resampling for them, the
  // costliest part of a close-up frame. Lanes, box and outline keep it (their edges run for degrees).
  const coastProj = geoOrthographic().clipAngle(90).precision(0);
  // Rings close with a lineTo to their start: Chrome's closePath copies the whole path so far, O(n^2) over
  // hundreds of rings (half a close-up frame). Same pixels: fill closes rings, round caps meet like a join.
  let sx = 0, sy = 0;
  const coast = geoPath(coastProj, { moveTo: (x: number, y: number) => ctx.moveTo((sx = x), (sy = y)), lineTo: (x: number, y: number) => ctx.lineTo(x, y), closePath: () => ctx.lineTo(sx, sy), arc: () => {} });
  // Turned copies for layers that move over the land: clouds drift east, the night follows the sun.
  const alt = geoOrthographic().clipAngle(90).precision(opts.lowEnd ? 1 : 0.5);
  const altPath = geoPath(alt, ctx);
  const { route } = data;
  const land110 = tidy(data.land110);
  let land50: GeoJSON | null = null;
  let seen50: GeoJSON | null = null;
  let step50 = 0;

  let W = 1, H = 1, dpr = 1, fx = 0, fy = 0, fit = 1;
  let hatch: CanvasPattern | string = C.sand;
  let cam: { lon: number; lat: number; z: number } | null = null;
  const user = [0, 0];
  let held = false;
  let last = 0;
  let frames = 0;
  let spinShown = '';
  let centre: LL = [0, 0];
  let tilt = 0;
  let face = 1;
  let layersShown = '';

  /** Sand with fine tiger-deep diagonals, one device pixel wide (the engraved-map feel). */
  const makeHatch = () => {
    const n = Math.round(6 * dpr);
    const c = document.createElement('canvas');
    c.width = c.height = n;
    const x = c.getContext('2d')!;
    x.fillStyle = C.sand;
    x.fillRect(0, 0, n, n);
    x.strokeStyle = C.route;
    x.globalAlpha = 0.24;
    x.lineWidth = dpr;
    x.beginPath();
    for (const o of [-n, 0, n]) { x.moveTo(o, n); x.lineTo(o + n, 0); }
    x.stroke();
    const p = ctx.createPattern(c, 'repeat');
    p?.setTransform(new DOMMatrix().scale(1 / dpr));
    return p ?? C.sand;
  };

  const resize = () => {
    const r = canvas.getBoundingClientRect();
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = Math.max(1, r.width);
    H = Math.max(1, r.height);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    // Desktop: the globe sits right of the postcard. Phones: it fills the top, above the postcard sheet.
    const desk = W >= 1024;
    const card = desk ? Math.min(460, W * 0.36) : 0;
    fx = desk ? card + (W - card) / 2 : W / 2;
    fy = desk ? H * 0.56 : H * 0.34;
    fit = desk ? Math.min(W - card, H) : Math.min(W, H * 0.6);
    hatch = makeHatch();
  };

  const land = (g: GeoJSON) => {
    ctx.beginPath();
    coast(g);
    ctx.fill();
    ctx.stroke();
  };

  const draw = (s: JourneyState, now: number) => {
    const dt = last ? Math.min(100, Math.max(0, now - last)) : 0;
    last = now;
    const k = 1 - Math.exp(-dt / 180);
    const t = s.camera;
    if (!cam) cam = { lon: t.lon, lat: t.lat, z: t.z };
    else {
      cam.lon += wrap(t.lon - cam.lon) * k;
      cam.lat += (t.lat - cam.lat) * k;
      cam.z += (t.z - cam.z) * k;
    }
    if (!held) {
      const d = Math.exp(-dt / 220);
      for (const i of [0, 1]) user[i] = Math.abs(user[i] * d) < 0.05 ? 0 : user[i] * d;
    }
    centre = [wrap(cam.lon + user[0]), clamp(cam.lat + user[1], -70, 70)];
    const R = fit * (0.42 + 0.8 * cam.z * cam.z);
    proj.translate([fx, fy]).scale(R).rotate([-centre[0], -centre[1], 0]);
    coastProj.translate([fx, fy]).scale(R).rotate([-centre[0], -centre[1], 0]);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.setLineDash([]);
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.globalAlpha = 1;
    ctx.fillStyle = C.sky;
    ctx.fillRect(0, 0, W, H);

    // Sparse gold stars, sliding a little against the turn (skipped once the globe covers the screen).
    const stars = Math.hypot(Math.max(fx, W - fx), Math.max(fy, H - fy)) > R;
    if (stars) {
      ctx.fillStyle = C.gold;
      for (const [x, y, z] of STARS) {
        ctx.globalAlpha = z > 1 ? 0.8 : 0.45;
        ctx.fillRect((((x * W - centre[0] * 0.8) % W) + W) % W, (((y * H + centre[1] * 0.8) % H) + H) % H, z, z);
      }
      ctx.globalAlpha = 1;
    }

    // Halo rings round the globe (off screen when close in).
    ctx.strokeStyle = C.gold;
    ctx.lineWidth = 1.2;
    for (const [m, a, dash] of [[1.05, 0.55, 0], [1.1, 0.3, 1], [1.18, 0.15, 1]]) {
      ctx.globalAlpha = a;
      ctx.setLineDash(dash ? [3, 7] : []);
      ctx.beginPath();
      ctx.arc(fx, fy, R * m, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
    ctx.fillStyle = C.sea;
    ctx.beginPath();
    path(SPHERE);
    ctx.fill();
    ctx.globalAlpha = 0.22;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    path(GRATICULE);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Land: 110m far out; close in, 50m inside its box and 110m round it.
    ctx.fillStyle = hatch;
    ctx.lineWidth = 1.2;
    // Desktop keeps 0.16 deg; smaller screens thin to a vertex every ~2.7 px at full zoom (~0.32 on a phone).
    const step = W >= 1024 ? 0.16 : Math.max(0.16, Math.round(270 / (1.22 * fit * (Math.PI / 180))) / 100);
    if (data.land50 !== seen50 || step !== step50) {
      [seen50, step50] = [data.land50, step];
      land50 = seen50 && tidy(seen50, step);
    }
    if (cam.z > 0.6 && land50) {
      ctx.save();
      ctx.beginPath();
      path(SPHERE);
      path(BOX);
      ctx.clip('evenodd');
      land(land110);
      ctx.restore();
      ctx.save();
      ctx.beginPath();
      path(BOX);
      ctx.clip();
      land(land50);
      ctx.restore();
    } else land(land110);

    // Faint historic lanes, then flat cloud bands drifting east, then the hard-edged night and its lights.
    ctx.strokeStyle = C.gold;
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 5]);
    ctx.beginPath();
    path({ type: 'MultiLineString', coordinates: route.lanes } as GeoJSON);
    ctx.stroke();
    ctx.setLineDash([]);
    const turn = (dLon: number) => alt.translate([fx, fy]).scale(R).rotate([dLon - centre[0], -centre[1], 0]);
    if (!opts.lowEnd) {
      turn(((now / 1000) * CLOUD_SPEED) % 360);
      ctx.globalAlpha = 0.24;
      ctx.fillStyle = C.paper;
      ctx.beginPath();
      altPath(CLOUDS);
      ctx.fill();
    }
    const beat = s.phase === 'intro' ? 0 : s.phase === 'hold' ? 1 + 2 * STOPS.indexOf(s.stop!) : s.phase === 'sail' ? 2 + 2 * s.leg! : 8;
    const sun = SUN[beat] + (SUN[beat + 1] - SUN[beat]) * clamp(s.f, 0, 1);
    turn(sun);
    ctx.globalAlpha = 0.45;
    ctx.fillStyle = C.night;
    ctx.beginPath();
    altPath(NIGHT);
    ctx.fill();
    ctx.globalAlpha = 1;
    const far = Math.PI / 2 - 0.02;
    if (!opts.lowEnd) {
      const anti: LL = [wrap(sun + 180), 0];
      ctx.fillStyle = C.gold;
      for (const c of route.cities) {
        if (geoDistance(c, anti) >= Math.PI / 2 || geoDistance(c, centre) >= far) continue;
        const q = proj(c)!;
        ctx.fillRect(q[0] - 1.5, q[1] - 1.5, 3, 3);
      }
    }
    ctx.strokeStyle = C.gold;
    ctx.lineWidth = 2;
    ctx.beginPath();
    path(SPHERE);
    ctx.stroke();

    // The route: the way ahead faint and dashed, the way sailed solid.
    const here = s.stop ? STOPS.indexOf(s.stop) : s.phase === 'outro' ? 3 : 0;
    const done = s.phase === 'sail' ? s.leg! : here; // legs fully behind the ship
    const part = s.phase === 'sail' && s.ship ? sailed(route.legs[s.leg!], s.ship) : null;
    ctx.setLineDash([4, 6]);
    ctx.strokeStyle = C.paper;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 1.5;
    for (let i = done; i < 3; i++) {
      ctx.beginPath();
      path({ type: 'LineString', coordinates: route.legs[i] } as GeoJSON);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = C.route;
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let i = 0; i < done; i++) path({ type: 'LineString', coordinates: route.legs[i] } as GeoJSON);
    if (part) path({ type: 'LineString', coordinates: part.line } as GeoJSON);
    ctx.stroke();

    // Ports: a roundel (tiger-deep once reached) and the name.
    ctx.font = `italic 500 ${W < 640 ? 15 : 18}px ${font}`;
    ctx.textBaseline = 'middle';
    STOPS.forEach((id, i) => {
      const ll = route.ports[id];
      const q = geoDistance(ll, centre) < far ? proj(ll) : null;
      if (!q) return;
      ctx.beginPath();
      ctx.arc(q[0], q[1], 6, 0, Math.PI * 2);
      ctx.fillStyle = i <= Math.max(done, here) ? C.route : C.sky;
      ctx.fill();
      ctx.strokeStyle = C.gold;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.lineWidth = 5;
      ctx.strokeStyle = C.ink;
      ctx.strokeText(NAMES[i], q[0] + 13, q[1] + 1);
      ctx.fillStyle = C.sand;
      ctx.fillText(NAMES[i], q[0] + 13, q[1] + 1);
    });

    // The current stop's landmark pops up beside its port (in over the first tenth of the hold, out at the end).
    let landmark = false;
    if (s.phase === 'hold') {
      const i = STOPS.indexOf(s.stop!);
      const ll = route.ports[s.stop!];
      const q = geoDistance(ll, centre) < far ? proj(ll) : null;
      const u = s.f < 0.1 ? s.f / 0.1 : s.f > 0.92 ? (1 - s.f) / 0.08 : 1;
      const pop = u >= 1 ? 1 : 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2; // ease out, a small overshoot
      if (q && pop > 0.01) {
        landmark = true;
        const S = (W < 640 ? 46 : 60) * pop;
        ctx.save();
        ctx.translate(q[0] - 26, q[1] - 4);
        ctx.scale(S, S);
        ctx.beginPath();
        for (const line of LANDMARKS[i]) line.forEach(([x, y], j) => (j ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.lineWidth = 5 / S;
        ctx.strokeStyle = C.ink;
        ctx.stroke();
        ctx.lineWidth = 2 / S;
        ctx.strokeStyle = C.gold;
        ctx.stroke();
        ctx.restore();
      }
    }

    // The ship: the brand junk on a flat ink plate. Docked, it sits just above its port; at sea, on the lane,
    // facing its way (the art faces west: mirrored going east) and tilted with it, never past 35 degrees.
    const at = part ? s.ship! : route.ports[STOPS[here]];
    const q = geoDistance(at, centre) < far ? proj(at) : null;
    const img = data.shipImg;
    let wake = false;
    if (q && img?.complete && img.naturalWidth) {
      const dock = part ? clamp(1 - Math.min(s.f, 1 - s.f) / 0.15, 0, 1) : 1;
      let want = 0;
      const ahead = part && geoDistance(part.next, centre) < far ? proj(part.next) : null;
      if (ahead && Math.hypot(ahead[0] - q[0], ahead[1] - q[1]) > 0.5) {
        const dx = ahead[0] - q[0];
        const dy = ahead[1] - q[1];
        if (Math.abs(dx) > 0.5) face += ((dx > 0 ? -1 : 1) - face) * Math.min(1, k * 1.5);
        want = dx > 0 ? clamp(Math.atan2(dy, dx), -0.6, 0.6) : clamp(Math.atan2(-dy, -dx), -0.6, 0.6);
      }
      tilt += (want - tilt) * k;
      // Wake: a flat V of paper lines trailing behind it, fading in as it leaves port.
      const len = ahead ? Math.hypot(ahead[0] - q[0], ahead[1] - q[1]) : 0;
      if (ahead && len > 0.5 && dock < 1) {
        const [bx, by] = [(q[0] - ahead[0]) / len, (q[1] - ahead[1]) / len];
        const [ox, oy] = [q[0] + bx * SHIP_R * 0.8, q[1] - (SHIP_R + 8) * dock + by * SHIP_R * 0.8];
        ctx.globalAlpha = 0.55 * (1 - dock);
        ctx.strokeStyle = C.paper;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (const side of [-1, 1]) {
          ctx.moveTo(ox, oy);
          ctx.lineTo(ox + bx * 46 - by * 16 * side, oy + by * 46 + bx * 16 * side);
          ctx.moveTo(ox + bx * 54 - by * 10 * side, oy + by * 54 + bx * 10 * side);
          ctx.lineTo(ox + bx * 66 - by * 13 * side, oy + by * 66 + bx * 13 * side);
        }
        ctx.stroke();
        ctx.globalAlpha = 1;
        wake = true;
      }
      // A small square ink plate with a gold edge, tilting with the ship (circles are only status dots).
      ctx.save();
      ctx.translate(q[0], q[1] - (SHIP_R + 8) * dock);
      ctx.rotate(tilt);
      ctx.fillStyle = C.sky;
      ctx.fillRect(-SHIP_R, -SHIP_R, SHIP_R * 2, SHIP_R * 2);
      ctx.strokeStyle = C.gold;
      ctx.lineWidth = 2;
      ctx.strokeRect(-SHIP_R + 1, -SHIP_R + 1, SHIP_R * 2 - 2, SHIP_R * 2 - 2);
      ctx.scale(face, 1);
      const w = SHIP_R * 1.7;
      const h = (w * img.naturalHeight) / img.naturalWidth;
      ctx.drawImage(img, -w / 2, -h / 2 - 1, w, h);
      ctx.restore();
    }

    canvas.dataset.frames = String(++frames);
    const ly = [stars && 'stars', !opts.lowEnd && 'clouds', 'lanes', 'night', !opts.lowEnd && 'lights', landmark && 'landmark', wake && 'wake'].filter(Boolean).join(' ');
    if (ly !== layersShown) canvas.dataset.layers = layersShown = ly;
    const sp = String(Math.round(user[0]));
    if (sp !== spinShown) canvas.dataset.spin = spinShown = sp;
  };

  resize();
  return {
    draw,
    spin(dLon, dLat) {
      held = true;
      user[0] += dLon;
      user[1] = clamp(user[1] + dLat, -40, 40);
    },
    release() {
      held = false;
    },
    resize,
    destroy() {
      canvas.width = canvas.height = 0;
    },
    portScreen(stop) {
      const ll = route.ports[stop];
      return geoDistance(ll, centre) < Math.PI / 2 ? proj(ll) : null;
    },
  };
}
