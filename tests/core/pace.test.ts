import { describe, expect, it } from 'vitest';
import type { Exercise } from '../../src/core/library/exercise';
import { ExerciseSchema } from '../../src/core/library/exercise';
import { entryPace, fromPace, paceStepper, paceUnit, secondsFor, toPace } from '../../src/core/rules/pace';
import { PACE } from '../../src/i18n/de';

describe('Tempo in seiner Einheit (E-159, E-160)', () => {
  it('Pace /km, Split /500 m und /1.000 m, Cal/min, sonst je 10 s', () => {
    expect(PACE.text(paceUnit('pace'), 'meters', 35)).toBe('4:46 /km');
    expect(PACE.text(paceUnit('split500'), 'meters', 35)).toBe('2:23 /500 m');
    expect(PACE.text(paceUnit('split1000'), 'meters', 75)).toBe('2:13 /1.000 m');
    expect(PACE.text(paceUnit('calories'), 'calories', 3)).toBe('18 Cal/min');
    expect(PACE.text(paceUnit('meters'), 'meters', 12)).toBe('12 m je 10 s');
    expect(PACE.text(paceUnit('reps'), 'reps', 4)).toBe('4 Wdh je 10 s');
  });
  it('rechnet hin und zurück auf die gespeicherte Menge je 10 s', () => {
    const split = paceUnit('split500');
    expect(fromPace(split, 120)).toBeCloseTo(41.67, 2);
    expect(toPace(split, fromPace(split, 120))).toBe(120);
    const cal = paceUnit('calories');
    expect(fromPace(cal, 24)).toBe(4);
    expect(secondsFor(500, fromPace(split, 120))).toBeCloseTo(120);
  });
  it('Editor rechnet bei Meter und Cal, das Ziel-Tempo geht vor dem Steckbrief (E-160)', () => {
    const row = { tempi: ['calories', 'split500'], tempo: { calories: 3, meters: 35 } } as unknown as Exercise;
    expect(entryPace(row, { measure: 'meters' })).toMatchObject({ per10: 35, unit: { kind: 'split', per: 500 } });
    expect(entryPace(row, { measure: 'meters', target: { kind: 'split500', per10: 50 } })).toMatchObject({ per10: 50 });
    // Ein Ziel in Cal zählt nicht für Meter.
    expect(entryPace(row, { measure: 'meters', target: { kind: 'calories', per10: 4 } })).toMatchObject({ per10: 35 });
    expect(entryPace(row, { measure: 'seconds' })).toBeUndefined();
    const swing = { tempi: ['reps'], tempo: { reps: 4 } } as unknown as Exercise;
    expect(entryPace(swing, { measure: 'reps' })).toBeUndefined();
  });
  it('B-064: jeder Wert des Zählers ist speicherbar, auch der schnellste Split', () => {
    for (const eq of ['pace', 'split500', 'split1000', 'meters'] as const) {
      const u = paceUnit(eq);
      const { min, max } = paceStepper(u, 'meters');
      for (const shown of [min, max]) {
        const tempo = { meters: fromPace(u, shown) };
        expect(ExerciseSchema.shape.tempo.safeParse(tempo).success, `${eq} ${shown}`).toBe(true);
      }
    }
    const cal = paceUnit('calories');
    expect(ExerciseSchema.shape.tempo.safeParse({ calories: fromPace(cal, paceStepper(cal, 'calories').max) }).success).toBe(true);
  });
});
