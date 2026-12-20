// The built homepage, "the story in tiles": reads dist/index.html, so run `npm run build` first (npm run verify does).
import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { roomsIntro } from '../../src/lib/home3d/beats';
import { listCta } from '../../src/lib/waitlist';
import branches from '../../src/data/branches.json';
import { chapters, truthText, STORY_LEDE } from '../../src/data/story';

const read = (p: string) => readFileSync(new URL(`../../dist${p}`, import.meta.url), 'utf8');
const html = read('/index.html');
const sohoMenu = read('/soho/menu/index.html');
const unescape = (s: string) => s.replace(/&amp;/g, '&').replace(/&#39;|&#x27;/g, "'").replace(/&quot;/g, '"');
const text = (s: string) => unescape(s.replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ');
const css = [...html.matchAll(/<link\b[^>]*\bhref="(\/_astro\/[^"]+\.css)"/g)].map((m) => read(m[1]))
  .concat([...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1])).join('\n');
// An element's outer HTML from its opening tag (balanced on the same tag name).
const outer = (from: string, open: RegExp) => {
  const m = from.match(open);
  if (!m) return '';
  const tag = m[0].match(/^<(\w+)/)![1];
  const re = new RegExp(`<${tag}\\b|</${tag}>`, 'g');
  re.lastIndex = m.index! + m[0].length;
  let depth = 1;
  for (let t; (t = re.exec(from)); ) if ((depth += t[0][1] === '/' ? -1 : 1) === 0) return from.slice(m.index, re.lastIndex);
  return '';
};
const rooms = (branches as any[]).filter((b) => b.id === 'soho' || b.id === 'covent-garden').sort((a, b) => a.order - b.order);
const dubai = (branches as any[]).find((b) => b.id === 'dubai');
const hero = outer(html, /<section\b[^>]*\bid="hero"[^>]*>/);
const band = outer(html, /<ul\b[^>]*\bid="today"[^>]*>/);
const roomsSec = outer(html, /<section\b[^>]*\bid="rooms"[^>]*>/);
const book = outer(html, /<section\b[^>]*\bid="book"[^>]*>/);

describe('hero: scroll film', () => {
  it('holds six silent films, hidden from assistive tech; only the first has a poster and none a src (loaded by script)', () => {
    const vids = hero.match(/<video\b[^>]*>/g) ?? [];
    expect(vids).toHaveLength(6);
    for (const v of vids) {
      expect(v).toMatch(/\bmuted\b/);
      expect(v).toMatch(/\bplaysinline\b/);
      expect(v).toContain('aria-hidden="true"');
      expect(v).toContain('preload="none"');
      expect(v).not.toMatch(/\s(src|autoplay|loop)[\s=>]/);
      expect(v).toMatch(/data-poster="\/_astro\/[^"]+\.webp"/);
    }
    expect(vids.filter((v) => /\sposter=/.test(v))).toHaveLength(1);
    expect(vids[0]).toMatch(/\sposter=/);
  });

  it('preloads the first poster (the LCP image) and ships every film file', () => {
    const poster = hero.match(/\sposter="([^"]+)"/)![1];
    expect(html).toMatch(new RegExp(`<link\\b(?=[^>]*rel="preload")(?=[^>]*href="${poster.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}")[^>]*>`));
    for (const id of [...hero.matchAll(/data-film="([^"]+)"/g)].map((m) => m[1])) {
      expect(() => read(`/video/home/${id}.mp4`), id).not.toThrow();
      expect(() => read(`/video/home/scrub/${id}.mp4`), id).not.toThrow();
    }
  });

  it('names the place once (h1), says what it is, and offers Book a table and Menus', () => {
    expect(html.match(/<h1\b/g)).toHaveLength(1);
    expect(text(outer(hero, /<h1\b[^>]*>/)).trim()).toBe('Fatt Pundit');
    expect(text(hero)).toContain(STORY_LEDE);
    expect(hero).toMatch(/<a\b(?=[^>]*\bdata-book="")[^>]*>\s*Book a table/);
    expect(hero).toMatch(/<a\b(?=[^>]*\bdata-menus-open\b)[^>]*>\s*Menus/);
  });

  it('takes the tall track only under html[data-film]; without it the later story lines are not shown', () => {
    const flat = css.replace(/\[data-astro-cid-\w+\]/g, '');
    expect(flat).toMatch(/html\[data-film\] \.film\s*\{[^}]*height:\s*600svh/);
    expect(flat).toMatch(/\.cap:not\(:first-child\)\s*\{[^}]*display:\s*none/);
    expect(hero).toMatch(/dataset\.film\s*=/);
    expect(hero).toMatch(/prefers-reduced-motion: reduce/);
    expect(hero).toMatch(/saveData/);
  });

  it('moves pictures and words only when motion is allowed and not paused', () => {
    // Every rule that runs one of the homepage's scroll-driven keyframes is switched off by Pause motion.
    const own = [...css.matchAll(/([^{}]+)\{([^{}]*animation-name:\s*home-(?:drift|rise|settle)\b[^{}]*)\}/g)];
    expect(own).toHaveLength(3);
    for (const m of own) { expect(m[1]).toContain(':not([data-motion=paused])'); expect(m[2]).toMatch(/animation-timeline:\s*view\(\)/); }
  });
});

