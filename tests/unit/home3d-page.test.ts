// The built homepage (Tasks 4, 7): reads dist/index.html, so run `npm run build` first (npm run verify does).
import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { SCENE_IDS } from '../../src/lib/home3d/scene-ids';
import { heroLine, heroVideoLabel, roomsIntro } from '../../src/lib/home3d/beats';
import heroVideo from '../../src/data/hero-video.json';
import { listCta } from '../../src/lib/waitlist';
import dishes from '../../src/data/dishes.json';
import branches from '../../src/data/branches.json';
import { chapters, truthText } from '../../src/data/story';

const sohoMenu = readFileSync(new URL('../../dist/soho/menu/index.html', import.meta.url), 'utf8');

const html = readFileSync(new URL('../../dist/index.html', import.meta.url), 'utf8');
const unescape = (s: string) => s.replace(/&amp;/g, '&').replace(/&#39;|&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&#183;|&middot;/g, '·');
const text = (s: string) => unescape(s.replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ');

// Each scene runs from its <section data-scene> to the next scene (the last to the final </section> in <main>).
const starts = [...html.matchAll(/<section\b[^>]*\bdata-scene="([^"]+)"/g)];
const lastEnd = html.lastIndexOf('</section>', html.indexOf('</main>')) + '</section>'.length;
const scenes = Object.fromEntries(starts.map((m, i) => [m[1], html.slice(m.index, starts[i + 1]?.index ?? lastEnd)]));
// The homepage's stylesheets: every linked /_astro/*.css plus inline <style>.
const css = [...html.matchAll(/<link\b[^>]*\bhref="(\/_astro\/[^"]+\.css)"/g)]
  .map((m) => readFileSync(new URL(`../../dist${m[1]}`, import.meta.url), 'utf8'))
  .concat([...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]))
  .join('\n');
const rooms = (branches as any[]).filter((b) => b.id === 'soho' || b.id === 'covent-garden').sort((a, b) => a.order - b.order);
const dubai = (branches as any[]).find((b) => b.id === 'dubai');
const caption = (id: string) => chapters.flatMap((c) => c.panels).find((p) => p.id === id)!.caption;
const textOf = (cls: string, from = html) => text(from.match(new RegExp(`<p\\b[^>]*class="[^"]*\\b${cls}\\b[^"]*"[^>]*>([\\s\\S]*?)</p>`))?.[1] ?? '').trim();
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

const hero = scenes.hero ?? '';
const video = outer(hero, /<div\b[^>]*\bdata-video-box\b[^>]*>/);
const band = outer(hero, /<div\b[^>]*\bdata-band\b[^>]*>/);

describe('homepage scenes (dist/index.html)', () => {
  it('has the six scenes in order, each a section with its id and a heading', () => {
    expect(starts.map((m) => m[1])).toEqual([...SCENE_IDS]);
    for (const m of starts) expect(m[0]).toContain(`id="${m[1]}"`);
    expect(hero).toMatch(/<h1\b/);
    for (const id of SCENE_IDS.slice(1)) expect(scenes[id], id).toMatch(/<h2\b/);
  });

  it('has no 3D root, canvas or WebGL', () => {
    expect(html).not.toMatch(/home3d-root|<canvas\b|three\.module|webgl/i);
  });

  it('gives every scene but the hero layers with a depth, and pins the stamps and the route', () => {
    for (const id of SCENE_IDS.slice(1).filter((x) => x !== 'cuisine' && x !== 'rooms')) expect(scenes[id], id).toMatch(/\bdata-depth="[\d.]+"/);
    for (const id of ['stamps', 'route']) expect(scenes[id], id).toMatch(/class="[^"]*\bscene-track\b/);
  });

  it('pins and moves only when the runtime allows it ([data-px]: not reduced motion, not paused)', () => {
    expect(css).toMatch(/\[data-px\][^{]*\.scene-stage[^{]*\{[^}]*position:\s*sticky/);
    expect(css).not.toMatch(/(^|[},])\s*\.scene-stage\s*\{[^}]*position:\s*sticky/);
    // The early switch (index.astro): reduced motion or Pause motion leave [data-px] off.
    expect(html).toMatch(/prefers-reduced-motion: reduce\)'\)\.matches && document\.documentElement\.dataset\.motion !== 'paused'\) document\.documentElement\.dataset\.px = ''/);
  });
});

describe('hero: video and band', () => {
  it('plays a muted looping food & drinks video with a poster, mp4 + webm sources and a label', () => {
    const tag = video.match(/<video\b[^>]*>/)?.[0] ?? '';
    for (const a of ['muted', 'playsinline', 'loop', 'autoplay']) expect(tag, a).toMatch(new RegExp(`\\b${a}\\b`));
    expect(tag).toMatch(/\bposter="[^"]+"/);
    expect(tag).toMatch(/\baria-label="[^"]{12,}"/);
    expect(video).toMatch(/<source\b(?=[^>]*src="\/video\/hero-1080\.mp4")(?=[^>]*type="video\/mp4")(?=[^>]*media="\(min-width: 768px\)")[^>]*>/);
    expect(video).toMatch(/<source\b(?=[^>]*src="\/video\/hero-720\.mp4")(?=[^>]*type="video\/mp4")[^>]*>/);
    expect(video).toMatch(/<source\b(?=[^>]*src="\/video\/hero\.webm")(?=[^>]*type="video\/webm")[^>]*>/);
    // VP9 first (browsers that can't play it skip on type); phones fall through to the 720p mp4.
    const srcs = [...video.matchAll(/<source\b[^>]*src="([^"]+)"/g)].map((m) => m[1]);
    expect(srcs).toEqual(['/video/hero.webm', '/video/hero-1080.mp4', '/video/hero-720.mp4']);
  });

  it('labels the video with what it shows, uses the real poster, and loads only metadata up front', () => {
    const tag = video.match(/<video\b[^>]*>/)?.[0] ?? '';
    const name = (id: string) => (dishes as { id: string; name: string }[]).find((d) => d.id === id)!.name;
    expect(unescape(tag)).toContain(`aria-label="${heroVideoLabel(heroVideo, name)}"`);
    expect(tag).toMatch(/\bposter="\/_astro\/hero-poster\.[^"]+"/);
    expect(tag).toMatch(/\bpreload="metadata"/);
    expect(html).toMatch(/<link\b(?=[^>]*rel="preload")(?=[^>]*href="\/_astro\/hero-poster\.[^"]+")(?=[^>]*fetchpriority="high")[^>]*>/);
  });

  it('keeps a working pause without JavaScript: native controls in the HTML, removed by the inline script', () => {
    expect(video.match(/<video\b[^>]*>/)?.[0]).toMatch(/\bcontrols\b/);
    expect(hero).toMatch(/v\.controls = false; v\.removeAttribute\('controls'\)/);
    expect(css).toMatch(/html:not\(\.js\)[^{]*\.video-toggle[^{]*\{[^}]*display:\s*none/);
  });

  it('has a visible, labelled pause/play button on the film', () => {
    expect(video).toMatch(/<button\b(?=[^>]*\bdata-video-toggle\b)(?=[^>]*aria-label="Pause video")[^>]*>/);
  });

  it('puts the video button right after the title line in the DOM (focus order = visual order)', () => {
    const what = hero.indexOf('band-what'), toggle = hero.indexOf('data-video-toggle'), list = hero.indexOf('band-rooms');
    expect(what).toBeGreaterThan(-1);
    expect(toggle).toBeGreaterThan(what);
    expect(toggle).toBeLessThan(list);
  });

  it('does not autoplay on Save-Data (poster + Play)', () => {
    expect(hero).toMatch(/navigator\.connection[\s\S]{0,40}saveData/);
  });

  it('titles the film like a title sequence (namemark and line over a scrim); the band is a sibling after it', () => {
    expect(video).not.toBe('');
    expect(band).not.toBe('');
    expect(video).not.toContain('data-band');
    expect(css).toMatch(/\.hero-video[^{]*::?after\s*\{[^}]*linear-gradient/);
  });

  it('says what Fatt Pundit is on the film, with Book a table and Menus; the band gives each room open-now', () => {
    expect(video).toMatch(/<h1\b[^>]*>[\s\S]*class="namemark[\s\S]*<\/h1>/);
    expect(video).toMatch(/role="img"[^>]*aria-label="Fatt Pundit"|aria-label="Fatt Pundit"[^>]*role="img"/);
    expect(textOf('band-what', video)).toBe(heroLine(rooms));
    expect(heroLine(rooms)).toBe('Indo-Chinese restaurant · Soho & Covent Garden');
    // One Book and one Menus on the film (the booking panel and the Menus sheet), not one per room in the band.
    expect(video).toMatch(/<a\b(?=[^>]*\bdata-book="")[^>]*>Book a table<\/a>/);
    expect(video).toMatch(/<a\b(?=[^>]*\bdata-menus-open\b)[^>]*>Menus<\/a>/);
    expect(band).not.toMatch(/data-book=/);
    expect(band.match(/data-open-now\b/g)?.length ?? 0).toBe(rooms.length);
  });

  it('names Dubai in the band as opening soon, linked to its page', () => {
    expect(band).toContain('href="/dubai/"');
    expect(band).toContain('Opening soon');
  });

  it('links each room name in the band to its card in Rooms (address and hours live there only)', () => {
    expect(hero).not.toContain('data-essentials');
    for (const b of rooms) {
      expect(band, b.id).toContain(`href="#room-${b.id}"`);
      expect(html, b.id).toMatch(new RegExp(`<(li|article)\\b[^>]*\\bid="room-${b.id}"`));
    }
  });

  it('lets the floating Book step aside over the band', () => {
    expect(band).toMatch(/^<div\b[^>]*\bdata-fab-hide\b/);
  });
});

describe('homepage content', () => {
  it('starts the floating Book hidden (the band is the first screen), shown only by its script', () => {
    expect(html).toMatch(/<a\b(?=[^>]*\bdata-fab\b)(?=[^>]*\bdata-hidden\b)[^>]*>/);
    expect(css).toMatch(/html\.js[^{]*\.book-fab[^{]*\[data-hidden\]\s*\{[^}]*visibility:\s*hidden/);
  });

  it('keeps a Book control outside every scene (the floating button)', () => {
    let rest = html;
    for (const id of SCENE_IDS) rest = rest.replace(scenes[id], '');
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

  it("links FOOD, DRINKS and DESSERTS to the room's HTML menu sections", () => {
    const links = [...scenes.cuisine.matchAll(/<a\b[^>]*\bclass="word"[^>]*\bhref="([^"]+)"/g)].map((m) => m[1]);
    expect(links).toEqual(['/soho/menu/#a-la-carte', '/soho/menu/#drinks', '/soho/menu/#a-la-carte-s6']);
    expect([...scenes.cuisine.matchAll(/<span class="word-text"[^>]*>\s*(\w+)/g)].map((m) => m[1])).toEqual(['Food', 'Drinks', 'Desserts']);
    expect(scenes.cuisine).not.toMatch(/\.pdf/i);
    for (const l of links) expect(sohoMenu, l).toContain(`id="${l.split('#')[1]}"`);
  });

  it('repeats no menu or room detail', () => {
    expect(scenes.cuisine).not.toMatch(/£|stack-|<abbr/);
    for (const b of rooms) expect(text(scenes.cuisine), b.id).not.toContain(b.address.street);
  });

  it('hides each reel from assistive tech, with lazy sized photos and empty alts', () => {
    const reels = [...scenes.cuisine.matchAll(/<span class="reel"[^>]*>([\s\S]*?)<\/span>/g)];
    expect(reels).toHaveLength(3);
    for (const r of reels) {
      expect(r[0]).toContain('aria-hidden="true"');
      const imgs = [...r[1].matchAll(/<img\b[^>]*>/g)].map((m) => m[0]);
      expect(imgs.length).toBeGreaterThanOrEqual(3);
      for (const i of imgs) expect(i).toMatch(/alt(?:="")?(?=[^>]*loading="lazy")(?=[^>]*width=)(?=[^>]*height=)/);
    }
  });

  it('flicks slower than 3 changes a second, and stills under reduced or paused motion', () => {
    const step = css.match(/--step:\s*([\d.]+)(m?s)/)!;
    expect(Number(step[1]) * (step[2] === 's' ? 1000 : 1)).toBeGreaterThanOrEqual(334);
    expect(css).toMatch(/html\[data-motion=["']?paused["']?\][^{]*\.reel[^{]*img[^{]*\{[^}]*animation:\s*none/);
  });

  it('no scene has more than 8 moving layers or more than one counter', () => {
    for (const [id, h] of Object.entries(scenes)) {
      expect(h.match(/\bdata-depth=/g)?.length ?? 0, id).toBeLessThanOrEqual(8);
      expect(h.match(/\bdata-counter\b/g)?.length ?? 0, id).toBeLessThanOrEqual(1);
    }
  });

  it('has none of the old scenes', () => {
    expect(html).not.toMatch(/data-doors|data-sweet|class="hero rain"|data-beat=/);
  });

  // Strict B3 (design REVISION 2): American Typewriter + Lora only, the five brand colours and their tones.
  it('ships no Bricolage', () => {
    expect(css.length).toBeGreaterThan(1000);
    expect(html + css).not.toMatch(/bricolage/i);
  });

  it('links each room card, Dubai included, to its branch page', () => {
    for (const id of ['soho', 'covent-garden', 'dubai']) expect(scenes.rooms, id).toMatch(new RegExp(`<h3\\b[^>]*class="[^"]*room-name[^"]*"[^>]*>\\s*<a\\b[^>]*href="/${id}/"`));
  });

  it('asks for compositor layers only while the parallax runs ([data-px])', () => {
    const rules = [...css.matchAll(/([^{}]+)\{[^}]*will-change:\s*transform[^}]*\}/g)].map((m) => m[1].trim());
    const home = rules.filter((r) => /\.(plate|plate-mount|sticker|book-paper)\b/.test(r));
    expect(home.length).toBeGreaterThan(0);
    for (const r of home) expect(r).toContain('[data-px]');
  });

  it('builds the rooms intro from branch data, with a card per room and the Dubai list', () => {
    expect(text(scenes.rooms)).toContain(roomsIntro(rooms, dubai));
    for (const b of rooms) expect(scenes.rooms, b.id).toMatch(new RegExp(`data-book="${b.id}"`));
    expect(unescape(scenes.rooms)).toContain(listCta({ id: 'dubai', shortName: 'Dubai' }).href);
  });

  it('stamps use the greaseproof wrap: tiled ground, square labels, one counter tag', () => {
    const st = scenes.stamps;
    const wrap = outer(st, /<div\b[^>]*class="[^"]*\bstamps-wrap\b[^"]*"[^>]*>/);
    expect(wrap).toContain('aria-hidden="true"');
    expect(wrap).toContain('data-depth="0.2"');
    expect(wrap).toMatch(/data-cap=(""|'')/);
    expect(Number(wrap.match(/data-travel="([^"]+)"/)?.[1])).toBeGreaterThan(0);
    expect(wrap).toContain('--tile:url(');
    expect(st.match(/\bdata-counter\b/g)?.length ?? 0).toBe(1);
    expect(outer(st, /<div\b[^>]*class="[^"]*\bsticker--r\b[^"]*"[^>]*>/)).toContain('data-counter');
    // The logo stamps are never rotated; every text block sits on a solid surface (brand black for the negative logos), never the bare tile.
    const rule = (sel: string) => [...css.replace(/\[data-astro-cid-\w+\]/g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter((m) => m[1].includes(sel)).map((m) => m[2]).join(';');
    expect(rule('.plate-mount')).not.toMatch(/(^|;)\s*(rotate|transform|scale)\s*:/);
    // The logo never leaves its black stamp: the glide is on the stamp card, never on the logo mount (guidelines p.16).
    expect(st.match(/<figure\b[^>]*class="plate plate--[lr]"[^>]*data-travel="meet"/g)?.length).toBe(2);
    for (const m of st.match(/<div\b[^>]*class="plate-mount"[^>]*>/g) ?? []) expect(m).not.toMatch(/data-travel|data-depth/);
    // The wrap is positioned, so the content wrapper must be too, or the tile paints over the title and link.
    expect(rule('.stamps')).toMatch(/(^|;)\s*position:\s*relative/);
    expect(rule('.stamps-wrap')).toMatch(/position:\s*absolute/);
    for (const sel of ['.plate-words', '.stamps-title', '.stamps-more a']) expect(rule(sel), sel).toMatch(/background:\s*var\(--color-(paper(-light)?|ink)\)/);
    // Negative (tiger orange) logos on the dark ground, as the B3 guidelines require (p.15).
    expect(st).toMatch(/<img\b[^>]*logo-stamp-negative-fatt/);
    expect(st).toMatch(/<img\b[^>]*logo-stamp-negative-pundit/);
  });

  it('says what the name really means (stamps), the real history after the route', () => {
    // The restaurant's own explanation (fattpundit.co.uk, About), not the illustrated tale's captions.
    const st = text(scenes.stamps);
    expect(st).toContain('A common Chinese surname');
    expect(st).toContain('a learned man, a scholar');
    expect(st).not.toContain(caption('p01-harbour'));
    // Each stamp is a figure with its own words; the stickers are decoration; the scene leads on to the full tale.
    expect(scenes.stamps.match(/<figure\b[^>]*class="[^"]*\bplate\b/g)?.length ?? 0).toBe(2);
    for (const m of scenes.stamps.match(/<div\b[^>]*class="[^"]*\bsticker\b[^"]*"[^>]*>/g) ?? []) expect(m).toContain('aria-hidden="true"');
    expect(scenes.stamps).toContain('href="/our-story/"');
    // The route is the real history on gold land over an ink sea (G2): two framed paintings, then a gold voyage line
    // across the sea band with four dated stops; the ship sails it to 1924 (its static place), the line draws behind.
    const r = text(scenes.route);
    expect(text(outer(scenes.route, /<h2\b[^>]*>/)).trim()).toBe('From Canton to Tangra');
    expect(outer(scenes.route, /<h2\b[^>]*>/)).toContain('id="route-title"');
    const arts = scenes.route.match(/<figure\b[^>]*class="[^"]*\bhistory-art\b[^"]*"[^>]*>/g) ?? [];
    expect(arts.length).toBe(2);
    for (const f of arts) expect(f).toMatch(/data-axis="x"/);
    expect(scenes.route.match(/<img\b[^>]*alt="Watercolour of [^"]+"/g)?.length).toBe(2);
    expect(scenes.route).toMatch(/class="[^"]*\bhistory-sea\b[^"]*"[^>]*data-depth=/);
    const ol = outer(scenes.route, /<ol\b[^>]*class="[^"]*\bhistory-stops\b[^"]*"[^>]*>/);
    const lis = ol.match(/<li\b[\s\S]*?<\/li>/g) ?? [];
    expect(lis.map((l) => text(l.match(/class="stop-year"[^>]*>([^<]*)</)![1]))).toEqual(['1770s', '1800s', 'Early 1900s', '1924']);
    expect(lis[3]).toContain('is-now');
    expect(scenes.route.match(/<circle\b[^>]*class="[^"]*\bline-stop\b/g)?.length).toBe(4);
    expect(scenes.route.match(/line-stop--now/g)?.length).toBe(1);
    expect(scenes.route).toMatch(/<path\b[^>]*data-route/);
    const shipAt = scenes.route.match(/<g\b[^>]*transform="translate\(([\d.]+) ([\d.]+)\)"[^>]*data-ship/) ?? scenes.route.match(/<g\b[^>]*data-ship[^>]*transform="translate\(([\d.]+) ([\d.]+)\)"/);
    expect(shipAt).not.toBeNull();
    expect(Number(shipAt![1])).toBeGreaterThan(700); // at the 1924 stop, the line's far end
    // Each stop is backed by a story.ts truth note.
    for (const t of ['Settlers reach Bengal', 'Tiretta Bazar', 'Hakka families in Tangra', 'Nanking']) expect(r, t).toContain(t);
    for (const n of ['Tiretta Bazar', 'Tangra', 'Nanking']) expect(chapters.map(truthText).join(' '), n).toContain(n);
    expect(scenes.route).toMatch(/href="\/our-story\/"/);
    expect(r).toContain('Thomas Daniell');
  });

  it('ends on the big Book with groups', () => {
    expect(scenes.book).toMatch(/<a\b(?=[^>]*\bdata-book=""\s*)[^>]*>\s*Book a table/);
    expect(scenes.book).toContain('href="/groups/"');
  });
  it('book renders only approved FAQ entries (none approved yet, so no list)', () => {
    expect(scenes.book).not.toContain('book-faq');
  });

  it('skips to the band (today and Book) and has no Index dialog', () => {
    expect(html).toMatch(/<a\b(?=[^>]*class="skip")(?=[^>]*href="#today")[^>]*>/);
    expect(band).toMatch(/^<div\b[^>]*\bid="today"/);
    expect(html).not.toMatch(/\bdata-index[\s>=]/);
  });

  it('keeps focused links clear of the floating Book', () => {
    expect(css).toMatch(/scroll-padding-bottom/);
  });
});

describe('rooms: image accordion', () => {
  const prints = [...scenes.rooms.matchAll(/<article\b[^>]*\bclass="room-print\b[^"]*"[^>]*>/g)].map((m) => outer(scenes.rooms, new RegExp(m[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))));
  const flat = css.replace(/\[data-astro-cid-\w+\]/g, '');
  const rulesFor = (sel: string) => [...flat.matchAll(/([^{}@]+)\{([^{}]*)\}/g)].filter((m) => m[1].includes(sel));

  it('has exactly three panels, soho, covent-garden, dubai, each with a caption holding name, address, status and booking', () => {
    expect(prints).toHaveLength(3);
    expect(prints.map((s) => s.match(/\bid="room-([\w-]+)"/)?.[1])).toEqual(['soho', 'covent-garden', 'dubai']);
    const list = listCta({ id: 'dubai', shortName: 'Dubai' });
    prints.forEach((s, i) => {
      const b = i < 2 ? rooms[i] : dubai;
      const cap = outer(s, /<div\b[^>]*class="[^"]*\broom-caption\b[^"]*"[^>]*>/);
      expect(cap, b.id).not.toBe('');
      const t = text(cap);
      expect(t.toLowerCase(), b.id).toContain(b.shortName.toLowerCase());
      expect(cap, b.id).toMatch(new RegExp(`<h3\\b[^>]*>\\s*<a\\b[^>]*href="/${b.id}/"`));
      if (i < 2) {
        expect(t, b.id).toContain(b.address.street);
        expect(cap.match(/data-open-now\b/g)?.length, b.id).toBe(1);
        expect(cap.match(new RegExp(`<a\\b[^>]*data-book="${b.id}"`, 'g'))?.length, b.id).toBe(1);
        expect(t, b.id).toContain(`Book ${b.shortName}`);
      } else {
        expect(t).toContain(list.label);
        expect(t).toContain('Opening soon');
      }
    });
  });

  it('nests no link in a link, and every panel has a cover image with alt text', () => {
    for (const s of prints) for (const a of s.matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/g)) expect(a[1]).not.toMatch(/<a\b/);
    for (const s of prints) expect(s).toMatch(/<img\b(?=[^>]*class="room-art")(?=[^>]*\balt="Illustration of [^"]+")[^>]*>/);
  });

  // Minifier-tolerant: the built CSS may rewrite selectors and media syntax, so these check the declarations, not the exact rule shape.
  it('widens the hovered or focused panel with flex-grow, opens the first by default, and drops the transition for reduced motion', () => {
    expect(rulesFor('.room-print').some((m) => /:focus-within/.test(m[1]) && /:hover/.test(m[1]) && /flex-grow:\s*6/.test(m[2]))).toBe(true);
    expect(rulesFor('.room-print').some((m) => /:has\(/.test(m[1]) && /:first-child/.test(m[1]) && /flex-grow:\s*6/.test(m[2]))).toBe(true);
    expect(flat).toMatch(/prefers-reduced-motion:\s*reduce[\s\S]*?\.room-print[^{]*\{[^}]*transition:\s*none/);
  });

  it('never hides the caption on phones: the accordion rules only apply from 700px', () => {
    // .room-more may be hidden or transparent only inside a min-width:700px (or width>=700px) block.
    let base = flat;
    for (let m; (m = /@media[^{]*(?:min-width:\s*700px|width\s*>=\s*700px)[^{]*\{/.exec(base)); ) {
      let d = 1, i = m.index + m[0].length;
      for (; d && i < base.length; i++) d += base[i] === '{' ? 1 : base[i] === '}' ? -1 : 0;
      base = base.slice(0, m.index) + base.slice(i);
    }
    for (const m of [...base.matchAll(/([^{}@]+)\{([^{}]*)\}/g)].filter((m) => /\.room-more\b/.test(m[1]))) {
      expect(m[2], m[1]).not.toMatch(/(visibility:\s*hidden|display:\s*none|opacity:\s*0\b|max-height:\s*0)/);
    }
  });

  it('stacks the panels in a column on phones and in a row from 700px', () => {
    expect(rulesFor('.room-acc').some((m) => /flex-direction:\s*column/.test(m[2]))).toBe(true);
    expect(rulesFor('.room-acc').some((m) => /flex-direction:\s*row/.test(m[2]))).toBe(true);
    expect(flat).toMatch(/700px/);
  });
});
