import { describe, it, expect } from 'vitest';
import { BEAT_IDS, stationAt, lerpPose, type Station } from '../../src/lib/home3d/stations';

const S: Station[] = BEAT_IDS.map((id, i) => ({ id, pose: { position: [i, 0, 0], target: [0, 0, 0], fov: 40 } }));

describe('stations', () => {
  it('starts on the first station', () => expect(stationAt(0, S)).toMatchObject({ from: S[0], t: 0 }));
  it('clamps past the end to the last station', () => { const r = stationAt(1.7, S); expect(r.to).toBe(S[6]); expect(r.t).toBe(1); });
  it('clamps below zero', () => expect(stationAt(-0.3, S)).toMatchObject({ from: S[0], t: 0 }));
  it('is pure for any restored position', () => expect(stationAt(0.4321, S)).toEqual(stationAt(0.4321, S)));
  it('lerps halfway', () => expect(lerpPose(S[0].pose, S[2].pose, 0.5).position).toEqual([1, 0, 0]));
});
