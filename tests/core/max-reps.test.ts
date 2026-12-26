import { describe, expect, it } from 'vitest';
import { type Exercise, maxRepsFrom, parseExercise, takesMaxReps } from '../../src/core/library/exercise';
import { START_EXERCISES } from '../../src/core/library/start-exercises';
import type { ModuleResult } from '../../src/core/timer/engine';
import type { Entry, Module, Workout } from '../../src/core/timer/model';
import { doneEntries } from '../../src/core/workout/balance';
import { restedSet } from '../../src/core/workout/edit';
import { draftOf, inputOf, maxHints, withAccepted } from '../../src/core/workout/review';
import { type Corrections, workedOf } from '../../src/core/workout/worked';
import { restedLabel } from '../../src/i18n/de';

// Max-Wdh je Übung (E-267), Sätze aus docs/spezifikation/bibliothek.md und danach.md.

const pull = { ...(START_EXERCISES.find((e) => e.id === 'pull-up') as Exercise), maxReps: { reps: 12, date: '2026-12-01' } };
const lib = new Map<string, Exercise>([[pull.id, pull]]);
const entry = (over: Partial<Entry> = {}): Entry => ({
  id: 'e1',
  exerciseId: 'pull-up',
  name: 'Pull-up',
  measure: 'reps',
  dose: { mode: 'fixed', value: 10 },
  ...over,
});
const mod = (over: Partial<Module> = {}): Module =>
  ({ id: 'm1', role: 'Hauptteil', format: { kind: 'forTime', rounds: 1 }, entries: [entry()], ...over }) as Module;

describe('Max-Wdh im Steckbrief', () => {
  it('gibt es bei Körpergewicht mit Wdh, nicht mit Gewicht und nicht ohne Wdh', () => {
    expect(takesMaxReps(pull)).toBe(true);
    expect(takesMaxReps({ ...pull, equipment: 'barbell' })).toBe(false);
    expect(takesMaxReps({ ...pull, equipment: 'rower' })).toBe(false);
    expect(takesMaxReps({ ...pull, tempi: [] })).toBe(false);
  });
  it('gelten von 1 bis 999, ganze Wdh', () => {
    const reads = (reps: number) => parseExercise({ ...pull, maxReps: { reps, date: '2026-12-01' } }).ok;
    expect([1, 999, 0, 1000, 2.5].map(reads)).toEqual([true, true, false, false, false]);
  });
  it('gleicher Wert behält sein Datum, nach zwölf Wochen ist er damit bestätigt', () => {
    const old = { reps: 12, date: '2026-12-01' };
    expect(maxRepsFrom(old, 12, '2026-12-26')).toBe(old);
    expect(maxRepsFrom(old, 13, '2026-12-26')).toEqual({ reps: 13, date: '2026-12-26' });
    expect(maxRepsFrom(old, 12, '2027-04-01').date).toBe('2027-04-01');
  });
});

describe('RPE ausgeruht im Editor', () => {
  const label = (e: Partial<Entry>, m: Partial<Module> = {}) => {
    const one = entry(e);
    const set = restedSet(one, mod({ ...m, entries: [one] }), pull);
    return set && restedLabel(set);
  };
  const reps = (value: number) => label({ dose: { mode: 'fixed', value } });
  it('RPE = 10 − (Max-Wdh − Wdh), mit den Wörtern der Ziel-RPE', () => {
    expect(reps(12)).toBe('Du schaffst 12 am Stück: 12 sind ausgeruht RPE 10, maximal.');
    expect(reps(10)).toBe('Du schaffst 12 am Stück: 10 sind ausgeruht RPE 8, hart.');
    expect(reps(8)).toBe('Du schaffst 12 am Stück: 8 sind ausgeruht RPE 6, moderat.');
    expect(reps(5)).toBe('Du schaffst 12 am Stück: 5 sind ausgeruht RPE ≤5, leicht.');
  });
  it('mehr als die Max-Wdh geht nicht am Stück', () => {
    expect(reps(15)).toBe('Du schaffst 12 am Stück: 15 gehen nur mit Pause.');
  });
  it('beim Schema zählt der größte Satz', () => {
    expect(label({ dose: { mode: 'schema', factor: 0.5 } }, { schema: [21, 15, 9] })).toMatch(/: 11 sind ausgeruht RPE 9,/);
  });
  it('steht nur bei festen Wdh nur mit Körpergewicht', () => {
    expect(label({ load: { kind: 'bodyweight' } })).toBeDefined();
    // Fehlt der Zusatz am Ort, ist es nur BW.
    expect(label({ load: { kind: 'added', want: 10 } })).toBeDefined();
    expect(label({ load: { kind: 'added', kg: 10 } })).toBeUndefined();
    expect(label({ load: { kind: 'assist', kg: 15 } })).toBeUndefined();
    expect(label({ dose: { mode: 'max' } })).toBeUndefined();
    expect(label({ measure: 'seconds' })).toBeUndefined();
    const { maxReps: _, ...none } = pull;
    expect(restedSet(entry(), mod(), none)).toBeUndefined();
  });
});

