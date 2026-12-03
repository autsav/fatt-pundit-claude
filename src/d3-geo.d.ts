// d3-geo ships no types and @types/d3-geo is not installed; declare only what the site uses.
declare module 'd3-geo' {
  export function geoDistance(a: [number, number], b: [number, number]): number;
  export function geoInterpolate(a: [number, number], b: [number, number]): (t: number) => [number, number];
}
