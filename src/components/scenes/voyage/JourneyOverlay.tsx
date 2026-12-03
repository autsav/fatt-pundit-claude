import { useLayoutEffect, useRef } from 'react';
import type { Item, JourneyState } from '@/lib/journey';

/**
 * The cook's journey over the globe (HTML, so real text): year counter, the bundle of what's gathered, a scene
 * circle of the moment at each stop, the dish card with Book a table in London, the boarding badge in Dubai.
 * Voyage re-renders it only when one of those changes. The renderer writes the current port's screen position to
 * `data-port` on this root every frame; items fly from there and the scene circle opens from there.
 * Reduced motion never reaches this (calm postcards list the same things).
 */

export const ITEM_LABEL: Record<Item, string> = {
  wok: 'wok',
  cleaver: 'cleaver',
  recipes: "grandmother's recipes",
  'green-chilli': 'green chilli',
  onion: 'onion',
  coriander: 'coriander',
  'garam-masala': 'garam masala',
};

// Flat 16 px glyphs in one ink (currentColor); evenodd cuts the details.
const ICON: Record<Item, string> = {
  wok: 'M1 6h12a6 5 0 0 1-12 0zM13 6.5h3V8h-3z',
  cleaver: 'M1 3h10v7H1zM3 5h1.5v1.5H3zM11 5.5h4.5v2H11z',
  recipes: 'M3 1h10v14H3zM5 4h6v1H5zm0 3h6v1H5zm0 3h4v1H5z',
  'green-chilli': 'M2 13c6 0 9.5-3.5 10-9l-1-2 1.5-.5 1 2c1 7-4 11-11.5 11z',
  onion: 'M8 1c1 2.5 5 4 5 8.5a5 5 0 0 1-10 0C3 5 7 3.5 8 1z',
  coriander: 'M7.4 8h1.2v7H7.4zM8 8.5C4 8.5 1.5 6.5 1.5 3 5 3 8 5 8 8.5zm0 0C8 4.5 10 2 14 2c0 4.5-2.5 6.5-6 6.5z',
  'garam-masala': 'M5 1h6v2.5H5zM3.5 4h9v11h-9zM5.5 8h5v3h-5z',
};

export const ItemIcon = ({ it }: { it: Item }) => (
  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" className="shrink-0 fill-current">
    <path d={ICON[it]} fillRule="evenodd" />
  </svg>
);

/** The scene images in story order; only the current one and the next are ever mounted. */
const SCENES = ['packing', 'spice', 'wok', 'soho', 'covent-garden', 'dubai', 'table'];
const NEXT_AFTER_SAIL = ['spice', 'soho', 'dubai'];

/** Screen position of the port, relative to `el`, from the root's data-port ("x y"); null when it's out of view. */
const portFrom = (root: HTMLElement | null, el: Element): [number, number] | null => {
  const at = root?.dataset.port?.split(' ').map(Number);
  if (!root || !at || at.length !== 2 || at.some(Number.isNaN)) return null;
  const a = root.getBoundingClientRect();
  const b = el.getBoundingClientRect();
  return [a.left + at[0] - b.left, a.top + at[1] - b.top];
};

