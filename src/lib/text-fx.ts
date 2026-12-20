/**
 * Text effects: any element with data-fx="type | stamp | rise | scramble | paint | ticker" animates its
 * text once, when 30% of it is on screen (ticker is a loop that runs while on screen). Call initTextFx() once
 * per page (src/lib/motion-kit.ts loads this only on pages that contain [data-fx]).
 *  - type: typewriter, chars appear one by one with a caret that follows then blinks 3 times.
 *  - stamp: words land one by one, scaled down from 1.6 with a slight random tilt.
 *  - rise: lines slide up out of a mask; they re-split on resize and font load.
 *  - scramble: chars resolve left to right from glyphs (· • / — +) only, never letters.
 *  - paint: a clip wipe from the left, like a shop sign being painted.
 *  - ticker: an endless marquee; children are duplicated once (the copy is aria-hidden).
 * Calm mode / pause: the CSS (text-fx.css) hides nothing until JS adds .fx-armed, and JS arms nothing under
 * prefers-reduced-motion or html[data-motion="paused"]; plain text is the end state. If motion is switched off
 * later (fp:motion event, or the media query changing) every armed element jumps to its end state.
 * Only transform, opacity and clip-path animate, with the tokens from tokens.css. Text stays real text:
 * SplitText aria: 'auto' labels the parent and hides the pieces; carets and ticker copies are aria-hidden.
 * Reference: Kawai text animations (https://kawai-text-animation.pages.dev/, screenshotted 20 Dec 2026; no
 * code copied). type = "2. Typewriter"; stamp = "5. Scale In" crossed with "14. Drop In"; rise = "4. Slide Up";
 * scramble = "3. Shuffle Text" but glyphs only, since stepped letters spell words mid-flight (tasks/lessons.md);
 * paint = "12. Slide From Left" as a clip wipe instead of a slide; ticker has no Kawai equivalent
 * (landonorris.com's scrolling ticker).
 */
import { gsap } from 'gsap';
import { SplitText } from 'gsap/SplitText';
// ?inline: the CSS travels in this lazy chunk. A plain import would be hoisted into every page's CSS, home included.
import css from '@/styles/text-fx.css?inline';
import { isCalm, isPaused } from './motion-tokens';

type Hooks = { play?: () => void; end?: () => void };
const GLYPHS = ['·', '•', '/', '—', '+'];
const motionOk = () => !isCalm() && !isPaused();

/** A time token (--stagger, --dur-story) in ms. */
function tokenMs(el: HTMLElement, name: string, fallback: number): number {
  const v = getComputedStyle(el).getPropertyValue(name).trim();
  const n = parseFloat(v);
  if (!Number.isFinite(n)) return fallback;
  return v.endsWith('ms') ? n : v.endsWith('s') ? n * 1000 : n;
}
const setIndex = (items: Element[]) => items.forEach((n, i) => (n as HTMLElement).style.setProperty('--i', String(i)));

function setupType(el: HTMLElement): Hooks {
  const split = new SplitText(el, { type: 'words,chars', aria: 'auto', wordsClass: 'fx-w', charsClass: 'fx-c' });
  const chars = split.chars as HTMLElement[];
  setIndex(chars);
  const caret = document.createElement('span');
  caret.className = 'fx-caret';
  caret.setAttribute('aria-hidden', 'true');
  el.append(caret);
  const place = (c: HTMLElement | undefined, after: boolean) => {
    if (c) caret.style.transform = `translate(${c.offsetLeft + (after ? c.offsetWidth : 0)}px, ${c.offsetTop}px)`;
  };
  place(chars[0], false);
  let timer = 0;
  return {
    play() {
      const step = tokenMs(el, '--stagger', 60);
      let k = 0;
      const tick = () => {
        place(chars[k], true);
        if (++k < chars.length) { timer = window.setTimeout(tick, step); return; }
        caret.classList.add('is-blink');
        caret.addEventListener('animationend', () => caret.remove(), { once: true });
      };
      tick();
    },
    end() { window.clearTimeout(timer); caret.remove(); },
  };
}

function setupStamp(el: HTMLElement): Hooks {
  const split = new SplitText(el, { type: 'words', aria: 'auto', wordsClass: 'fx-w' });
  setIndex(split.words);
  split.words.forEach((w) => (w as HTMLElement).style.setProperty('--r', `${(Math.random() * 4 - 2).toFixed(2)}deg`));
  return {};
}

