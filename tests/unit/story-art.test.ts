import { describe, it, expect } from 'vitest';
import { allPanels } from '../../src/data/story';
import { ART_SLOTS } from '../../src/data/story-art-slots';
import { STORY_ART, storyArt } from '../../src/data/story-art';

// AUDIT B-08: every story picture is a slot in one manifest. Owner, 25 Nov 2026: the tiger art in place is final.
describe('story-art manifest', () => {
  it('has one slot per id', () => {
    expect(new Set(ART_SLOTS.map((s) => s.id)).size).toBe(ART_SLOTS.length);
  });
  it('covers every comic panel, each with its approved art, alt and size', () => {
    for (const p of allPanels) {
      const a = storyArt(p.id);
      expect(a.kind).toBe('panel');
      expect(a.placeholder).toBe(false);
      expect(a.image, p.id).toBeDefined();
      expect(a.alt.length).toBeGreaterThan(20);
      expect(a.width).toBeGreaterThan(0);
      expect(a.height).toBeGreaterThan(0);
    }
  });
  it('keeps the tiger art in place: no slot is waiting for commissioned art', () => {
    for (const a of Object.values(STORY_ART).filter((s) => !s.optional)) expect(a.placeholder, a.id).toBe(false);
    for (const a of Object.values(STORY_ART).filter((s) => s.kind === 'character')) expect(a.image, a.id).toBeDefined();
  });
  // Depth plates (spec §3) wait for the owner's approval: until a file lands, the slot shows nothing (no fallback, no card).
  it('optional depth slots render nothing without art', () => {
    const depth = ['canton-fg', 'canton-haze', 'tangra-fg', 'tangra-haze', 'sn-fg', 'london-fg', 'nextstop-fg', 'opening-master'];
    for (const id of depth) expect(storyArt(id).optional, id).toBe(true);
    // A missing file is allowed only on an optional slot, or on a prop that shows brand/photo fallback art (compass, food photos).
    for (const a of Object.values(STORY_ART).filter((s) => !s.image)) expect(a.optional || a.kind === 'prop', a.id).toBe(true);
  });
  it('fails loudly for an unknown slot', () => {
    expect(() => storyArt('not-a-slot')).toThrow(/not a slot/);
  });
});
