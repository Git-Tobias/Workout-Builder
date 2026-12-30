import { describe, expect, it } from 'vitest';
import { familyNames } from '../../src/i18n/de';

describe('Muster eines Workouts in einer Zeile (E-327)', () => {
  it('nennt hinter dem letzten Muster, wie viele fehlen, ohne Umbruch davor', () => {
    expect(familyNames(['squat', 'push', 'hinge', 'pull', 'core'])).toBe('Squat · Push · Hinge\u00a0+2');
    expect(familyNames(['squat', 'push', 'hinge', 'pull', 'core'], 4)).toBe('Squat · Push · Hinge · Pull\u00a0+1');
  });

  it('ohne weitere Muster steht keine Zahl da', () => {
    expect(familyNames(['squat', 'push', 'hinge'])).toBe('Squat · Push · Hinge');
    expect(familyNames([])).toBe('');
  });
});
