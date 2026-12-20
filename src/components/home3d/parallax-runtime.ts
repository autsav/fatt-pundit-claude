/**
 * The homepage's scroll-driven parallax (design REVISION 2 point 3). One ScrollTrigger per scene feeds its scroll
 * progress to layerOffset (src/lib/home3d/parallax.ts) for every [data-depth] layer (attributes: ParallaxScene.astro),
 * and sails the route's ship along its path. Pinned scenes hold by CSS sticky under html[data-px]; their progress
 * runs over the track, the others' from entering the screen to leaving it.
 * Scrolling itself stays the site's: Lenis (src/lib/smooth-scroll.ts, started in Base.astro) drives the window's
 * native scroll, which ScrollTrigger reads, so there is no second smoother here.
 * Off under reduced motion and Pause motion (watched live): every inline style goes, [data-px] goes (no pins), and
 * the page is its static, complete layout. Transform and opacity only (plus the route line's stroke draw).
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { layerOffset, parseFade, capFor, depthFor, type Axis } from '@/lib/home3d/parallax';

gsap.registerPlugin(ScrollTrigger);

type Layer = { el: HTMLElement | SVGElement; depth: number; axis: Axis; rest: number; fade?: [number, number]; zoom: number; travel: string; travelSm?: string; until: number; px: number; capAttr?: string; counter: boolean };
type Scene = { section: HTMLElement; stage: Element; layers: Layer[]; route?: SVGPathElement; ship?: SVGGElement; shipAt?: string };

const html = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const narrow = matchMedia('(max-width: 599px)'); // data-travel-sm applies here
const allowed = () => !reduce.matches && html.dataset.motion !== 'paused';
const num = (v: string | undefined, d: number) => (v !== undefined && v !== '' && Number.isFinite(+v) ? +v : d);
const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

let scenes: Scene[] = [];
let triggers: ScrollTrigger[] = [];

function collect(): Scene[] {
  return [...document.querySelectorAll<HTMLElement>('[data-scene]')].flatMap((section) => {
    const stage = section.querySelector('.scene-stage') ?? section;
    const pinned = getComputedStyle(stage).position === 'sticky';
    // A pinned scene on a window too short to pin it (home3d.css) stays still: its moves only make sense held.
    // ponytail: read once at start; a rotate past the 560px line keeps the first choice until Pause/Play motion.
    if (section.querySelector('.scene-track') && !pinned) return [];
    const layers = [...section.querySelectorAll<HTMLElement | SVGElement>('[data-depth]')].map((el): Layer => {
      const d = el.dataset;
      return { el, depth: num(d.depth, 0), axis: d.axis === 'x' ? 'x' : 'y', rest: num(d.rest, pinned ? 1 : 0.5), fade: parseFade(d.fade), zoom: num(d.zoom, 0), travel: d.travel ?? '0', travelSm: d.travelSm, until: num(d.until, 1), px: 0, capAttr: d.cap, counter: 'counter' in d };
    }).filter((l) => l.depth || l.fade);
    const route = section.querySelector<SVGPathElement>('[data-route]') ?? undefined;
    const ship = section.querySelector<SVGGElement>('[data-ship]') ?? undefined;
    if (!layers.length && !ship) return [];
    return [{ section, stage, layers, route, ship, shipAt: ship?.getAttribute('transform') ?? undefined }];
  });
}

// Travel in px, measured with every transform cleared (ScrollTrigger's refreshInit). "meet": from the inner edge
// touching the stage's centre line to where the layout put it (the stamps start edge to edge, never overlapping).
// "out": from just past the nearer side of the window (the stamps slide in from the edges on phones).
function measure(s: Scene) {
  const stage = s.stage.getBoundingClientRect();
  const mid = stage.left + stage.width / 2;
  for (const l of s.layers) {
    const travel = (narrow.matches && l.travelSm) || l.travel;
    const r = l.el.getBoundingClientRect();
    const left = r.left + r.width / 2 < mid;
    if (travel === 'meet') l.px = ((left ? r.right : r.left) - mid) / (l.depth || 1);
    else if (travel === 'out') l.px = (left ? r.right : r.left - document.documentElement.clientWidth) / (l.depth || 1);
    // "N%": N% of the layer's own size on its axis (GSAP's yPercent / xPercent), measured untransformed.
    else if (travel.endsWith('%')) l.px = (num(travel.slice(0, -1), 0) / 100) * (l.axis === 'x' ? r.width : r.height);
    else l.px = (num(travel, 0) / 100) * (l.axis === 'x' ? innerWidth : innerHeight);
  }
}

function apply(s: Scene, p: number) {
  for (const l of s.layers) {
    const o = layerOffset(Math.min(1, p / l.until), depthFor(l.depth, l.counter, narrow.matches), l.px, { ...l, cap: capFor(l.capAttr, narrow.matches) });
    l.el.style.transform = `translate3d(${o.x.toFixed(1)}px, ${o.y.toFixed(1)}px, 0)${o.scale === 1 ? '' : ` scale(${o.scale.toFixed(4)})`}`;
    if (l.fade) l.el.style.opacity = o.opacity.toFixed(3);
  }
  if (s.route && s.ship) {
    // The ship waits a beat at Canton and arrives a beat before the pin lets go.
    const t = clamp01((p - 0.08) / 0.84);
    const pt = s.route.getPointAtLength(s.route.getTotalLength() * t);
    s.ship.setAttribute('transform', `translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)})`);
    s.route.style.strokeDasharray = '1';
    s.route.style.strokeDashoffset = String(1 - t);
  }
}

function clear() {
  for (const s of scenes) {
    for (const l of s.layers) { l.el.style.transform = ''; l.el.style.opacity = ''; }
    if (s.ship && s.shipAt) s.ship.setAttribute('transform', s.shipAt);
    if (s.route) { s.route.style.strokeDasharray = ''; s.route.style.strokeDashoffset = ''; }
  }
}

function start() {
  html.dataset.px = '';
  scenes = collect();
  triggers = scenes.map((s) => {
    const track = getComputedStyle(s.stage).position === 'sticky' ? s.stage.closest('.scene-track') : null;
    return ScrollTrigger.create({
      trigger: track ?? s.section,
      // data-px-start: a scene at the top of a page (ParallaxHeader) starts at "top top", already on screen.
      start: track ? 'top top' : (s.section.dataset.pxStart ?? 'top bottom'),
      end: track ? 'bottom bottom' : 'bottom top',
      onUpdate: (st) => apply(s, st.progress),
      onRefresh: (st) => { measure(s); apply(s, st.progress); },
    });
  });
  ScrollTrigger.refresh();
}

function stop() {
  triggers.forEach((t) => t.kill());
  triggers = [];
  clear();
  scenes = [];
  delete html.dataset.px;
}

let started = false;
export function initParallax(): void {
  if (started) return;
  started = true;
  ScrollTrigger.addEventListener('refreshInit', clear);
  const sync = () => (allowed() ? !triggers.length && start() : stop());
  sync();
  reduce.addEventListener('change', sync);
  addEventListener('fp:motion', sync);
}
