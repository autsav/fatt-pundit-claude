import { describe, it, expect } from 'vitest';
import { journey } from '../../src/lib/journey';
import route from '../../src/data/globe-route.json';

const legs = route.legs as [number, number][][];

describe('journey', () => {
  it('holds at each port', () => { expect(journey(0.12, legs)).toMatchObject({ phase: 'hold', stop: 'guangdong', year: 'Setting sail', scene: 'packing' }); });
  it('gathers cumulatively, even on a fast flick', () => { expect(journey(0.6, legs).gathered).toEqual(['wok', 'cleaver', 'recipes', 'green-chilli', 'onion', 'coriander', 'garam-masala']); });
  it('years follow the sources', () => { expect(journey(0.28, legs).year).toBe('1770s'); expect(journey(0.40, legs).year).toBe('Early 1900s'); expect(journey(0.57, legs).year).toBe('2019'); expect(journey(0.67, legs).year).toBe('2021'); expect(journey(0.8, legs).year).toBe('Opening soon'); expect(journey(0.95, legs).year).toBe('Today'); });
  it('the dish stays from London on, Dubai included', () => { for (const p of [0.72, 0.84, 0.95]) expect(journey(p, legs)).toMatchObject({ dish: true, book: true }); });
  it('London serves the dish and the booking', () => { expect(journey(0.62, legs)).toMatchObject({ dish: true, book: true }); expect(journey(0.5, legs).dish).toBe(false); });
  it('Dubai is boarding', () => { expect(journey(0.84, legs)).toMatchObject({ stop: 'dubai', boarding: true }); });
  it('scrolling back un-gathers', () => { expect(journey(0.12, legs).gathered).toEqual(['wok', 'cleaver', 'recipes']); expect(journey(0.04, legs).gathered).toEqual([]); });
  it('sails between ports with the ship on the lane', () => { const s = journey(0.225, legs); expect(s.phase).toBe('sail'); expect(s.leg).toBe(0); expect(s.ship).not.toBeNull(); expect(s.camera.z).toBeLessThan(0.6); });
  it('clamps', () => { expect(journey(-1, legs)).toEqual(journey(0, legs)); expect(journey(2, legs)).toEqual(journey(1, legs)); });
});
