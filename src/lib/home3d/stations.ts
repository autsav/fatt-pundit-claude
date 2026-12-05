export type BeatId = 'wok' | 'guangdong' | 'tangra' | 'cuisine' | 'voyage' | 'rooms' | 'book';
export const BEAT_IDS: readonly BeatId[] = ['wok', 'guangdong', 'tangra', 'cuisine', 'voyage', 'rooms', 'book'];

type V3 = [number, number, number];
export type Pose = { position: V3; target: V3; fov: number };
export type Station = { id: BeatId; pose: Pose };

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mix3 = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

/** progress 0..1 over the whole page → segment + smoothstepped t. Clamps outside range. */
export function stationAt(progress: number, stations: Station[]): { from: Station; to: Station; t: number } {
  const segs = stations.length - 1;
  const p = Math.min(1, Math.max(0, progress)) * segs;
  const i = Math.min(Math.floor(p), segs - 1);
  const raw = p - i;
  return { from: stations[i], to: stations[i + 1], t: raw * raw * (3 - 2 * raw) };
}

export function lerpPose(a: Pose, b: Pose, t: number): Pose {
  return { position: mix3(a.position, b.position, t), target: mix3(a.target, b.target, t), fov: mix(a.fov, b.fov, t) };
}
