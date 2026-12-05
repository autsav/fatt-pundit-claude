// The built homepage (Task 4): reads dist/index.html, so run `npm run build` first (npm run verify does).
import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { BEAT_IDS } from '../../src/lib/home3d/stations';
import { CUISINE_DISH_IDS } from '../../src/lib/home3d/beats';
import { formatPrice } from '../../src/lib/format';
import { listCta } from '../../src/lib/waitlist';
import dishes from '../../src/data/dishes.json';

const html = readFileSync(new URL('../../dist/index.html', import.meta.url), 'utf8');
const unescape = (s: string) => s.replace(/&amp;/g, '&').replace(/&#39;|&#x27;/g, "'").replace(/&quot;/g, '"');
const text = (s: string) => unescape(s.replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ');

// Each beat runs from its <section data-beat> to the next beat (the last to the final </section> in <main>).
const starts = [...html.matchAll(/<section\b[^>]*\bdata-beat="([^"]+)"/g)];
const lastEnd = html.lastIndexOf('</section>', html.indexOf('</main>')) + '</section>'.length;
const beats = Object.fromEntries(starts.map((m, i) => [m[1], html.slice(m.index, starts[i + 1]?.index ?? lastEnd)]));
const attrs = (m: RegExpMatchArray) => m[0];

describe('homepage beats (dist/index.html)', () => {
  it('has the seven beats in order, each a section with its id, an h2 and a poster', () => {
    expect(starts.map((m) => m[1])).toEqual([...BEAT_IDS]);
    for (const m of starts) expect(attrs(m)).toContain(`id="${m[1]}"`);
    for (const id of BEAT_IDS) {
      expect(beats[id], id).toMatch(/<h2\b/);
      expect(beats[id], id).toMatch(/<img\b[^>]*\bdata-poster\b/);
    }
  });

  it('starts <main> with #home3d-root', () => {
    expect(html).toMatch(/<main\b[^>]*>\s*<div\b[^>]*\bid="home3d-root"/);
  });

  it('puts the essentials for both London rooms and the Dubai list in the hero', () => {
    const wok = beats.wok;
    const strip = wok.slice(wok.indexOf('data-essentials'));
    expect(wok).toContain('data-essentials');
    for (const [id, street] of [['soho', '77 Berwick Street'], ['covent-garden', '6 Maiden Lane']]) {
      expect(strip, id).toContain(street);
      expect(strip, id).toContain(`href="/${id}/menu/"`);
      expect(strip, id).toMatch(new RegExp(`data-book="${id}"`));
    }
    expect(strip.match(/data-open-now\b/g)?.length ?? 0).toBeGreaterThanOrEqual(2);
    expect(unescape(strip)).toContain(`href="${listCta({ id: 'dubai', shortName: 'Dubai' }).href}"`);
  });

  it('puts the essentials before the hero pictures (first screen on phones)', () => {
    expect(beats.wok.indexOf('data-essentials')).toBeLessThan(beats.wok.search(/<img\b/));
  });

  it('lets the floating Book step aside over the essentials', () => {
    expect(beats.wok).toMatch(/<div\b(?=[^>]*\bdata-essentials\b)(?=[^>]*\bdata-fab-hide\b)[^>]*>/);
  });

  it('keeps a Book control outside every beat (the floating button)', () => {
    let rest = html;
    for (const id of BEAT_IDS) rest = rest.replace(beats[id], '');
    expect(rest).toMatch(/<a\b(?=[^>]*\bdata-fab\b)(?=[^>]*\bdata-book\b)[^>]*>/);
  });

  it('links no PDFs', () => {
    expect(html).not.toMatch(/href="[^"]*\.pdf(\?[^"]*)?(#[^"]*)?"/i);
  });

  it('uses none of the banned filler words', () => {
    const t = text(html).toLowerCase();
    for (const w of ['made with love', 'made with care', 'freshest', 'authentic', 'crafted', 'culinary journey', 'elevated']) {
      expect(t, w).not.toContain(w);
    }
  });

  it('prints each cuisine dish with its price', () => {
    const cuisine = text(beats.cuisine);
    for (const id of CUISINE_DISH_IDS) {
      const d = (dishes as { id: string; name: string; price?: { GBP?: number } }[]).find((x) => x.id === id)!;
      expect(cuisine).toContain(d.name);
      expect(cuisine).toContain(formatPrice(d.price, 'GBP')!);
    }
  });

  it('has none of the old scenes', () => {
    expect(html).not.toMatch(/data-doors|data-sweet|class="hero rain"/);
  });
});