describe('Neue Max-Wdh nach dem Workout', () => {
  const result = (moduleIndex: number, over: Partial<ModuleResult> = {}): ModuleResult => ({
    moduleIndex,
    startMs: 0,
    endMs: 60_000,
    splitsMs: [],
    rounds: 0,
    capped: false,
    skipped: false,
    ...over,
  });
  const max = entry({ dose: { mode: 'max' } });
  const intervals = (rounds: number, over: Partial<Entry> = {}) =>
    mod({ format: { kind: 'intervals', workSec: 60, restSec: 60, rounds } as Module['format'], entries: [{ ...max, ...over }] });
  /** Trägt unter „Anpassen“ so viele Wdh ein, beide Seiten zusammen; die Schätzung ist auf 10 je Satz festgelegt. */
  const hints = (
    modules: Module[],
    done: (number | undefined)[],
    guessed: number[],
    results = modules.map((_, i) => result(i)),
    loads = {},
  ) => {
    const adjust = Object.fromEntries(done.flatMap((n, i) => (n === undefined ? [] : [[`${i}|e1`, n - (guessed[i] ?? 0)]])));
    const guesses = Object.fromEntries(modules.map((_, i) => [`${i}|e1`, 10]));
    return maxHints({ id: 'w', name: 'W', modules } as Workout, results, lib, { adjust, guesses, loads });
  };

  it('ein Satz mit mehr als bisher wird angeboten, gleich viel oder weniger nicht', () => {
    expect(hints([intervals(1)], [14], [10])).toEqual([{ exerciseId: 'pull-up', from: 12, to: 14, total: 14, sets: 1 }]);
    expect(hints([intervals(1)], [12], [10])).toEqual([]);
  });
  it('die Schätzung zählt nie', () => {
    expect(hints([intervals(1)], [undefined], [10])).toEqual([]);
    const easy = new Map([[pull.id, { ...pull, maxReps: { reps: 3, date: '2026-12-01' } }]]);
    expect(maxHints({ id: 'w', name: 'W', modules: [intervals(1)] } as Workout, [result(0)], easy, {})).toEqual([]);
  });
  it('genau die geschätzte Zahl eingetragen zählt wie jede andere, auch gespeichert (B-246)', () => {
    const adjust = { '0|e1': 0 };
    const w = { id: 'w', name: 'W', modules: [intervals(1)] } as Workout;
    expect(maxHints(w, [result(0)], lib, { adjust, guesses: { '0|e1': 18 } })).toMatchObject([{ to: 18, sets: 1 }]);
    expect(inputOf({ ...draftOf(undefined), adjust }, {}).adjust).toEqual(adjust);
    const m = intervals(1);
    const guessed = (c: Corrections) => doneEntries(m, lib, workedOf(m, result(0), c))[0]?.guessed;
    expect([guessed({}), guessed({ adjust })]).toEqual([true, false]);
  });
  it('bei mehreren Sätzen der Schnitt, aufgerundet', () => {
    expect(hints([intervals(3)], [40], [30])).toMatchObject([{ to: 14, total: 40, sets: 3 }]);
    expect(hints([intervals(3)], [36], [30])).toEqual([]);
  });
  it('beide Seiten zählen als eigene Sätze', () => {
    const sides = mod({ entries: [entry({ dose: { mode: 'max' }, sides: 'sequential' })] });
    expect(hints([sides], [28], [20])).toMatchObject([{ to: 14, sets: 2 }]);
    expect(hints([intervals(2, { sides: 'sequential' })], [28], [20])).toMatchObject([{ to: 14, sets: 2 }]);
    for (const sides of ['alternating', 'sequential'] as const) {
      expect(hints([intervals(1, { sides })], [28], [10])).toMatchObject([{ to: 14, sets: 2 }]);
    }
    expect(hints([intervals(2, { sides: 'alternating' })], [56], [20])).toMatchObject([{ to: 14, sets: 4 }]);
  });
  it('beim AMRAP zählt die angefangene Runde als Satz mit', () => {
    const amrap = mod({ format: { kind: 'amrap', durationSec: 600 }, entries: [max] });
    expect(hints([amrap], [40], [20], [result(0, { rounds: 2 })])).toMatchObject([{ to: 14, sets: 3 }]);
    expect(hints([amrap], [14], [0], [result(0)])).toMatchObject([{ to: 14, sets: 1 }]);
  });
  it('mit Zusatz oder Hilfe nicht, auch wenn sie erst danach eingetragen ist', () => {
    expect(hints([intervals(1, { load: { kind: 'added', kg: 10 } })], [14], [10])).toEqual([]);
    expect(hints([intervals(1)], [14], [10], undefined, { '0|e1': { kind: 'assist', kg: 15 } })).toEqual([]);
    expect(
      hints([intervals(1, { load: { kind: 'added', kg: 10 } })], [14], [10], undefined, { '0|e1': { kind: 'bodyweight' } }),
    ).toHaveLength(1);
  });
  it('aus mehreren Modulen zählt das beste', () => {
    expect(hints([intervals(1), intervals(1), intervals(1)], [13, 16, 14], [10, 10, 10])).toMatchObject([{ from: 12, to: 16 }]);
  });
  it('angenommen steht der Wert mit dem Datum des Workouts im Steckbrief', () => {
    const maxReps = hints([intervals(1)], [14], [10]);
    expect(withAccepted(pull, { offers: [], oneRms: [], maxReps }, '2026-12-26').maxReps).toEqual({ reps: 14, date: '2026-12-26' });
  });
});
