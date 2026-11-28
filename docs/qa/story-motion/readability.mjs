// Story scenes reading pace (/our-story/, Task 8). Needs `astro preview` on BASE and playwright-core in node_modules.
//
//   BASE=http://localhost:4321 node docs/qa/story-motion/readability.mjs
//
//   WIDTHS=1440 ... runs one width only (iteration; the gate is both).
//
// At 1440x900 and 390x844 it step-scrolls the whole page in 1vh steps and, for every caption (.scene-text .cap/.cap-t)
// and speech bubble (.scene-bubble), records the longest run (in vh) where it is fully shown while its stage is pinned
// (only pinned time is reading time: a caption still opaque while the stage scrolls away earns nothing): its opacity
// times its ancestors' >= 0.99, its box inside the viewport, its .scene-stage top at 0 (+-2px). Pass: readable vh >= beats x beatVh (beatVh 22 at 1440, 30 at 390), where beats = ceil(words / 2)
// for a caption and max(ceil(words / 2), 2) for a bubble. Also: every exit fade spans >= 0.5 beat (no pops), and no
// caption plate shows empty (plate >= 0.5 while every caption on it is < 0.25) for more than 1vh.
// Guards against a vacuous pass: the page must load (HTTP ok), the counts of captions/bubbles and plates must match
// EXPECT below, and every element's shown opacity must reach <= 0.01 at some step (motion is live, not stuck at 1).
// Prints a table per width and the page height in screens; exit 1 on any fail.
import { pathToFileURL, fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const { chromium } = await import(pathToFileURL(join(REPO, 'node_modules/playwright-core/index.mjs')).href);
const BASE = process.env.BASE ?? 'http://localhost:4321';
const EDGE = [process.env.CHROME_PATH, 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find((p) => p && existsSync(p));
const browser = await chromium.launch({ executablePath: EDGE });
let fails = 0;
const bad = (w) => { if (w !== 1024) fails++; };
// Captions + bubbles shown, and caption plates, per width (phones swap London's bubble for a narrator caption).
const EXPECT = { 1440: { items: 23, plates: 6 }, 1024: { items: 23, plates: 6 }, 390: { items: 23, plates: 6 } };
// WIDTHS=1024 adds the tablet (1024x768, desktop beat): report only, its problems are listed but do not fail the run.
const WIDTHS = process.env.WIDTHS?.split(',').map(Number);

for (const [w, h, beatVh] of [[1440, 900, 22], [1024, 768, 22], [390, 844, 30]].filter(([w]) => (WIDTHS ? WIDTHS.includes(w) : w !== 1024))) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: 'no-preference' });
  const page = await ctx.newPage();
  const resp = await page.goto(`${BASE}/our-story/`, { waitUntil: 'networkidle' });
  if (!resp?.ok()) { console.log(`${w}: /our-story/ answered ${resp?.status()} FAIL`); bad(w); await ctx.close(); continue; }

  const r = await page.evaluate(async () => {
    const GENERIC = /^(cap|cap-t|fx|fx-.*|bubble|scene-bubble|tail-.*)$/;
    const scenes = [...document.querySelectorAll('.story-scene')];
    const shown = (e) => e.getClientRects().length > 0;
    const els = [...document.querySelectorAll('.story-scene .scene-text :is(.cap, .cap-t), .story-scene .scene-bubble')].filter(shown);
    const items = els.map((e) => {
      const t = e.cloneNode(true);
      t.querySelectorAll('.sr-only').forEach((s) => s.remove());
      return {
        id: `${scenes.indexOf(e.closest('.story-scene')) + 1}:${[...e.classList].filter((c) => !GENERIC.test(c)).pop() ?? e.className}`,
        bubble: e.matches('.scene-bubble'),
        words: t.textContent.trim().split(/\s+/).filter(Boolean).length,
      };
    });
    const plates = [...document.querySelectorAll('.story-scene .cap-plate')].filter(shown);
    const plateCaps = plates.map((p) => [...p.querySelectorAll(':is(.cap, .cap-t)')].filter(shown));
    const own = (e) => +getComputedStyle(e).opacity;
    // Its own opacity times its ancestors' (up to the scene); on = on screen in full and its stage pinned (top at 0).
    const eff = (e) => { let o = 1; for (let n = e; n && !n.matches('.story-scene'); n = n.parentElement) o *= own(n); return o; };
    const stages = els.map((e) => e.closest('.scene-stage'));
    const on = (e, i) => { const b = e.getBoundingClientRect(); return b.top >= 0 && b.bottom <= innerHeight && Math.abs(stages[i].getBoundingClientRect().top) <= 2; };
    const frame = () => new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));

    const vh = innerHeight / 100;
    const steps = Math.floor((document.documentElement.scrollHeight - innerHeight) / vh);
    const ops = els.map(() => []);
    const ons = els.map(() => []);
    // A plate gap: the plate up (>= 0.5) with every caption on it < 0.25, after one caption was shown and until the
    // next one rises (the plate's own entry and exit, with its first and last caption, are not gaps).
    const empty = plates.map(() => 0);
    const emptyRun = plates.map(() => 0);
    const seen = plates.map(() => false);
    for (let s = 0; s <= steps; s++) {
      scrollTo(0, s * vh);
      await frame();
      els.forEach((e, i) => { ops[i].push(eff(e)); ons[i].push(on(e, i)); });
      plates.forEach((p, i) => {
        const caps = plateCaps[i].map(own);
        if (own(p) < 0.5) { seen[i] = false; emptyRun[i] = 0; return; }
        if (caps.every((o) => o < 0.25)) { if (seen[i]) emptyRun[i]++; return; }
        empty[i] = Math.max(empty[i], emptyRun[i]);
        emptyRun[i] = 0;
        if (caps.some((o) => o >= 0.99)) seen[i] = true;
      });
    }
    // Longest fully-shown run; each exit fade's span (last >= 0.99 to first <= 0.01 after it).
    items.forEach((it, i) => {
      let run = 0;
      it.readable = 0;
      it.outs = [];
      it.hidden = ops[i].some((o) => o <= 0.01);
      ops[i].forEach((o, s) => {
        run = o >= 0.99 && ons[i][s] ? run + 1 : 0;
        it.readable = Math.max(it.readable, run);
        if (o >= 0.99 && ops[i][s + 1] < 0.99) {
          const k = ops[i].findIndex((x, j) => j > s && (x <= 0.01 || x >= 0.99));
          if (k > 0 && ops[i][k] <= 0.01) it.outs.push(k - s);
        }
      });
    });
    return {
      items,
      plates: plates.map((p, i) => ({ id: `${scenes.indexOf(p.closest('.story-scene')) + 1}:${[...p.classList].filter((c) => !/^(cap-plate|fx|fx-.*)$/.test(c)).pop()}`, emptyVh: empty[i] })),
      screens: document.documentElement.scrollHeight / innerHeight,
    };
  });

  console.log(`\n${w}x${h}  beat = ${beatVh}vh  page = ${r.screens.toFixed(1)} screens`);
  const ex = EXPECT[w];
  if (r.items.length !== ex.items || r.plates.length !== ex.plates) { console.log(`found ${r.items.length} captions/bubbles and ${r.plates.length} plates, expected ${ex.items} and ${ex.plates} FAIL`); bad(w); }
  console.log('id'.padEnd(26), 'words'.padStart(5), 'readable'.padStart(9), 'target'.padStart(7), 'spare'.padStart(6), 'min out'.padStart(8), ' pass');
  for (const it of r.items) {
    const target = (it.bubble ? Math.max(Math.ceil(it.words / 2), 2) : Math.ceil(it.words / 2)) * beatVh;
    const minOut = it.outs.length ? Math.min(...it.outs) : null;
    // Exit fades: >= half a beat, less 1vh for the step (the 0.99 and 0.01 marks sit just inside an eased range).
    const ok = it.hidden && it.readable >= target && (minOut === null || minOut >= beatVh / 2 - 1);
    if (!ok) bad(w);
    console.log(it.id.padEnd(26), String(it.words).padStart(5), `${it.readable}vh`.padStart(9), `${target}vh`.padStart(7), `${it.readable - target}`.padStart(6), (minOut === null ? '-' : `${minOut}vh`).padStart(8), ok ? ' ok' : it.hidden ? ' FAIL' : ' FAIL (never hidden: motion off?)');
  }
  for (const p of r.plates) {
    const ok = p.emptyVh <= 1;
    if (!ok) bad(w);
    console.log(`plate ${p.id}`.padEnd(26), `empty ${p.emptyVh}vh`.padStart(39), ok ? ' ok' : ' FAIL');
  }
  await ctx.close();
}

await browser.close();
console.log(fails ? `\n${fails} fail(s)` : '\nall pass');
process.exit(fails ? 1 : 0);
