import { describe, it, expect } from 'vitest';
import { layoutTop } from '../../src/lib/layout-top';
const node = (offsetTop: number, offsetParent: any = null) => ({ offsetTop, offsetParent });
describe('layoutTop', () => {
  it('sums the offsetParent chain', () => { expect(layoutTop(node(30, node(200, node(1000))) as any)).toBe(1230); });
  it('root element is its own offsetTop', () => { expect(layoutTop(node(0) as any)).toBe(0); });
});