export default function JourneyOverlay({ s, scenes }: { s: JourneyState; scenes: Record<string, string> }) {
  const root = useRef<HTMLDivElement>(null);
  const circle = useRef<HTMLDivElement>(null);
  const had = useRef(0);
  const open = !!s.scene;
  const was = useRef(false);

  // Newly gathered items fly from the port into their slot (transform and opacity only).
  useLayoutEffect(() => {
    const lis = root.current?.querySelectorAll<HTMLElement>('.voyage-bundle li');
    if (lis) {
      for (let i = had.current; i < Math.min(lis.length, s.gathered.length); i++) {
        const o = portFrom(root.current, lis[i]);
        const from = o ? `translate(${o[0] - 8}px, ${o[1] - 8}px) scale(0.5)` : 'translateY(var(--rise))';
        lis[i].animate([{ transform: from, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 700, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' });
      }
    }
    // Track what's been shown (not what's on screen): passing through the dish card never replays a fly-in.
    had.current = s.gathered.length;
  }, [s.gathered.length]);

  // The scene circle opens from the port and closes when the ship sails.
  useLayoutEffect(() => {
    const el = circle.current;
    if (el && open !== was.current) {
      const o = portFrom(root.current, el);
      el.style.setProperty('--ox', o ? `${o[0]}px` : '50%');
      el.style.setProperty('--oy', o ? `${o[1]}px` : '50%');
    }
    was.current = open;
  }, [open]);

  const now = s.scene;
  const next = now ? SCENES[SCENES.indexOf(now) + 1] : s.phase === 'intro' ? 'packing' : s.leg !== null ? NEXT_AFTER_SAIL[s.leg] : null;
  const showBundle = s.dish || s.gathered.length > 0;

  return (
    <div ref={root} className="voyage-journey pointer-events-none absolute inset-0 z-10">
      {s.phase === 'intro' && (
        <div className="voyage-intro absolute inset-x-3 top-[76px] mx-auto w-fit border-2 border-ink bg-ink shadow-[var(--lift-2)] px-5 py-3 text-center text-sand">
          <p className="m-0 font-note text-[clamp(20px,min(3vw,4.4svh),36px)] font-medium italic leading-tight tracking-copy">From Guangdong to Calcutta</p>
          <p className="m-0 mt-1 font-label text-[12px] font-bold uppercase tracking-title text-gold">Scroll to set sail</p>
        </div>
      )}

      {s.phase !== 'intro' && (
        <p className="voyage-year absolute right-3 top-[76px] m-0 border-2 border-ink bg-ink shadow-[var(--lift-2)] px-3 py-1 font-note text-[clamp(16px,min(2.2vw,3.4svh),30px)] font-medium italic leading-tight tracking-copy text-sand lg:right-10">{s.year}</p>
      )}

      <div ref={circle} className={`voyage-scene absolute left-3 top-[76px] aspect-square w-[112px] lg:left-auto lg:right-[112px] lg:top-[150px] lg:w-[clamp(140px,min(18vw,28svh),260px)] ${open ? 'is-open' : ''}`}>
        {[now, next].map((id, i) =>
          id && scenes[id] ? <img key={id} src={scenes[id]} alt="" width={800} height={800} loading="lazy" decoding="async" className={`absolute inset-0 h-full w-full object-cover ${i === 0 ? 'is-now' : 'opacity-0'}`} /> : null,
        )}
        <svg viewBox="0 0 100 100" aria-hidden="true" className="absolute inset-0 h-full w-full text-gold">
          <circle cx="50" cy="50" r="48.5" fill="none" stroke="currentColor" strokeWidth="3" />
        </svg>
      </div>

      {showBundle && (
        <div className={`voyage-bundle pointer-events-auto absolute right-3 top-[122px] ${s.dish ? 'max-w-[calc(100%-24px)]' : 'max-w-[calc(50%-24px)]'} border-2 border-ink bg-sand px-3 py-2 text-ink shadow-[var(--lift-2)] lg:bottom-10 lg:right-10 lg:top-auto lg:max-w-[300px]`}>
          {s.dish ? (
            <div className="voyage-dish flex flex-col items-start gap-2">
              <p className="m-0 font-label text-[11px] font-bold uppercase tracking-title text-tiger-deep">On the menu</p>
              <p className="m-0 font-note text-[clamp(16px,min(1.8vw,2.8svh),24px)] font-medium italic leading-tight tracking-copy">Kolkata chilly chicken</p>
              {s.book && <a href="/book/" className="fp-btn fp-btn--primary fp-btn--sm">Book a table</a>}
            </div>
          ) : (
            <>
              <p className="m-0 mb-1 font-label text-[11px] font-bold uppercase tracking-title text-tiger-deep" aria-hidden="true">In the bundle</p>
              <ul aria-label="In the cook's bundle" className="m-0 grid list-none gap-x-3 gap-y-0.5 p-0 text-[13px] leading-snug lg:grid-cols-2">
                {s.gathered.map((it) => (
                  <li key={it} className="flex items-center gap-1.5">
                    <ItemIcon it={it} />
                    <span>{ITEM_LABEL[it]}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
          {s.boarding && <span className="voyage-boarding mt-2 !ml-0">Boarding soon</span>}
        </div>
      )}
    </div>
  );
}
