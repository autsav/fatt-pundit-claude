// d3-geo ships no types and @types/d3-geo is not installed; declare only what the site uses.
declare module 'd3-geo' {
  export type GeoObject = { type: string };
  export interface GeoProjection {
    (p: [number, number]): [number, number] | null;
    clipAngle(a: number): this;
    precision(p: number): this;
    translate(t: [number, number]): this;
    scale(k: number): this;
    rotate(r: [number, number, number]): this;
  }
  export function geoArea(o: GeoObject): number;
  export function geoDistance(a: [number, number], b: [number, number]): number;
  export function geoInterpolate(a: [number, number], b: [number, number]): (t: number) => [number, number];
  export function geoOrthographic(): GeoProjection;
  export function geoPath(projection: GeoProjection, context: Pick<CanvasRenderingContext2D, 'moveTo' | 'lineTo' | 'closePath' | 'arc'>): (o: GeoObject) => void;
  export function geoGraticule10(): GeoObject;
  export function geoCircle(): { center(c: [number, number]): ReturnType<typeof geoCircle>; radius(r: number): ReturnType<typeof geoCircle>; precision(p: number): ReturnType<typeof geoCircle>; (): GeoObject };
}
