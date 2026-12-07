/**
 * Where one parallax layer sits for a scene's scroll progress (pure; the runtime is
 * src/components/home3d/parallax-runtime.ts). Depth 0 never moves; depth 1 moves the full travel.
 * Progress is clamped to 0..1. At `rest` progress the layer is exactly where the static layout put it,
 * so reduced motion (no runtime) shows the same composition: pinned scenes rest at 1 (their end state),
 * the others at 0.5 (section centred on screen).
 * `fade` = data-fade="in,out": fully shown from `in` to `out`, fading over FADE_SPAN before and after.
 */
export type Axis = 'x' | 'y';
export type LayerOpts = { axis?: Axis; rest?: number; fade?: readonly [number, number]; zoom?: number; cap?: number };
export type Offset = { x: number; y: number; scale: number; opacity: number };

export const FADE_SPAN = 0.15;
const clamp01 = (n: number) => (Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0);

export function layerOffset(progress: number, depth: number, travel: number, opts: LayerOpts = {}): Offset {
  const { axis = 'y', rest = 0, fade, zoom = 0, cap } = opts;
  const p = clamp01(progress);
  const d = depth * (p - rest);
  const raw = d * travel;
  const shift = (cap === undefined ? raw : Math.max(-cap, Math.min(cap, raw))) || 0; // || 0: no -0
  const opacity = fade ? Math.min(clamp01((p - fade[0]) / FADE_SPAN + 1), clamp01(1 - (p - fade[1]) / FADE_SPAN)) : 1;
  return { x: axis === 'x' ? shift : 0, y: axis === 'y' ? shift : 0, scale: 1 + d * zoom || 1, opacity };
}

/** data-cap (px) → the layer's travel cap; undefined attribute = no cap, "" or junk = 40 (30 narrow), narrow never above 30. */
export function capFor(attr: string | undefined, narrow: boolean): number | undefined {
  if (attr === undefined) return undefined;
  const n = attr.trim() !== '' && Number.isFinite(+attr) ? +attr : 40;
  return narrow ? Math.min(n, 30) : n;
}

/** data-counter: drift against the scroll (negated depth); still on phones. */
export function depthFor(depth: number, counter: boolean, narrow: boolean): number {
  return counter ? (narrow ? 0 : -Math.abs(depth)) : depth;
}

/** data-fade="in,out" → [in, out], or undefined when missing or malformed. */
export function parseFade(s: string | undefined): [number, number] | undefined {
  const n = (s ?? '').split(',').map((v) => (v.trim() === '' ? NaN : Number(v)));
  return n.length === 2 && n.every(Number.isFinite) ? [n[0], n[1]] : undefined;
}
