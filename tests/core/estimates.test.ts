import { describe, expect, it } from 'vitest';
import { byId } from '../../src/core/library/exercise';
import { START_EXERCISES } from '../../src/core/library/start-exercises';
import { estimatedRounds, workoutSec } from '../../src/core/workout/balance';
import { startWorkouts } from '../../src/core/workout/start-workouts';

// Schätzungen mit den Start-Tempi (docs/spezifikation/bibliothek.md „Einheiten und Tempo“, E-251).
const lib = byId(START_EXERCISES);

/** Übliche Ergebnisse geübter Athleten („intermediate“), Quelle: wodprep.com „The Girls – Best Times For Every Ability“. */
const MINUTES: Record<string, readonly [number, number]> = {
  Angie: [21, 25],
  Annie: [8, 10],
  Barbara: [40, 49],
  Fran: [6, 7],
  Helen: [11, 14],
  Jackie: [7, 10],
  Karen: [8, 11],
  Nancy: [13, 16],
};
const ROUNDS: Record<string, readonly [number, number]> = { Cindy: [13, 17], Mary: [9, 12] };

/** Zehn Prozent Luft: Es bleibt eine Schätzung. */
function expectNear(value: number | undefined, [low, high]: readonly [number, number]) {
  expect(value).toBeGreaterThan(low * 0.9);
  expect(value).toBeLessThan(high * 1.1);
}

describe('Geschätzte Zeiten treffen die üblichen (E-251)', () => {
  const all = new Map(startWorkouts(START_EXERCISES, () => undefined).map((s) => [s.workout.name, s.workout]));
  const named = (name: string) => {
    const w = all.get(name);
    if (!w) throw new Error(`${name} fehlt im Startbestand`);
    return w;
  };
  it.each(Object.entries(MINUTES))('%s: %j Minuten', (name, range) => expectNear(workoutSec(named(name), lib) / 60, range));
  it.each(Object.entries(ROUNDS))('%s: %j Runden', (name, range) => expectNear(estimatedRounds(named(name), 0, lib), range));
});

describe('Start-Tempi (E-251)', () => {
  /** cal/min bei einem Tempo je 500 m (Rad: je 1000 m), wie es die Geräte von Concept2 anzeigen. */
  const caloriesAt = (splitSec: number) => ((2.8 / (splitSec / 500) ** 3) * 4 * 0.8604 + 300) / 60;

  it.each([
    ['row', 500],
    ['skierg', 500],
    ['bikeerg', 1000],
  ])('%s: Kalorien und Strecke sind dieselbe Anstrengung', (id, per) => {
    const { calories = 0, meters = 1 } = lib.get(id)?.tempo ?? {};
    expect((calories * 6) / caloriesAt((per * 10) / meters)).toBeCloseTo(1, 1);
  });

  it('Wdh stehen in Schritten von 0,5, wie man sie im Steckbrief einstellt (E-100)', () => {
    for (const { name, tempo } of START_EXERCISES) if (tempo.reps) expect(tempo.reps * 2, name).toBe(Math.round(tempo.reps * 2));
  });
});
