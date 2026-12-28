import { describe, expect, it } from 'vitest';
import { patternCounter } from '../../src/core/calendar/week';
import type { Exercise } from '../../src/core/library/exercise';
import { START_EXERCISES } from '../../src/core/library/start-exercises';
import type { ModuleResult } from '../../src/core/timer/engine';
import type { Workout } from '../../src/core/timer/model';
import { balance, needs, workoutSec } from '../../src/core/workout/balance';
import { problems } from '../../src/core/workout/edit';
import { exerciseHistory } from '../../src/core/workout/exercise-history';
import { describeWorkout } from '../../src/core/workout/find';
import { type HistoryEntry, mainResult } from '../../src/core/workout/history';
import { maxHints, type Review, ratedRows, rateItems } from '../../src/core/workout/review';
import { parseWorkoutText } from '../../src/core/workout/text';
import { adjustKey } from '../../src/core/workout/used-load';

// Warm-up und Cool-down (E-277): zählen zur Dauer, aber zu keinem Muster, beschreiben das Workout nicht und stehen nie allein.
const lib = new Map(START_EXERCISES.map((e) => [e.id, e]));
let ids = 0;
const wod = (...lines: string[]): Workout => {
  const r = parseWorkoutText(lines.join('\n'), { exercises: START_EXERCISES, equipLabel: () => undefined, newId: () => `n${ids++}` });
  expect([...r.unknown, ...r.unread]).toEqual([]);
  return { id: 'w', name: 'Test', modules: r.modules };
};
const WARM = ['Warm-up: 2 Runden For Time', '- 250 m Row', '- 10x Air Squat', ''];
const MAIN = ['Hauptteil: AMRAP 10', '- 10x Push-up', ''];
const COOL = ['Cool-down: EMOM 3', '- 5x Pull-up'];
const full = wod(...WARM, ...MAIN, ...COOL);

const result = (moduleIndex: number, more: Partial<ModuleResult> = {}): ModuleResult => ({
  moduleIndex,
  startMs: 0,
  endMs: 600_000,
  splitsMs: [],
  rounds: 5,
  capped: false,
  skipped: false,
  ...more,
});
const done = (workout: Workout, results = workout.modules.map((_, i) => result(i))): HistoryEntry =>
  ({ id: 'h', workoutId: 'w', workout, date: '2026-12-28', startedAt: 0, endedAt: 1, results, v: 1 }) as unknown as HistoryEntry;

describe('Muster', () => {
  const count = patternCounter(START_EXERCISES);
  it('zählen nur aus den übrigen Modulen, geplant wie gemacht', () => {
    for (const c of [count.planned(full), count.done(done(full))]) {
      expect(c.families).toEqual(['push']);
      expect([...c.amounts.keys()]).toEqual(['pushH']);
      expect([...c.work.keys()]).toEqual(['pushH']);
      expect(c.exercises.size).toBe(1);
    }
    expect(balance(full, lib).map((t) => t.family)).toEqual(['push']);
  });
  it('gemacht behalten die übrigen Module ihre eigenen Runden', () => {
    const e = done(full, [result(0, { rounds: 2 }), result(1, { rounds: 7 }), result(2, { rounds: 3 })]);
    expect(count.done(e).amounts.get('pushH')?.reps).toBe(70);
  });
  it('dieselbe Übung im Hauptteil zählt, aber nur von dort', () => {
    const w = wod('Warm-up: 1 Runde For Time', '- 50x Air Squat', '', 'Hauptteil: 3 Runden For Time', '- 10x Air Squat');
    expect(count.planned(w).amounts.get('squat')?.reps).toBe(30);
  });
  it('nach einem Ende im Warm-up zählt keins', () => {
    expect(count.done(done(full, [result(0)])).patterns).toEqual([]);
  });
});

describe('Was weiter das ganze Workout zählt', () => {
  it('Dauer und Bereitlegen', () => {
    expect(workoutSec(full, lib)).toBeGreaterThan(workoutSec(wod(...MAIN), lib));
    expect(needs(full, lib, (e) => [{ name: e.name }]).map((n) => n.equipment)).toEqual(['Row', 'Air Squat', 'Push-up', 'Pull-up']);
  });
});

