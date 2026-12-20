import { describe, expect, it } from 'vitest';
import type { Exercise } from '../../src/core/library/exercise';
import { ExerciseSchema } from '../../src/core/library/exercise';
import { entryPace, fromPace, paceStepper, paceUnit, secondsFor, toPace } from '../../src/core/rules/pace';
import { PACE } from '../../src/i18n/de';

describe('Tempo in der Einheit des Geräts (E-159)', () => {
  it('Lauf /km, Rower und SkiErg /500 m, BikeErg und Airbike /1.000 m, Cal/min, sonst je 10 s', () => {
    expect(PACE.text(paceUnit('run', 'meters'), 'meters', 35)).toBe('4:46 /km');
    expect(PACE.text(paceUnit('rower', 'meters'), 'meters', 35)).toBe('2:23 /500 m');
    expect(PACE.text(paceUnit('bikeErg', 'meters'), 'meters', 75)).toBe('2:13 /1.000 m');
    expect(PACE.text(paceUnit('airbike', 'calories'), 'calories', 3)).toBe('18 Cal/min');
    expect(PACE.text(paceUnit('kettlebell', 'meters'), 'meters', 12)).toBe('12 m je 10 s');
    expect(PACE.text(paceUnit(undefined, 'reps'), 'reps', 4)).toBe('4 Wdh je 10 s');
  });
  it('rechnet hin und zurück auf die gespeicherte Menge je 10 s', () => {
    const split = paceUnit('rower', 'meters');
    expect(fromPace(split, 120)).toBeCloseTo(41.67, 2);
    expect(toPace(split, fromPace(split, 120))).toBe(120);
    const cal = paceUnit('rower', 'calories');
    expect(fromPace(cal, 24)).toBe(4);
    expect(secondsFor(500, fromPace(split, 120))).toBeCloseTo(120);
  });
  it('Editor und Timer bekommen eine Pace nur bei Lauf, Ergometern und Cal', () => {
    const row = { equipment: 'rower', tempo: { calories: 3, meters: 35 } } as unknown as Exercise;
    expect(entryPace(row, { measure: 'meters' })).toMatchObject({ per10: 35 });
    expect(entryPace(row, { measure: 'seconds' })).toBeUndefined();
    const swing = { equipment: 'kettlebell', tempo: { reps: 4 } } as unknown as Exercise;
    expect(entryPace(swing, { measure: 'reps' })).toBeUndefined();
  });
  it('B-064: jeder Wert des Zählers ist speicherbar, auch der schnellste Split', () => {
    for (const eq of ['run', 'rower', 'bikeErg', 'airbike'] as const) {
      const u = paceUnit(eq, 'meters');
      const { min, max } = paceStepper(u, 'meters');
      for (const shown of [min, max]) {
        const tempo = { meters: fromPace(u, shown) };
        expect(ExerciseSchema.shape.tempo.safeParse(tempo).success, `${eq} ${shown}`).toBe(true);
      }
    }
    const cal = paceUnit('rower', 'calories');
    expect(ExerciseSchema.shape.tempo.safeParse({ calories: fromPace(cal, paceStepper(cal, 'calories').max) }).success).toBe(true);
  });
});
