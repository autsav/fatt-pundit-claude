// Foreground-plate cover probe (/our-story/). Run: BASE=http://localhost:4323 node docs/qa/story-motion/fg-probe.mjs  (STEP=0.25 for a quick pass)
//
// check.mjs can't see the depth foregrounds: .d-fg has pointer-events: none, and hit tests use boxes, not pixels. This
// turns hit testing back on for .d-fg only. Then, at 1440x900 and 390x844, every STEP (default 5%) of each scene, it takes
// every visible caption / bubble / place name. On a 5x5 grid over the element, for each fg plate painted ABOVE it there
// (elementsFromPoint order), it reads that plate's real pixel alpha. Any alpha > 0 is a cover. Exit 1 on any cover.
import { pathToFileURL, fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const { chromium } = await import(pathToFileURL(join(REPO, 'node_modules/playwright-core/index.mjs')).href);
const BASE = process.env.BASE ?? 'http://localhost:4321';
const STEP = +(process.env.STEP ?? 0.05);
const EDGE = [process.env.CHROME_PATH, 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find((p) => p && existsSync(p));
const browser = await chromium.launch({ executablePath: EDGE });
const covers = [];
let samples = 0;
for (const [w, h] of [[1440, 900], [390, 844]]) {
  const page = await (await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: 'no-preference' })).newPage();
  await page.goto(`${BASE}/our-story/`, { waitUntil: 'networkidle' });
  await page.addStyleTag({ content: '.story-scene .d-fg { pointer-events: auto !important; }' });
  const scenes = await page.evaluate(() => [...document.querySelectorAll('.story-scene')].map((s) => s.getAttribute('aria-label')));
  for (let i = 0; i < scenes.length; i++) for (let p = 0; p <= 1.0001; p += STEP) {
    await page.evaluate(([i, p]) => { const el = document.querySelectorAll('.story-scene')[i];
      scrollTo(0, Math.round(el.getBoundingClientRect().top + scrollY + p * (el.offsetHeight - innerHeight))); }, [i, p]);
    await page.waitForFunction((i) => [...document.querySelectorAll('.story-scene')[i].querySelectorAll('img')].every((m) => m.complete), i, { timeout: 10000 }).catch(() => {});
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 120)))));
    const hits = await page.evaluate((i) => {
      const scene = document.querySelectorAll('.story-scene')[i];
      const canv = new Map();
      const alphaAt = (img, x, y) => {
        const r = img.getBoundingClientRect();
        let c = canv.get(img);
        if (!c) { c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight; c.getContext('2d').drawImage(img, 0, 0); canv.set(img, c); }
        const px = Math.min(c.width - 1, Math.max(0, Math.floor((x - r.left) / r.width * c.width)));
        const py = Math.min(c.height - 1, Math.max(0, Math.floor((y - r.top) / r.height * c.height)));
        return c.getContext('2d').getImageData(px, py, 1, 1).data[3];
      };
      const shown = (e) => { for (let n = e; n; n = n.parentElement) if (+getComputedStyle(n).opacity < 0.05) return false; return true; };
      const out = [];
      for (const t of scene.querySelectorAll('.cap-t, .bubble, .scene-place, .scene-credit')) {
        if (+getComputedStyle(t).opacity < 0.5) continue;
        const b = t.getBoundingClientRect();
        let max = 0;
        for (let gx = 0; gx <= 4; gx++) for (let gy = 0; gy <= 4; gy++) {
          const x = b.left + b.width * (0.05 + 0.225 * gx), y = b.top + b.height * (0.05 + 0.225 * gy);
          const stack = document.elementsFromPoint(x, y);
          const k = stack.findIndex((e) => t.contains(e));
          for (const e of stack.slice(0, k < 0 ? stack.length : k)) if (e.tagName === 'IMG' && e.classList.contains('d-fg') && shown(e)) max = Math.max(max, alphaAt(e, x, y));
        }
        out.push({ cls: [...t.classList].pop(), max });
      }
      return out;
    }, i);
    samples += hits.length;
    for (const t of hits) if (t.max > 0) covers.push(`${w} ${scenes[i]} ${p.toFixed(2)}: ${t.cls} under fg alpha ${t.max}`);
  }
}
await browser.close();
console.log(`${samples} text samples checked`);
for (const c of covers) console.log(c);
console.log(covers.length ? `${covers.length} cover(s)` : 'no fg plate covers any caption or bubble');
process.exit(covers.length ? 1 : 0);