describe('Filter', () => {
  it('Body Focus, Kategorie und Timer sehen nur die übrigen Module, Suche und Equipment alles', () => {
    const [all, main] = [describeWorkout(full, START_EXERCISES), describeWorkout(wod(...MAIN), START_EXERCISES)];
    expect(all.focus).toEqual(main.focus);
    expect(all.categories).toEqual(['bodyweight']);
    expect(all.timers).toEqual(['amrap']);
    expect(all.words).toContain('row');
    expect(all.equip).toContain('erg');
    expect([main.equip.includes('none'), all.equip.includes('none')]).toEqual([true, false]);
  });
});

describe('Danach', () => {
  const squat: Exercise = { ...(lib.get('front-squat') as Exercise), oneRm: { kg: 100, date: '2026-01-01' } };
  const known = new Map(lib).set(squat.id, squat);
  const rated = (role: string) => {
    const w = wod(`${role}: 3 Runden For Time`, '- 5x Front Squat 40 kg @ RPE 6', '', ...MAIN);
    return rateItems(w, [result(0, { rounds: 3 }), result(1)], known).map((it) => it.exerciseId);
  };
  it('fragt nach keiner RPE und bietet damit auch kein Gewicht und kein 1RM an', () => {
    const main = rated('Warm-up');
    expect(main).not.toContain('front-squat');
    expect(rated('Buy-in')).toEqual(['front-squat', ...main]);
    expect(rated('Cool-down')).toEqual(main);
  });
  it('dieselbe Last in Warm-up und Hauptteil: Die RPE und das genutzte Gewicht gehören zum Hauptteil', () => {
    const w = wod('Warm-up: 1 Runde For Time', '- 5x Front Squat 40 kg', '', 'Hauptteil: 1 Runde For Time', '- 5x Front Squat 40 kg');
    const results = [result(0), result(1)];
    const [item] = rateItems(w, results, known);
    const warm = w.modules[0]?.entries[0]?.id ?? '';
    const review = { rpe: { [item?.key ?? '']: 8 }, extraReps: {}, loads: { [adjustKey(0, warm)]: { kg: 20 } } } as Review;
    expect(ratedRows(w, results, review)).toMatchObject([{ load: { kg: 40 }, rpe: 8 }]);
    expect(ratedRows(w, results, review)[0]?.also).toBeUndefined();
    const [time] = exerciseHistory([{ ...done(w, results), review }], 'front-squat');
    expect(time?.sets.map((s) => [s.load.kg, s.rpe])).toEqual([
      [20, undefined],
      [40, 8],
    ]);
  });
  it('und nach keinen neuen Max-Wdh', () => {
    const pull: Exercise = { ...(lib.get('pull-up') as Exercise), maxReps: { reps: 5, date: '2026-01-01' } };
    const hints = (role: string) => {
      const w = wod(`${role}: 1 Runde For Time`, '- Max Pull-up', '', ...MAIN);
      const id = w.modules[0]?.entries[0]?.id ?? '';
      return maxHints(w, [result(0, { rounds: 1 })], new Map(lib).set(pull.id, pull), { adjust: { [adjustKey(0, id)]: 20 } }).length;
    };
    expect([hints('Buy-in'), hints('Warm-up')]).toEqual([1, 0]);
  });
  it('das Ergebnis kommt nie aus Warm-up oder Cool-down', () => {
    const w = wod(...WARM, 'Finisher: AMRAP 2', '- 10x Push-up', '', ...COOL);
    const e = done(w, [result(0), result(1, { endMs: 120_000 }), result(2)]);
    expect(mainResult(e)?.moduleIndex).toBe(1);
    expect(mainResult(done(w, [result(0)]))).toBeUndefined();
  });
});

describe('Nie allein', () => {
  const kinds = (...lines: string[]) => problems(wod(...lines)).map((p) => p.kind);
  it('ohne weiteres Modul fehlt etwas zum Starten, eine Pause reicht nicht', () => {
    expect(kinds(...WARM)).toEqual(['onlyEasy']);
    expect(kinds(...WARM, ...COOL)).toEqual(['onlyEasy']);
    expect(kinds(...WARM, 'Pause 2', '', ...COOL)).toEqual(['onlyEasy']);
  });
  it('mit weiterem Modul nicht; eine Pause allein bleibt wie bisher', () => {
    expect(problems(full)).toEqual([]);
    expect(kinds('Pause 2')).toEqual([]);
  });
});

it('„Aufwärmen:“ im Text ist das Warm-up', () => {
  expect(wod('Aufwärmen: AMRAP 5', '- 10x Air Squat').modules[0]?.role).toBe('Warm-up');
});
