import { lazy, Suspense, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react';
import route from '@/data/globe-route.json';
import { journey, SEGS, type Item, type JourneyState, type StopId } from '@/lib/journey';
import { isCalm, isPaused } from '@/lib/motion-tokens';
import { scrollToEl } from '../../lib/smooth-scroll';
import { layoutTop } from '../../lib/layout-top';
import { createGlobe, type Globe, type GlobeData, type GlobeRoute } from './voyage/globe';
import JourneyOverlay, { ItemIcon, ITEM_LABEL } from './voyage/JourneyOverlay';

// Neither is on screen at first paint (Calcutta and Dubai cards), so they load after it.
const SplitFlapText = lazy(() => import('@/components/kokonutui/split-flap-text'));
const VoyageCalcutta = lazy(() => import('./VoyageCalcutta'));

/**
 * Scene 3: the voyage, a turning globe. Pinned while the guest scrolls.
 *
 * One canvas (voyage/globe.ts) draws an orthographic globe from `journey(progress)`: the camera moves in
 * at each port and pulls back over open sea, the brand's junk sails the lanes. Four ports, each with a
 * postcard (left on desktop, bottom on phones). A ticket strip at the top gets a hole punched per port; tap a
 * hole to jump there. Drag the globe to look around; it eases back to the story on release.
 *
 * Speed: the canvas draws only while the section is on screen (one rAF loop). Port and punched-hole state are
 * classes toggled straight on the DOM: React never re-renders mid-scroll (only a postcard's own reveal does).
 * Calm (reduced motion, Pause motion, no JS): no pin, no canvas; each postcard sits beside a still globe.
 */

export interface VoyageArt {
  map: string;
  ship: string;
  stampGold: string;
  stampOrange: string;
  /** One still globe per stop (public/globe/still-*.svg), shown only in calm mode. */
  stills: Record<StopId, string>;
  /** Each moment's scene (story art, 800 w webp), opened in the journey's scene circle. */
  scenes: Record<'packing' | 'spice' | 'wok' | 'soho' | 'covent-garden' | 'dubai' | 'table', string>;
}

const ROUTE = route as GlobeRoute;
const STOPS: StopId[] = ['guangdong', 'calcutta', 'london', 'dubai'];
const NAMES = ['Guangdong', 'Calcutta', 'London', 'Dubai'];
/** Drag: degrees of turn per pixel. */
const DRAG = 0.3;

/** Which port is current, shared with the postcards so only the one that changes re-renders. */
type LiveStore = { v: number; subs: Set<() => void> };
const NO_STORE: LiveStore = { v: -2, subs: new Set() };
const useLive = (store: LiveStore, i: number) =>
  useSyncExternalStore(
    (cb) => {
      store.subs.add(cb);
      return () => void store.subs.delete(cb);
    },
    () => store.v === i,
    () => i === 0,
  );

/** The journey state the overlay shows, swapped only when something it draws changes. */
type JourneyStore = { s: JourneyState; subs: Set<() => void> };
const beat = (s: JourneyState) => `${s.phase} ${s.leg} ${s.year} ${s.gathered.length} ${s.dish} ${s.boarding} ${s.scene}`;
/** What each calm postcard lists (the bundle at that stop). */
const STILL_ITEMS: Item[][] = [['wok', 'cleaver', 'recipes'], ['green-chilli', 'onion', 'coriander', 'garam-masala']];

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const calmNow = () => isCalm() || isPaused();

export default function Voyage({ art }: { art: VoyageArt }) {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ticketRef = useRef<HTMLElement>(null);
  /** What the DOM currently shows (port, furthest port reached); never React state. */
  const shown = useRef({ port: 0, reached: 0 });
  const store = useRef<LiveStore>({ v: 0, subs: new Set() }).current;
  const jstore = useRef<JourneyStore>({ s: journey(0, ROUTE.legs), subs: new Set() }).current;
  const [calm, setCalm] = useState(false);

  /** How far through the pinned track the page is (0 to 1). */
  const progress = () => {
    const sec = sectionRef.current;
    if (!sec) return 0;
    return clamp((window.scrollY - layoutTop(sec)) / (sec.offsetHeight - window.innerHeight || 1));
  };

  /** Port and punched holes straight on the DOM (no React render); only changed state touches it. */
  const paint = (s: JourneyState) => {
    const sec = sectionRef.current;
    const port = s.phase === 'sail' ? -1 : s.phase === 'outro' ? 3 : s.stop ? STOPS.indexOf(s.stop) : 0;
    const was = shown.current;
    const reached = Math.max(was.reached, s.phase === 'sail' ? s.leg! : port);
    if (!sec || (port === was.port && reached === was.reached)) return;
    sec.querySelectorAll('.voyage-hole').forEach((el, i) => {
      el.classList.toggle('is-punched', i <= reached);
      el.classList.toggle('is-here', i === port);
    });
    if (port !== was.port) {
      sec.querySelectorAll('.voyage-card:not(.is-static)').forEach((el, i) => el.classList.toggle('is-on', i === port));
      store.v = port;
      store.subs.forEach((f) => f());
      // Phones: the ticket strip scrolls sideways; keep the current stop in view (no page scroll).
      const nav = ticketRef.current;
      const here = nav?.querySelectorAll<HTMLElement>('.voyage-hole')[port];
      if (nav && here && nav.scrollWidth > nav.clientWidth) nav.scrollTo({ left: nav.scrollLeft + here.getBoundingClientRect().left - nav.getBoundingClientRect().left - (nav.clientWidth - here.offsetWidth) / 2, behavior: 'smooth' });
    }
    shown.current = { port, reached };
  };

  // Calm or live, switched in place: OS reduced motion and the footer's Pause motion (fp:motion).
  useEffect(() => {
    const rm = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setCalm(calmNow());
    sync();
    rm.addEventListener('change', sync);
    window.addEventListener('fp:motion', sync);
    return () => {
      rm.removeEventListener('change', sync);
      window.removeEventListener('fp:motion', sync);
    };
  }, []);

  // Live: fetch the land, draw while on screen, drag to spin, keep the stop through a resize.
  useEffect(() => {
    const sec = sectionRef.current;
    const canvas = canvasRef.current;
    // calm starts false until the first sync: check the live media too, so calm visitors never fetch globe data.
    if (calm || calmNow() || !sec || !canvas) return;
    shown.current = { port: 0, reached: 0 };
    store.v = 0;
    store.subs.forEach((f) => f());
    let globe: Globe | null = null;
    let dead = false;
    let raf = 0;
    let on = false;
    let lastP = -1;
    let last: JourneyState | null = null;
    // A rotation (a width change) moves everything above (and the track): for a moment after one, hold the page
    // on the same point of the story while the rest settles. Height alone (a phone's URL bar) never holds: that
    // would fight the guest's own scroll.
    let vw = window.innerWidth;
    let keep = -1;
    let keepUntil = 0;
    const ship = new Image();
    ship.src = art.ship;
    const get = (u: string) => fetch(u).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    const land50 = get('/globe/land-50.json');
    const frame = (now: number) => {
      raf = 0;
      if (!on) return;
      if (window.innerWidth !== vw) {
        vw = window.innerWidth;
        if (lastP > 0 && lastP < 1) [keep, keepUntil] = [lastP, now + 600];
      }
      if (keep >= 0 && now > keepUntil) keep = -1;
      if (keep >= 0 && Math.abs(progress() - keep) > 0.002) scrollToEl(layoutTop(sec) + keep * (sec.offsetHeight - window.innerHeight), { immediate: true });
      lastP = progress();
      last = journey(lastP, ROUTE.legs);
      globe?.draw(last, now);
      paint(last);
      // Where the current port sits on screen (items fly from it, the scene circle opens from it).
      const at = last.stop ?? (last.phase === 'outro' ? 'dubai' : null);
      const pt = at && globe?.portScreen(at);
      const ov = sec.querySelector<HTMLElement>('.voyage-journey');
      if (ov) ov.dataset.port = pt ? `${Math.round(pt[0])} ${Math.round(pt[1])}` : '';
      if (beat(last) !== beat(jstore.s)) {
        jstore.s = last;
        jstore.subs.forEach((f) => f());
      }
      raf = requestAnimationFrame(frame);
    };
    const start = () => {
      if (on && !raf) raf = requestAnimationFrame(frame);
    };
    get('/globe/land-110.json').then((land110) => {
      if (dead || !land110) return;
      const data: GlobeData = { land110, land50: null, route: ROUTE, shipImg: ship };
      globe = createGlobe(canvas, data, { lowEnd: (navigator.hardwareConcurrency || 8) <= 4 });
      if (globe) land50.then((j) => void (data.land50 = j)).catch(() => {});
    }).catch(() => {}); // no canvas or data: the postcards and overlay carry on
    const io = new IntersectionObserver(([e]) => {
      on = e.isIntersecting;
      start();
    });
    io.observe(sec);
    // Resizing clears the canvas: redraw at once rather than show a blank frame.
    const ro = new ResizeObserver(() => {
      globe?.resize();
      if (last) globe?.draw(last, performance.now());
    });
    ro.observe(canvas);
    // Drag to spin. touch-action: pan-y leaves vertical swipes to the page (they cancel the drag).
    let drag: [number, number] | null = null;
    const down = (e: PointerEvent) => {
      drag = [e.clientX, e.clientY];
      canvas.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (!drag) return;
      globe?.spin(-(e.clientX - drag[0]) * DRAG, (e.clientY - drag[1]) * DRAG);
      drag = [e.clientX, e.clientY];
    };
    const up = () => {
      drag = null;
      globe?.release();
    };
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    return () => {
      dead = true;
      if (raf) cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointercancel', up);
      globe?.destroy();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [calm]);

  /** Ticket holes jump to the middle of a port's hold. */
  const jump = (i: number) => {
    const sec = sectionRef.current;
    if (!sec) return;
    const [a, b] = SEGS[STOPS[i]];
    scrollToEl(layoutTop(sec) + (sec.offsetHeight - window.innerHeight) * ((a + b) / 2));
  };

  /** Calm: every postcard beside its still globe, in a grid (also the no-JS view, below). */
  const grid = (
    <ol className="mx-auto grid max-w-[1240px] list-none gap-6 px-[clamp(16px,4vw,40px)] py-10 md:grid-cols-2">
      {STOPS.map((id, i) => (
        <li key={id} className="voyage-card is-on is-static flex flex-col items-center gap-4 sm:flex-row sm:items-start">
          <img src={art.stills[id]} alt="" className="h-auto w-[clamp(120px,30%,180px)] shrink-0 rounded-full" width={480} height={480} loading="lazy" decoding="async" />
          <div className="min-w-0 flex-1 self-stretch">
            <Postcard i={i} art={art} store={NO_STORE} still />
          </div>
        </li>
      ))}
    </ol>
  );

  return (
    <section ref={sectionRef} id="story" className="voyage relative bg-ink text-ink" style={{ '--travel': '2210px', height: calm ? 'auto' : 'calc(100svh + var(--travel))' } as CSSProperties} aria-label="The journey from Guangdong to Calcutta, London and Dubai">
      <h2 className="sr-only">The voyage: Guangdong to Calcutta, London and Dubai</h2>
      {/* One snap point mid-way through each port's hold (touch only, global.css): a hard flick stops at the next port. */}
      {!calm && STOPS.map((id) => <i key={id} className="voyage-snap" style={{ '--at': (SEGS[id][0] + SEGS[id][1]) / 2 } as CSSProperties} aria-hidden="true" />)}
      {calm ? (
        <>
          {/* Calm disables the jump buttons, so the strip wraps to show every port instead of scrolling
              (a scroll box with nothing focusable can't be scrolled by keyboard: AUDIT B-19). */}
          <nav aria-label="Ports on the voyage" className="voyage-ticket mx-auto mt-6 flex w-fit max-w-[calc(100%-24px)] flex-wrap items-center justify-center gap-x-3 gap-y-1 bg-sand px-3 py-1.5 text-ink sm:px-5">
            <Ticket calm />
          </nav>
          {grid}
        </>
      ) : (
        <div className="sticky top-[var(--header-h,68px)] h-[calc(100svh-var(--header-h,68px))] overflow-hidden">
          <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 block h-full w-full cursor-grab touch-pan-y active:cursor-grabbing" />
          {/* Ticket strip: one hole punched per port; each hole jumps there. */}
          <div className="absolute inset-x-0 top-3 z-10 flex justify-center px-3">
            <nav ref={ticketRef} aria-label="Ports on the voyage" className="voyage-ticket flex max-w-full snap-x snap-mandatory items-center gap-1 overflow-x-auto bg-sand px-3 py-1.5 text-ink [scrollbar-width:none] max-sm:[mask-image:linear-gradient(90deg,transparent,#000_14px,#000_calc(100%-14px),transparent)] sm:gap-3 sm:snap-none sm:overflow-visible sm:px-5">
              <Ticket jump={jump} />
            </nav>
          </div>
          <LiveJourney store={jstore} scenes={art.scenes} />
          {/* Postcards, one per port. All stay in the page for screen readers; only the current one shows. */}
          <ol className="m-0 list-none p-0">
            {STOPS.map((id, i) => (
              <li key={id} className={i === 0 ? 'voyage-card is-on' : 'voyage-card'}>
                <Postcard i={i} art={art} store={store} />
              </li>
            ))}
          </ol>
        </div>
      )}
      {/* No JS: the calm view instead of a pinned track that can't move. Never parsed when scripts run. */}
      <noscript>
        <style>{'#story{height:auto!important}#story>h2+div{display:none}'}</style>
        {grid}
      </noscript>
    </section>
  );
}

/** The overlay, re-rendered only when the journey's beat changes (never per scroll frame). */
function LiveJourney({ store, scenes }: { store: JourneyStore; scenes: Record<string, string> }) {
  const s = useSyncExternalStore(
    (cb) => {
      store.subs.add(cb);
      return () => void store.subs.delete(cb);
    },
    () => store.s,
    () => store.s,
  );
  return <JourneyOverlay s={s} scenes={scenes} />;
}

function Ticket({ calm = false, jump }: { calm?: boolean; jump?: (i: number) => void }) {
  return (
    <>
      <span className="hidden font-label text-[12px] font-bold uppercase tracking-title text-tiger-deep sm:inline">Admit one</span>
      {NAMES.map((name, i) => (
        <button key={name} type="button" onClick={() => jump?.(i)} disabled={calm} aria-label={`Jump to ${name}`} className={`voyage-hole group flex shrink-0 snap-center min-h-11 items-center gap-1.5 px-1 font-label text-[12px] font-bold uppercase tracking-title sm:text-[12px] ${i === 0 || calm ? 'is-punched' : ''} ${i === 0 && !calm ? 'is-here' : ''}`}>
          <span className="voyage-punch" aria-hidden="true" />
          <span>{name}</span>
        </button>
      ))}
    </>
  );
}

/** A postcard from each port: kicker, place in Lora italic, a line or two, and its picture. */
function Postcard({ i, art, store, still = false }: { i: number; art: VoyageArt; store: LiveStore; still?: boolean }) {
  const live = useLive(store, i);
  const text = 'm-0 text-[clamp(14px,min(1.4vw,2.1svh),18px)] leading-snug';
  return (
    <article className="voyage-postcard">
      <header className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          {i === 0 && (
            <p className="fp-section-label">
              <span className="fp-section-no">01</span> Our story
            </p>
          )}
          <p className="m-0 font-note font-medium normal-case italic tracking-copy text-[17px] text-tiger-deep">Stop {i + 1} of 4</p>
          <h3 className="voyage-title m-0">{['Guangdong', 'Calcutta', 'London', 'Dubai'][i]}</h3>
        </div>
        <span className="voyage-postmark" aria-hidden="true">
          <span>{['China', 'Tangra', 'W1 and WC2', 'UAE'][i]}</span>
        </span>
      </header>

      {i === 0 && <p className={text}>Hakka families leave Guangdong, southern China, carrying their recipes across the sea.</p>}

      {still && i < 2 && (
        <ul aria-label={i === 0 ? 'Packed in Guangdong' : 'Gathered in Calcutta'} className="m-0 flex list-none flex-wrap gap-x-4 gap-y-1 p-0 text-[14px]">
          {STILL_ITEMS[i].map((it) => (
            <li key={it} className="flex items-center gap-1.5 text-tiger-deep">
              <ItemIcon it={it} />
              <span className="text-ink">{ITEM_LABEL[it]}</span>
            </li>
          ))}
        </ul>
      )}

      {i === 1 && (
        <>
          <img src={art.map} alt="The hand-drawn map from the Fatt Pundit menu: southern China, the Bay of Bengal and India" className="voyage-pic" width={1295} height={1320} loading="lazy" />
          <Suspense fallback={<p className={text}>They make a new home in Calcutta. In Tangra, its Hakka Chinatown, the wok meets Indian spice: Indo-Chinese food grows up, new, yet familiar.</p>}>
            <VoyageCalcutta className={text} show={live || still} />
          </Suspense>
        </>
      )}

      {i === 2 && (
        <>
          <div className="flex items-end justify-center gap-6">
            <figure className="m-0 flex flex-col items-center gap-1">
              <img src={art.stampGold} alt="" className="h-auto w-[clamp(52px,min(8vw,11svh),96px)]" width={431} height={564} loading="lazy" decoding="async" />
              <figcaption className="font-note font-medium normal-case italic tracking-copy text-[15px]">Soho, 2019</figcaption>
            </figure>
            <figure className="m-0 flex flex-col items-center gap-1">
              <img src={art.stampOrange} alt="" className="h-auto w-[clamp(56px,min(8.5vw,11.5svh),102px)]" width={431} height={564} loading="lazy" decoding="async" />
              <figcaption className="font-note font-medium normal-case italic tracking-copy text-[15px]">Covent Garden, 2021</figcaption>
            </figure>
          </div>
          <p className={text}>The recipes reach London: Soho in 2019, Covent Garden in 2021.</p>
          {still && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <p className="m-0 font-note text-[18px] font-medium italic tracking-copy">Kolkata chilly chicken</p>
              <a href="/book/" className="fp-btn fp-btn--primary fp-btn--sm">Book a table</a>
            </div>
          )}
        </>
      )}

      {i === 3 && (
        <>
          <p className={text}>
            Next stop: Dubai, opening soon. <span className="voyage-boarding">Boarding soon</span>
          </p>
          <div className="flex flex-wrap gap-x-6 gap-y-3 border-t border-ink/20 pt-3">
            <div className="flex flex-col gap-1">
              {live ? (
                <Suspense fallback={<span className="text-[clamp(16px,min(2vw,3svh),26px)] font-bold tracking-[0.2em]">FATT</span>}>
                  <SplitFlapText className="text-[clamp(16px,min(2vw,3svh),26px)]" length={4} maxFlips={8} text="FATT" tileClassName="w-[0.86em] bg-ink text-sand" />
                </Suspense>
              ) : <span className="text-[clamp(16px,min(2vw,3svh),26px)] font-bold tracking-[0.2em]">FATT</span>}
              <span className="text-[13px]">a common Chinese surname</span>
            </div>
            <div className="flex flex-col gap-1">
              {live ? (
                <Suspense fallback={<span className="text-[clamp(16px,min(2vw,3svh),26px)] font-bold tracking-[0.2em]">PUNDIT</span>}>
                  <SplitFlapText className="text-[clamp(16px,min(2vw,3svh),26px)]" length={6} maxFlips={8} text="PUNDIT" tileClassName="w-[0.86em] bg-ink text-sand" />
                </Suspense>
              ) : <span className="text-[clamp(16px,min(2vw,3svh),26px)] font-bold tracking-[0.2em]">PUNDIT</span>}
              <span className="text-[13px]">the Indian word for a scholar</span>
            </div>
          </div>
        </>
      )}
    </article>
  );
}
