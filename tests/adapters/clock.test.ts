import { describe, expect, it } from 'vitest';
import { msUntilTomorrow, todayIso } from '../../src/adapters/clock';

describe('Uhr', () => {
  it('todayIso nimmt die Ortszeit', () => {
    expect(todayIso(new Date(2026, 11, 17, 23, 59))).toBe('2026-12-17');
    expect(todayIso(new Date(2026, 11, 18, 0, 0))).toBe('2026-12-18');
  });

  it('msUntilTomorrow zählt bis Mitternacht Ortszeit (B-028)', () => {
    expect(msUntilTomorrow(new Date(2026, 11, 17, 23, 59))).toBe(60_000);
    expect(msUntilTomorrow(new Date(2026, 11, 18, 0, 0))).toBe(86_400_000);
  });
});
