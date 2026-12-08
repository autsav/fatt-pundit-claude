import { describe, it, expect } from 'vitest';
import { layerOffset, parseFade, capFor, depthFor, FADE_SPAN } from '../../src/lib/home3d/parallax';

describe('layerOffset', () => {
  it('moves the full travel at depth 1, from 0 at progress 0 to travel at progress 1', () => {
    expect(layerOffset(0, 1, 100)).toEqual({ x: 0, y: 0, scale: 1, opacity: 1 });
    expect(layerOffset(1, 1, 100)).toEqual({ x: 0, y: 100, scale: 1, opacity: 1 });
    expect(layerOffset(1, 0.5, 100).y).toBe(50);
  });

  it('never moves a layer at depth 0', () => {
    for (const p of [-1, 0, 0.3, 0.5, 1, 2]) {
      expect(layerOffset(p, 0, 500, { rest: 0.5, zoom: 0.2 }), String(p)).toEqual({ x: 0, y: 0, scale: 1, opacity: 1 });
    }
  });

  it('clamps progress to 0..1', () => {
    expect(layerOffset(-3, 1, 100)).toEqual(layerOffset(0, 1, 100));
    expect(layerOffset(7, 1, 100)).toEqual(layerOffset(1, 1, 100));
    expect(layerOffset(Number.NaN, 1, 100)).toEqual(layerOffset(0, 1, 100));
  });

  it('is monotonic in progress', () => {
    let last = -Infinity;
    for (let i = 0; i <= 20; i++) {
      const { y } = layerOffset(i / 20, 0.7, 240, { rest: 0.5 });
      expect(y).toBeGreaterThanOrEqual(last);
      last = y;
    }
  });

  it('sits at its layout position at the rest progress, on the chosen axis', () => {
    expect(layerOffset(0.5, 1, 100, { rest: 0.5 }).y).toBe(0);
    expect(layerOffset(0, 1, 100, { rest: 0.5 }).y).toBe(-50);
    expect(layerOffset(0, 1, 100, { rest: 1, axis: 'x' })).toEqual({ x: -100, y: 0, scale: 1, opacity: 1 });
    expect(layerOffset(1, 1, 100, { rest: 1, axis: 'x' }).x).toBe(0);
  });

  it('zooms with depth around the rest progress', () => {
    expect(layerOffset(1, 1, 0, { zoom: 0.1 }).scale).toBeCloseTo(1.1);
    expect(layerOffset(0, 1, 0, { zoom: 0.1 }).scale).toBe(1);
  });

  it('fades in up to `in` and out after `out`', () => {
    const fade = [0.5, 0.8] as const;
    expect(layerOffset(0, 0, 0, { fade }).opacity).toBe(0);
    expect(layerOffset(0.5 - FADE_SPAN / 2, 0, 0, { fade }).opacity).toBeCloseTo(0.5);
    expect(layerOffset(0.5, 0, 0, { fade }).opacity).toBe(1);
    expect(layerOffset(0.8, 0, 0, { fade }).opacity).toBe(1);
    expect(layerOffset(1, 0, 0, { fade }).opacity).toBe(0);
    expect(layerOffset(1, 0, 0, { fade: [0, 1] }).opacity).toBe(1);
    expect(layerOffset(0, 0, 0, { fade: [0, 1] }).opacity).toBe(1);
  });
});

describe('parseFade', () => {
  it('reads data-fade="in,out"', () => {
    expect(parseFade('0.3,1')).toEqual([0.3, 1]);
    expect(parseFade(' 0.2 , 0.9 ')).toEqual([0.2, 0.9]);
  });
  it('ignores a missing or broken value', () => {
    expect(parseFade(undefined)).toBeUndefined();
    expect(parseFade('')).toBeUndefined();
    expect(parseFade('0.3')).toBeUndefined();
    expect(parseFade('a,b')).toBeUndefined();
  });
});

describe('cap and counter-drift', () => {
  it('clamps the shift to [-cap, cap] and leaves smaller shifts alone', () => {
    expect(layerOffset(1, 1, 500, { cap: 40 }).y).toBe(40);
    expect(layerOffset(0, 1, 500, { rest: 1, cap: 40 }).y).toBe(-40);
    expect(layerOffset(1, 1, 20, { cap: 40 }).y).toBe(20);
  });

  it('capFor: opt-in, default 40 (30 narrow), narrow never exceeds 30', () => {
    expect(capFor(undefined, false)).toBeUndefined();
    expect(capFor('', false)).toBe(40);
    expect(capFor('', true)).toBe(30);
    expect(capFor('abc', true)).toBe(30);
    expect(capFor('80', false)).toBe(80);
    expect(capFor('80', true)).toBe(30);
  });

  it('depthFor: counter reverses depth, and stills it when narrow', () => {
    expect(depthFor(0.5, true, false)).toBe(-0.5);
    expect(depthFor(0.5, true, true)).toBe(0);
    expect(depthFor(0.5, false, true)).toBe(0.5);
  });
});
