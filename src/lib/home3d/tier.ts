export type Tier = 'off' | 'low' | 'high';

export function pickTier(env: { webgl: boolean; reducedMotion: boolean; dpr: number; cores: number; coarsePointer: boolean }): Tier {
  if (!env.webgl || env.reducedMotion) return 'off';
  if (env.coarsePointer || env.cores <= 4) return 'low';
  return 'high';
}

export function nextTier(current: Tier, event: 'slowframes' | 'contextlost'): Tier {
  if (event === 'contextlost') return 'off';
  return current === 'high' ? 'low' : 'off';
}