describe('homepage content', () => {
  it('skips to the rooms band, which gives each room open-now and names Dubai as opening soon', () => {
    expect(html).toMatch(/<a\b(?=[^>]*class="skip")(?=[^>]*href="#today")[^>]*>/);
    expect(band.match(/data-open-now\b/g)).toHaveLength(rooms.length);
    for (const b of rooms) expect(band, b.id).toContain(`href="#room-${b.id}"`);
    expect(band).toContain('href="/dubai/"');
    expect(text(band)).toContain('Opening soon');
  });

  it('keeps the header targets (#hero, #rooms)', () => {
    expect(hero).not.toBe('');
    expect(roomsSec).not.toBe('');
  });

  it('starts the floating Book hidden, shown only by its script, with room for it at the end of the page', () => {
    expect(html).toMatch(/<a\b(?=[^>]*\bdata-fab\b)(?=[^>]*\bdata-hidden\b)(?=[^>]*\bdata-book\b)[^>]*>/);
    expect(css).toMatch(/html\.js[^{]*\.book-fab[^{]*\[data-hidden\]\s*\{[^}]*visibility:\s*hidden/);
    expect(css).toMatch(/scroll-padding-bottom/);
  });

  it('links no PDFs and uses none of the banned filler words', () => {
    expect(html).not.toMatch(/href="[^"]*\.pdf(\?[^"]*)?(#[^"]*)?"/i);
    const t = text(html).toLowerCase();
    for (const w of ['made with love', 'made with care', 'freshest', 'authentic', 'crafted', 'culinary journey', 'elevated']) expect(t, w).not.toContain(w);
  });

  it("links Food, Drinks and Desserts to the room's HTML menu sections", () => {
    const kitchen = outer(html, /<section\b[^>]*\bid="kitchen"[^>]*>/);
    const links = [...kitchen.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)].map((m) => m[1]);
    expect(links).toEqual(['/soho/menu/#a-la-carte', '/soho/menu/#drinks', expect.stringMatching(/^\/soho\/menu\/#a-la-carte-s\d+$/)]);
    for (const l of links) expect(sohoMenu, l).toContain(`id="${l.split('#')[1]}"`);
  });

  it('says what the name means as the restaurant tells it; every year is backed by a story.ts truth note', () => {
    const name = text(outer(html, /<section\b[^>]*\bid="name"[^>]*>/));
    expect(name).toContain('a common Chinese surname');
    expect(name).toContain('a learned man, a scholar');
    const years = outer(html, /<ul\b[^>]*class="[^"]*\byears\b[^"]*"[^>]*>/);
    expect([...years.matchAll(/<b[^>]*>([^<]+)<\/b>/g)].map((m) => m[1])).toEqual(['1770s', '1800s', 'Early 1900s', '1924']);
    const truth = chapters.map(truthText).join(' ');
    for (const n of ['1770s', 'Tiretta Bazar', 'Tangra', 'Nanking', '1924']) expect(truth, n).toContain(n);
    expect(html).toContain('href="/our-story/"');
  });

  it('plays the strip one film at a time: five buttons, the first pressed, films hidden from assistive tech', () => {
    const strip = outer(html, /<div\b[^>]*\bdata-strip\b[^>]*>/);
    const panels = strip.match(/<button\b[^>]*>/g) ?? [];
    expect(panels).toHaveLength(5);
    expect(panels.map((p) => p.match(/aria-pressed="(\w+)"/)?.[1])).toEqual(['true', 'false', 'false', 'false', 'false']);
    for (const v of strip.match(/<video\b[^>]*>/g) ?? []) { expect(v).toContain('aria-hidden="true"'); expect(v).toContain('preload="none"'); expect(v).not.toMatch(/\sautoplay[\s=>]/); }
  });

  it('ends on the big Book with groups', () => {
    expect(book).toMatch(/<a\b(?=[^>]*\bdata-book=""\s*)[^>]*>\s*Book a table/);
    expect(book).toContain('href="/groups/"');
  });
});

describe('rooms: three doors', () => {
  const doors = [...roomsSec.matchAll(/<article\b[^>]*>/g)].map((m) => outer(roomsSec, new RegExp(m[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))));

  it('builds the intro from branch data', () => {
    expect(text(roomsSec)).toContain(roomsIntro(rooms, dubai));
  });

  it('has soho, covent-garden, dubai, each with name, address, status and booking', () => {
    expect(doors.map((s) => s.match(/\bid="room-([\w-]+)"/)?.[1])).toEqual(['soho', 'covent-garden', 'dubai']);
    const list = listCta({ id: 'dubai', shortName: 'Dubai' });
    doors.forEach((s, i) => {
      const b = i < 2 ? rooms[i] : dubai;
      const t = text(s);
      expect(s, b.id).toMatch(new RegExp(`<h3\\b[^>]*>\\s*<a\\b[^>]*href="/${b.id}/"`));
      expect(s, b.id).toMatch(/<img\b(?=[^>]*\balt="Illustration of [^"]+")[^>]*>/);
      if (i < 2) {
        expect(t, b.id).toContain(b.address.street);
        expect(s.match(/data-open-now\b/g)?.length, b.id).toBe(1);
        expect(s.match(new RegExp(`<a\\b[^>]*data-book="${b.id}"`, 'g'))?.length, b.id).toBe(1);
        expect(t, b.id).toContain(`Book ${b.shortName}`);
      } else {
        expect(t).toContain(list.label);
        expect(t).toContain('Opening soon');
        expect(unescape(s)).toContain(list.href);
      }
    });
  });

  it('nests no link in a link', () => {
    for (const s of doors) for (const a of s.matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/g)) expect(a[1]).not.toMatch(/<a\b/);
  });
});
