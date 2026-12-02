// The doors scene's beat sheet in pinned progress t (0 = stage pins, 1 = section ends).
// Design: tasks/2026-12-02-door-drawn-design.md (Motion).
export const clamp = (v: number) => Math.min(1, Math.max(0, v));
export const range = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
/** Slow start and end (cubic in-out). */
export const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function doorBeats(t: number): { approach: number; leaf: number; pass: number; flood: number; opening: number; route: number } {
  const x = clamp(t);
  return {
    approach: inOut(range(x, 0.2, 0.55)), // camera moves in on the left door
    leaf: inOut(range(x, 0.4, 0.7)), // the leaf swings open on its hinge
    pass: inOut(range(x, 0.7, 0.85)), // camera passes through the doorway
    flood: range(x, 0.7, 0.85), // the doorway's warm colour fills the stage
    opening: range(x, 0.86, 0.92), // the story opening
    route: range(x, 0.9, 1), // the route line draws down into the voyage
  };
}
