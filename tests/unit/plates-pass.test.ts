import { describe, it, expect } from 'vitest';
import { COURSES, pickLead, numberPlates } from '../../src/lib/plates-pass';
const p = (id: string, sig: boolean, w: number) => ({ id, sig, w });
describe('plates-pass', () => {
  it('courses in order', () => { expect(COURSES.map((c) => c.id)).toEqual(['momos', 'small-plates', 'wok', 'grill', 'curry', 'sweet']); });
  it('12 unique plates in order', () => {
    const ids = COURSES.flatMap((c) => c.plates);
    expect(ids).toEqual(['momo-kid-goat', 'popcorn-cauliflower', 'hakka-chilly-paneer-lettuce-cups', 'lollypop-chicken', 'rabbit-wontons', 'bombay-chilly-prawns', 'crunchy-pepper-crab', 'shredded-chilly-venison', 'ribeye-dry-red-chilly', 'lamb-chops-black-bean-dust', 'malabar-monkfish-curry', 'lady-kenny']);
    expect(new Set(ids).size).toBe(12);
  });
  it('numbers plates', () => {
    const n = numberPlates();
    expect(n).toHaveLength(12);
    expect(n[4]).toEqual({ id: 'rabbit-wontons', no: '05', course: 'small-plates' });
    expect(n[11].no).toBe('12');
  });
  it('picks the lead', () => {
    expect(pickLead([p('popcorn-cauliflower', true, 824), p('hakka-chilly-paneer-lettuce-cups', true, 824), p('lollypop-chicken', false, 918), p('rabbit-wontons', false, 819)])).toBe('popcorn-cauliflower');
    expect(pickLead([p('bombay-chilly-prawns', true, 640), p('crunchy-pepper-crab', false, 922), p('shredded-chilly-venison', false, 824)])).toBe('crunchy-pepper-crab');
    expect(pickLead([p('ribeye-dry-red-chilly', false, 764), p('lamb-chops-black-bean-dust', false, 720)])).toBe('ribeye-dry-red-chilly');
    expect(pickLead([p('lady-kenny', false, 500)])).toBe('lady-kenny');
  });
});
