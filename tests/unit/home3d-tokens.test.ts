// Strict B3 colours on the homepage (design REVISION 2): every token block that paints .surface-home or a
// .home-block--<scene> uses only the five brand colours (by name) or the derived tones tokens.css already had
// before the homepage work (base commit 263bc13). home3d.css holds no raw colours at all.
import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { SCENE_IDS } from '../../src/lib/home3d/scene-ids';

const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const tokens = read('src/styles/tokens.css').replace(/\/\*[\s\S]*?\*\//g, '');
const home = read('src/styles/home3d.css').replace(/\/\*[\s\S]*?\*\//g, '');

// The brand's five and the palette's text-safe partners (global.css @theme), referenced by name.
const COLOURS = ['tiger', 'gold', 'ink', 'slate', 'sand', 'tiger-deep', 'gold-deep', 'slate-deep', 'tiger-bright', 'ink-deep', 'slate-bright', 'paper', 'paper-light'];
// Derived tones in tokens.css at 263bc13 (sand/paper/night/deep/gold surface sets).
const DERIVED = ['#4d463e', '#a8957f', '#e4d5c6', '#5b544b', '#b9ad9c', '#eee7dc', '#f2eee7', '#c9bba9', '#4a443d', '#3a3631', '#292521', '#a8843f', '#c59b50'];

// Rule blocks (selector + body) in tokens.css whose selector names the homepage.
const blocks = [...tokens.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
  .filter((m) => /\.surface-home\b|\.home-block--/.test(m[1]))
  .map((m) => ({ sel: m[1].trim(), body: m[2] }));

describe('homepage colours (tokens.css, home3d.css)', () => {
  it('maps every scene and the page onto a token block', () => {
    const sels = blocks.map((b) => b.sel).join(',');
    expect(sels).toMatch(/\.surface-home\b/);
    for (const id of SCENE_IDS) expect(sels, id).toMatch(new RegExp(`\\.home-block--${id}\\b`));
  });

  it('uses only brand colours and pre-existing derived tones', () => {
    for (const { sel, body } of blocks) {
      for (const hex of body.match(/#[0-9a-f]{3,8}\b/gi) ?? []) expect(DERIVED, `${hex} in ${sel}`).toContain(hex.toLowerCase());
      for (const [, name] of body.matchAll(/var\(--color-([a-z-]+)\)/g)) expect(COLOURS, `${name} in ${sel}`).toContain(name);
    }
  });

  it('keeps raw colours out of home3d.css', () => {
    expect(home).not.toMatch(/#[0-9a-f]{3,8}\b|rgb\(|hsl\(/i);
  });
});
