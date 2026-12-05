import { describe, it, expect } from 'vitest';
import { pickTier, nextTier } from '../../src/lib/home3d/tier';

const base = { webgl: true, reducedMotion: false, dpr: 2, cores: 8, coarsePointer: false };

describe('tier', () => {
  it('off without webgl', () => expect(pickTier({ ...base, webgl: false })).toBe('off'));
  it('off with reduced motion', () => expect(pickTier({ ...base, reducedMotion: true })).toBe('off'));
  it('low on phones', () => expect(pickTier({ ...base, coarsePointer: true })).toBe('low'));
  it('low on <= 4 cores', () => expect(pickTier({ ...base, cores: 4 })).toBe('low'));
  it('high on desktop', () => expect(pickTier(base)).toBe('high'));
  it('slow frames step down', () => { expect(nextTier('high', 'slowframes')).toBe('low'); expect(nextTier('low', 'slowframes')).toBe('off'); });
  it('context loss turns it off', () => expect(nextTier('high', 'contextlost')).toBe('off'));
});
