import { describe, it, expect } from 'vitest';
import { chapters, allPanels, truthText, allSources, DONT_CLAIM } from '../../src/data/story';

const HOSTS = [
  'www.telegraphindia.com', 'scroll.in', 'www.bbc.com', 'www.livemint.com', 'research.open.ac.uk',
  'www.smithsonianmag.com', 'london.eater.com', 'www.restaurantonline.co.uk', 'www.timeoutdubai.com',
];
const panel = (id: string) => allPanels.find((p) => p.id === id)!;

describe('story truth notes', () => {
  it('every chapter has a truth note with at least one https source', () => {
    for (const c of chapters) {
      expect(truthText(c).length, c.id).toBeGreaterThan(40);
      expect(c.truth.sources.length, c.id).toBeGreaterThanOrEqual(1);
      for (const s of c.truth.sources) expect(s.url.startsWith('https://')).toBe(true);
    }
  });
  it('sources come only from the spec list', () => {
    for (const s of allSources()) expect(HOSTS).toContain(new URL(s.url).host);
    expect(new Set(allSources().map((s) => s.url)).size).toBe(allSources().length);
  });
  it('founder line stays hidden', () => {
    const london = chapters.find((c) => c.id === 'london')!;
    expect(truthText(london)).not.toMatch(/Sajawal|Huzefa|Hamza|grandmother/);
    const held = london.truth.sentences.filter((s) => s.needsClient);
    expect(held.length).toBe(1);
    expect(held[0].text).toMatch(/Sajawal/);
  });
  it('fable fixes', () => {
    expect(panel('p04-tangra').caption).not.toMatch(/In Tangra, the city's Chinatown/);
    expect(panel('p08-momos').caption).not.toMatch(/^Momos from steel steamers/);
    expect(panel('p08-momos').caption).toMatch(/Himalayan/);
    expect(panel('p12-dubai').caption).not.toContain('The Hangout');
  });
  it("no don't-claim phrase in any story text", () => {
    const texts = [
      ...allPanels.flatMap((p) => [p.caption, p.alt, ...(p.bubbles ?? []).map((b) => b.text)]),
      ...chapters.map(truthText),
    ];
    for (const t of texts) for (const re of DONT_CLAIM) expect(t, String(re)).not.toMatch(re);
  });
});