function setupRise(el: HTMLElement): Hooks {
  // Lines are rebuilt on resize / font load; the parent's .is-in keeps the end state, so --i is all they need.
  new SplitText(el, {
    type: 'lines', mask: 'lines', aria: 'auto', linesClass: 'fx-l', autoSplit: true,
    onSplit: (s) => setIndex(s.lines),
  });
  return {};
}

function setupScramble(el: HTMLElement): Hooks {
  const split = new SplitText(el, { type: 'words,chars', aria: 'auto', wordsClass: 'fx-w', charsClass: 'fx-c' });
  const chars = (split.chars as HTMLElement[]).filter((c) => (c.textContent ?? '').trim() !== '');
  const glyph = () => GLYPHS[Math.floor(Math.random() * GLYPHS.length)] ?? '·';
  chars.forEach((c) => c.setAttribute('data-glyph', glyph()));
  let timer = 0;
  const end = () => { window.clearInterval(timer); chars.forEach((c) => c.classList.add('is-set')); };
  return {
    play() {
      const step = Math.max(1, tokenMs(el, '--stagger', 60));
      const ticks = Math.max(1, Math.round(tokenMs(el, '--dur-story', 900) / step));
      let t = 0;
      timer = window.setInterval(() => {
        t++;
        const done = Math.ceil((chars.length * t) / ticks);
        chars.forEach((c, i) => {
          if (i < done) c.classList.add('is-set');
          else c.setAttribute('data-glyph', glyph());
        });
        if (done >= chars.length) window.clearInterval(timer);
      }, step);
    },
    end,
  };
}

// The wipe clips an inner span: IntersectionObserver counts clip-path, so a clipped target would never reach 30%.
function setupPaint(el: HTMLElement): Hooks {
  const ink = document.createElement('span');
  ink.className = 'fx-paint';
  ink.append(...Array.from(el.childNodes));
  el.append(ink);
  return {};
}

function setupTicker(el: HTMLElement, onScreen: IntersectionObserver): void {
  const group = document.createElement('div');
  group.className = 'fx-ticker__group';
  group.append(...Array.from(el.childNodes));
  const track = document.createElement('div');
  track.className = 'fx-ticker__track';
  track.append(group);
  el.append(track);
  // Copies are decorative: hidden from readers and inert (no focus, no clicks), ids dropped.
  const copyOf = (node: HTMLElement) => {
    const c = node.cloneNode(true) as HTMLElement;
    c.setAttribute('aria-hidden', 'true');
    c.inert = true;
    c.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
    return c;
  };
  // One half of the loop must be at least as wide as the ticker, or the -50% loop shows a gap on wide windows.
  const unit = group.offsetWidth || 1;
  const reps = Math.min(12, Math.max(1, Math.ceil(el.clientWidth / unit)));
  for (let i = 1; i < reps; i++) track.append(copyOf(group));
  for (let i = 0; i < reps; i++) track.append(copyOf(group));
  onScreen.observe(el);
}

export function initTextFx(): void {
  const w = window as Window & { __fpTextFx?: boolean };
  if (w.__fpTextFx) return;
  w.__fpTextFx = true;
  const els = document.querySelectorAll<HTMLElement>('[data-fx]');
  if (!els.length || !motionOk() || !('IntersectionObserver' in window)) return;
  gsap.registerPlugin(SplitText);
  const style = document.createElement('style');
  style.textContent = css;
  document.head.append(style);

  const hooks = new Map<HTMLElement, Hooks>();
  const armed: HTMLElement[] = [];
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        const el = e.target as HTMLElement;
        el.classList.add('is-in');
        hooks.get(el)?.play?.();
        io.unobserve(el);
      }
    },
    { threshold: 0.3 },
  );
  const loop = new IntersectionObserver((entries) => {
    for (const e of entries) e.target.classList.toggle('is-on', e.isIntersecting);
  });

  els.forEach((el) => {
    const kind = el.dataset.fx;
    if (kind === 'ticker') { setupTicker(el, loop); armed.push(el); el.classList.add('fx-armed'); return; }
    const make = { type: setupType, stamp: setupStamp, rise: setupRise, scramble: setupScramble, paint: setupPaint }[kind ?? ''];
    if (!make) return;
    hooks.set(el, make(el));
    armed.push(el);
    el.classList.add('fx-armed');
    io.observe(el);
  });

  // Motion switched off later: show every end state at once.
  const settle = () => {
    if (motionOk()) return;
    io.disconnect();
    armed.forEach((el) => { hooks.get(el)?.end?.(); el.classList.add('is-in', 'fx-done'); });
  };
  window.addEventListener('fp:motion', settle);
  window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', settle);
}
