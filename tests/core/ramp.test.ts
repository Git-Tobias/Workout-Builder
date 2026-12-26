import { describe, expect, it } from 'vitest';
import { builtinGear } from '../../src/core/equipment/catalog';
import type { Location } from '../../src/core/equipment/location';
import type { Exercise } from '../../src/core/library/exercise';
import { START_EXERCISES } from '../../src/core/library/start-exercises';
import { entryIn, turnOf } from '../../src/core/timer/dose';
import type { Entry, Load, Module, Workout } from '../../src/core/timer/model';
import { balance, doneEntries, needs } from '../../src/core/workout/balance';
import { atPlace, loadsOver, newWorkout } from '../../src/core/workout/edit';
import { exerciseHistory } from '../../src/core/workout/exercise-history';
import type { HistoryEntry } from '../../src/core/workout/history';
import { type Review, ratedRows, rateItems } from '../../src/core/workout/review';
import { parseWorkoutText, workoutToText } from '../../src/core/workout/text';
import { adjustKey } from '../../src/core/workout/used-load';
import { gearParts, loadLabel } from '../../src/i18n/de';

// Gewicht je Runde (E-262), Sätze aus docs/spezifikation/bibliothek.md. Testwerte allgemein (E-007).
const WEIGHTS = { heavy: 80, moderate: 70, light: 60, volume: 50 };
const EXERCISES: readonly Exercise[] = START_EXERCISES.map((e) => (e.id === 'deadlift' ? { ...e, weights: WEIGHTS } : e));
const lib = new Map(EXERCISES.map((e) => [e.id, e]));
const gym: Location = {
  id: 'gym',
  name: 'Gym',
  gear: [{ ...builtinGear('kettlebell'), load: { kind: 'fixed', items: [16, 20, 24].map((kg) => ({ kg, count: 2 })) } }],
  v: 3,
} as unknown as Location;

let n = 0;
const read = (lines: readonly string[], location?: Location) =>
  parseWorkoutText(lines.join('\n'), {
    exercises: EXERCISES,
    equipLabel: () => undefined,
    newId: () => `i${++n}`,
    ...(location ? { location } : {}),
  });
const moduleOf = (lines: readonly string[], location?: Location): Module => {
  const r = read(lines, location);
  expect([...r.unknown, ...r.unread]).toEqual([]);
  return r.modules[0] as Module;
};
const first = (m: Module): Entry => m.entries[0] as Entry;
const wo = (...modules: Module[]): Workout => ({ ...newWorkout('w', 'm', 0), modules });
/** Gewichte der Einsätze 1 bis `turns`. */
const kgs = (m: Module, turns: number, e = first(m)) => Array.from({ length: turns }, (_, i) => entryIn(e, m, i + 1).load?.kg);
const lines = (kg: string) => ['3 Runden For Time', `- 5x Deadlift w/ ${kg}`];

describe('Welche Runde welches Gewicht hat', () => {
  it('For Time: jede Runde ein Schritt, auch abwärts', () => {
    expect(kgs(moduleOf(lines('60kg +10kg je Runde')), 3)).toEqual([60, 70, 80]);
    expect(kgs(moduleOf(lines('80kg -10kg je Runde')), 3)).toEqual([80, 70, 60]);
  });
  it('mit Schema gehört das Gewicht zur Stufe, auch wenn sie im AMRAP von vorn beginnt', () => {
    expect(kgs(moduleOf(['For Time 5-3-1', '- Deadlift w/ 60kg +10kg je Runde']), 3)).toEqual([60, 70, 80]);
    expect(kgs(moduleOf(['AMRAP 12 5-3-1', '- Deadlift w/ 60kg +10kg je Runde']), 5)).toEqual([60, 70, 80, 60, 70]);
  });
  it('im AMRAP ohne Schema steigt es mit jeder getippten Runde', () => {
    const open = moduleOf(['AMRAP 12', '- 5x Deadlift w/ 60kg +5kg je Runde']);
    expect(kgs(open, 5)).toEqual([60, 65, 70, 75, 80]);
    // Ab der 51. Runde bleibt es beim letzten.
    expect(kgs(open, 52).slice(48)).toEqual([300, 305, 305, 305]);
  });
  it('EMOM im Wechsel und Intervalle zählen die Einsätze der Übung', () => {
    const m = moduleOf(['EMOM x 6 im Wechsel', '- 5x Deadlift w/ 60kg +10kg je Runde', '- 10x Push-up']);
    expect(loadsOver(first(m), m).map((l) => l.kg)).toEqual([60, 70, 80]);
    expect([1, 3, 5].map((r) => entryIn(first(m), m, turnOf(m, r)).load?.kg)).toEqual([60, 70, 80]);
    expect(first(moduleOf(['4 x 40/20', '- Deadlift w/ 60kg +10kg je Runde', '- Push-up'])).ramp?.steps).toHaveLength(1);
  });
});

