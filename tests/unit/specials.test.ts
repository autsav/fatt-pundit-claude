import { describe, it, expect } from 'vitest';
import { isoDate, pick, todayIn } from '../../src/lib/specials';

describe('specials dates', () => {
  it('reads ISO and UK sheet dates, rejects the rest', () => {
    expect(isoDate('2026-12-16')).toBe('2026-12-16');
    expect(isoDate('16/12/2026')).toBe('2026-12-16');
    expect(isoDate('1/2/2027')).toBe('2027-02-01');
    expect(isoDate('31/02/2027')).toBeNull();
    expect(isoDate('next week')).toBeNull();
  });
  it('picks UK-dated rows on the right days and drops unreadable ones', () => {
    const rows = [
      { branch: 'soho', line: 'IN', from: '10/12/2026', to: '20/12/2026' },
      { branch: 'soho', line: 'LATER', from: '01/01/2027', to: '31/01/2027' },
      { branch: 'soho', line: 'BAD', from: 'soon' },
      { branch: 'all', line: 'ALWAYS' },
    ];
    expect(pick(rows, 'soho', '2026-12-16').map((r) => r.line)).toEqual(['IN', 'ALWAYS']);
  });
  it('today in the branch zone', () => {
    expect(todayIn('Europe/London', new Date('2026-12-16T23:30:00Z'))).toBe('2026-12-16');
    expect(todayIn('Asia/Dubai', new Date('2026-12-16T23:30:00Z'))).toBe('2026-12-17');
  });
});
