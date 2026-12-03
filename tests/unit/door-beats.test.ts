import { describe, it, expect } from 'vitest';
import { doorBeats } from '../../src/lib/door-beats';
describe('doorBeats', () => {
  it('holds still before .1', () => { expect(doorBeats(0.1)).toEqual({ approach: 0, leaf: 0, pass: 0, flood: 0, opening: 0, route: 0 }); });
  it('door fully open and camera arrived by .65', () => { const b = doorBeats(0.65); expect(b.approach).toBe(1); expect(b.leaf).toBe(1); expect(b.pass).toBe(0); });
  it('through the door by .82', () => { const b = doorBeats(0.82); expect(b.pass).toBe(1); expect(b.flood).toBe(1); expect(b.opening).toBe(0); });
  it('ends with opening and route complete', () => { expect(doorBeats(1)).toMatchObject({ opening: 1, route: 1 }); });
  it('clamps outside 0..1', () => { expect(doorBeats(-1)).toEqual(doorBeats(0)); expect(doorBeats(2)).toEqual(doorBeats(1)); });
  it('is monotonic', () => { let p = doorBeats(0); for (let t = 0.01; t <= 1; t += 0.01) { const b = doorBeats(t); for (const k of Object.keys(b) as (keyof typeof b)[]) expect(b[k]).toBeGreaterThanOrEqual(p[k]); p = b; } });
});