describe('Jedes Gewicht kommt vom Ziel der ersten Runde aus', () => {
  const swing = ['3 Runden For Time', '- 10x KB Swing w/ 16kg +5kg je Runde'];
  it('und wird am Ort gerundet; gibt es nichts Schwereres, bleibt es beim letzten', () => {
    const loads = loadsOver(first(moduleOf(swing, gym)), moduleOf(swing, gym));
    expect(loads.map((l) => [l.kg, l.want])).toEqual([
      [16, undefined],
      [20, 21],
      [24, 26],
    ]);
    const four = ['5 Runden For Time', '- 10x KB Swing w/ 16kg +4kg je Runde'];
    expect(kgs(moduleOf(four, gym), 5)).toEqual([16, 20, 24, 24, 24]);
  });
  it('ein anderer Ort rechnet alle neu, zurück ohne Ort steht wieder das Ziel', () => {
    const w = wo(moduleOf(swing));
    const there = atPlace(w, lib, gym, () => undefined);
    expect(kgs(there.modules[0] as Module, 3)).toEqual([16, 20, 24]);
    const back = atPlace(there, lib, undefined, () => undefined);
    expect(kgs(back.modules[0] as Module, 3)).toEqual([16, 21, 26]);
  });
  it('leichter hört vor null auf', () => {
    expect(kgs(moduleOf(['4 Runden For Time', '- 5x Deadlift w/ 20kg -10kg je Runde']), 4)).toEqual([20, 10, 10, 10]);
  });
  it('Körpergewicht: über null hinweg von der Hilfe zum Zusatz', () => {
    const m = moduleOf(['3 Runden For Time', '- 5x Pull-up w/ -10kg Band +10kg je Runde']);
    expect(loadsOver(first(m), m).map((l) => [l.kind, l.kg])).toEqual([
      ['assist', 10],
      ['bodyweight', undefined],
      ['added', 10],
    ]);
    expect(loadLabel(first(m), m)).toContain('BW');
  });
});

describe('Anzeige', () => {
  const label = (head: string, kg: string) => {
    const m = moduleOf([head, `- 5x Deadlift w/ ${kg}`]);
    return loadLabel(first(m), m)?.replaceAll('\u00a0', ' ');
  };
  it('alle Gewichte, ab sechs kurz, im AMRAP offen', () => {
    expect(label('3 Runden For Time', '60kg +10kg je Runde')).toBe('60-70-80 kg');
    expect(label('8 Runden For Time', '60kg +5kg je Runde')).toBe('60-65-70 … 95 kg');
    expect(label('AMRAP 12', '60kg +5kg je Runde')).toBe('60-65-70 … kg');
    const m = moduleOf(['3 Runden For Time', '- 5x Pull-up w/ BW +5kg je Runde']);
    expect(loadLabel(first(m), m)?.replaceAll('\u00a0', ' ')).toBe('BW + 0-5-10 kg');
  });
  it('Bereitlegen nennt jedes, im AMRAP so viele wie geschätzte Runden', () => {
    const kg = (m: Module) =>
      needs(wo(m), lib, (e) => gearParts(e, lib.get(e.exerciseId ?? ''), undefined)).flatMap((x) => x.loads.map((l) => l.kg));
    expect(kg(moduleOf(lines('60kg +10kg je Runde')))).toEqual([60, 70, 80]);
    const open = kg(moduleOf(['AMRAP 3', '- 10x Deadlift w/ 60kg +5kg je Runde', '- 200 m Run']));
    expect(open.length).toBeGreaterThan(0);
    expect(open.length).toBeLessThan(6);
  });
});

describe('Bilanz und Danach', () => {
  const m = moduleOf(lines('60kg +10kg je Runde'));
  const id = first(m).id;
  const result = (rounds: number) => ({
    moduleIndex: 0,
    startMs: 0,
    endMs: 60_000,
    splitsMs: Array.from({ length: rounds }, (_, i) => (i + 1) * 1000),
    rounds,
    capped: rounds < 3,
    skipped: false,
  });

  it('jede Runde zählt für den Bereich, dessen Arbeitsgewicht am nächsten liegt', () => {
    const ranges = (line: string) => {
      const x = moduleOf(['3 Runden For Time', line]);
      return loadsOver(first(x), x).map((l) => l.range);
    };
    expect(ranges('- 15x Deadlift w/ 60kg +10kg je Runde')).toEqual(['Light', 'Moderate', 'Heavy']);
    expect(ranges('- 5x Deadlift w/ 80kg -10kg je Runde')).toEqual(['Heavy', 'Moderate', 'Light']);
    // Schwerer nie in einen leichteren Bereich als die erste Runde, leichter nie in einen schwereren.
    expect(ranges('- 5x Deadlift w/ 40kg +10kg je Runde')).toEqual(['Heavy', 'Heavy', 'Heavy']);
    expect(ranges('- 25x Deadlift w/ 90kg -5kg je Runde')).toEqual(['Volume', 'Volume', 'Volume']);
    expect(balance(wo(m), lib).find((t) => t.family === 'hinge')?.amount.reps).toBe(15);
  });
  it('nur geschaffte Runden haben ein Gewicht', () => {
    const loads = (rounds: number) => doneEntries(m, lib, { rounds })[0]?.loads.map((l) => l.load?.kg);
    expect(loads(3)).toEqual([60, 70, 80]);
    expect(loads(2)).toEqual([60, 70]);
    expect(loads(0)).toEqual([60]);
  });
  it('auch nach nur einer Runde folgt kein Angebot und kein 1RM-Hinweis', () => {
    const [item] = rateItems(wo(m), [result(1)], lib);
    expect(item?.verdictOnly).toBe(true);
    expect(item?.moved).toBeUndefined();
  });
  it('eine Korrektur gilt nur für ihre Runde, in Bewertung und Verlauf', () => {
    const [item] = rateItems(wo(m), [result(3)], lib);
    expect(item).toMatchObject({ exerciseId: 'deadlift', load: { kg: 60 }, verdictOnly: true });
    expect(item?.also?.map((l) => l.kg)).toEqual([70, 80]);
    const review = {
      stars: 4,
      rpe: { [item?.key ?? '']: 8 },
      extraReps: {},
      loads: { [adjustKey(0, id, 3)]: { kg: 75 } },
    } as unknown as Review;
    const kg = (row: { load: Load; also?: readonly Load[] } | undefined) => row && [row.load, ...(row.also ?? [])].map((l) => l.kg);
    expect(kg(ratedRows(wo(m), [result(3)], review)[0])).toEqual([60, 70, 75]);
    const done: HistoryEntry = {
      id: 'h',
      workoutId: 'w',
      date: '2026-12-01',
      endedAt: 1,
      grossMs: 60_000,
      results: [result(3)],
      workout: wo(m),
      review,
      v: 1,
    };
    const [time] = exerciseHistory([done], 'deadlift');
    expect(kg(time?.sets[0])).toEqual([60, 70, 75]);
    expect(time?.sets[0]?.rpe).toBe(8);
    expect(kg(exerciseHistory([{ ...done, results: [result(2)] }], 'deadlift')[0]?.sets[0])).toEqual([60, 70]);
  });
});

it('Zusatz erst ab der zweiten Runde: Die Zeile in „Danach“ bleibt, auch wenn man ihn auf null korrigiert', () => {
  const m = moduleOf(['2 Runden For Time', '- 5x Pull-up w/ BW +10kg je Runde']);
  const results = [{ moduleIndex: 0, startMs: 0, endMs: 1, splitsMs: [1, 2], rounds: 2, capped: false, skipped: false }];
  const rows = (loads: Review['loads']) => rateItems(wo(m), results, lib, 80, loads ? { loads } : {}).map((i) => i.name);
  expect(rows(undefined)).toEqual(['Pull-up']);
  expect(rows({ [adjustKey(0, first(m).id, 2)]: { kind: 'bodyweight' } })).toEqual(['Pull-up']);
});

describe('Als Text', () => {
  const line = (kg: string) =>
    workoutToText(wo(moduleOf(lines(kg))))
      .split('\n')
      .at(-1);
  it('schreibt Startgewicht und Schritt', () => {
    expect(line('60kg +10kg je Runde')).toBe('- 5x Deadlift w/ 60kg +10kg je Runde');
    expect(line('80kg -2,5kg je Runde')).toBe('- 5x Deadlift w/ 80kg -2,5kg je Runde');
  });
  it.each(['60-70-80kg', '60-70-80 kg', '60 kg + 10 kg pro Runde', '60kg +10kg per round', '60kg +10kg/Runde'])('liest „%s“', (kg) => {
    expect(line(kg)).toBe('- 5x Deadlift w/ 60kg +10kg je Runde');
  });
  it('Reihen beim Zusatz und bei der Hilfe', () => {
    const pull = (load: string) => first(moduleOf(['3 Runden For Time', `- 5x Pull-up w/ ${load}`]));
    expect(pull('+5-10-15kg Dip Belt')).toMatchObject({ load: { kind: 'added', kg: 5, via: 'dipBelt' }, ramp: { by: 5 } });
    expect(pull('-15-10-5kg Band')).toMatchObject({ load: { kind: 'assist', kg: 15 }, ramp: { by: 5 } });
  });
  it.each(['60-65-80kg', '16-24kg'])('meldet „%s“ statt zu raten', (kg) => {
    expect(read(lines(kg)).unread.map((u) => u.text)).toEqual([expect.stringContaining(kg)]);
  });
});
