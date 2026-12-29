import { describe, expect, it } from 'vitest';
import { periodOf } from '../../src/core/calendar/body';
import { addDays } from '../../src/core/calendar/dates';
import { rangeSets, setCounter, setLevel, sumOf, weeklySets } from '../../src/core/calendar/sets';
import { PATTERN_FAMILIES, type PatternFamily } from '../../src/core/library/exercise';
import { START_EXERCISES } from '../../src/core/library/start-exercises';
import { RANGES } from '../../src/core/rules/ranges';
import { splitEntries } from '../../src/core/timer/dose';
import type { Entry, Load, Module, Workout } from '../../src/core/timer/model';
import { balance, doneEntries, plannedSets, type Worked, weightSets } from '../../src/core/workout/balance';
import { newWorkout, withSteps } from '../../src/core/workout/edit';
import type { HistoryEntry } from '../../src/core/workout/history';
import type { Review } from '../../src/core/workout/review';
import { parseWorkoutText } from '../../src/core/workout/text';
import { adjustKey, type UsedLoad } from '../../src/core/workout/used-load';
import { workoutMaker } from './random-workout';

// Sätze mit Gewicht je Bereich (E-321), Sätze aus docs/spezifikation/kalender.md „Sätze mit Gewicht“. Testwerte allgemein (E-007).
const lib = new Map(START_EXERCISES.map((e) => [e.id, e]));

let n = 0;
const moduleOf = (...lines: string[]): Module => {
  const r = parseWorkoutText(lines.join('\n'), { exercises: START_EXERCISES, equipLabel: () => undefined, newId: () => `i${++n}` });
  expect([...r.unknown, ...r.unread]).toEqual([]);
  return r.modules[0] as Module;
};
/** Ändert die Last jedes Eintrags. */
const withLoad = (m: Module, change: Partial<Load>): Module => ({
  ...m,
  entries: m.entries.map((e): Entry => ({ ...e, load: { ...e.load, ...change } })),
});
/** Wie der Verlauf es speichert: „nacheinander“ sind zwei Zeilen (E-128). */
const asDone = (m: Module): Module => ({ ...m, entries: splitEntries(m) });
/** Kein Bereich gewählt. */
const free = (m: Module): Module => ({
  ...m,
  entries: m.entries.map((e): Entry => {
    const { range: _, ...load } = e.load ?? {};
    return { ...e, load };
  }),
});

type Counts = readonly [heavy: number, moderate: number, light: number, volume: number];
/** Sätze je Bereich eines Moduls, Heavy zuerst. */
const counts = (m: Module, worked: Worked): Counts =>
  RANGES.map((r) =>
    weightSets(m, lib, worked)
      .filter((s) => s.range === r)
      .reduce((sum, s) => sum + s.sets, 0),
  ) as unknown as Counts;
const adjust = (by: number) => ({ adjust: () => by });
const used = (load: UsedLoad) => ({ load: () => load });

describe('Ein Satz ist eine Übung in einer Runde', () => {
  it('jede Runde einer, auch wenn die Runden zusammen viele Wdh sind', () => {
    expect(counts(moduleOf('10 Runden For Time', '- 5x Deadlift w/ 60kg'), { rounds: 10 })).toEqual([10, 0, 0, 0]);
    expect(counts(moduleOf('For Time', '- 150x Wall Ball w/ 6kg'), { rounds: 1 })).toEqual([0, 0, 0, 1]);
  });
  it('21-15-9 sind drei Sätze, jeder nach dem gewählten Bereich, ohne Wahl nach seinen Wdh', () => {
    const fran = moduleOf('For Time 21-15-9', '- Thruster w/ 40kg');
    expect(counts(withLoad(fran, { range: 'Light' }), { rounds: 3 })).toEqual([0, 0, 3, 0]);
    expect(counts(free(fran), { rounds: 3 })).toEqual([0, 1, 1, 1]);
  });
  it('AMRAP mit Schema nimmt die getippten Runden (P-04)', () => {
    const m = free(moduleOf('AMRAP 12 15-10-5', '- Deadlift w/ 60kg'));
    expect(counts(m, { rounds: 4 })).toEqual([1, 1, 2, 0]);
  });
  it.each(['je Seite', 'alternating'])('links und rechts sind einer: %s, auch in den zwei Zeilen des Verlaufs', (side) => {
    const m = moduleOf('3 Runden For Time', `- 5x KB Snatch w/ 20kg ${side}`);
    expect(counts(m, { rounds: 3 })).toEqual([3, 0, 0, 0]);
    expect(counts(asDone(m), { rounds: 3 })).toEqual([3, 0, 0, 0]);
  });
  it('fehlt nur rechts etwas, zählt die Seite mit mehr Sätzen', () => {
    const m = asDone(moduleOf('3 Runden For Time', '- 5x KB Snatch w/ 20kg je Seite'));
    const right = m.entries[1]?.id;
    expect(counts(m, { rounds: 3, adjust: (id) => (id === right ? -10 : undefined) })).toEqual([3, 0, 0, 0]);
  });
  it('je Seite im EMOM im Wechsel: beide Fenster zusammen sind einer, ein angefangener zählt ganz', () => {
    const m = moduleOf('EMOM 6 im Wechsel', '- 5x KB Snatch w/ 20kg je Seite', '- 10x Push-up');
    expect(counts(m, { rounds: 6 })).toEqual([2, 0, 0, 0]);
    expect(counts(asDone(m), { rounds: 6 })).toEqual([2, 0, 0, 0]);
    expect(counts(m, { rounds: 4 })).toEqual([2, 0, 0, 0]);
    expect(counts(m, { rounds: 3 })).toEqual([1, 0, 0, 0]);
  });
  it('Seite je Runde: die Seite mit mehr Runden', () => {
    const m = moduleOf('5 Runden For Time', '- 5x KB Snatch w/ 20kg Seite je Runde');
    expect([1, 2, 3, 5].map((rounds) => counts(m, { rounds })[0])).toEqual([1, 1, 2, 3]);
    // Links macht hier immer 5 Wdh, rechts immer 10: von jedem zwei Sätze.
    const uneven = free(moduleOf('For Time 5-10-5-10', '- KB Snatch w/ 20kg Seite je Runde'));
    expect(counts(uneven, { rounds: 4 })).toEqual([2, 2, 0, 0]);
    expect(counts(uneven, { rounds: 3 })).toEqual([2, 1, 0, 0]);
    // Ohne Runden eingetragen wechseln die Seiten ebenso: 15 Wdh sind drei Runden.
    expect(counts(moduleOf('AMRAP 12', '- 5x KB Snatch w/ 20kg Seite je Runde'), { rounds: 0, ...adjust(15) })).toEqual([2, 0, 0, 0]);
  });
  it('ein Einschub zählt, so oft er dran war', () => {
    const m = moduleOf('AMRAP 12', '- 10x Push-up', '- 5x Deadlift w/ 60kg alle 4 min');
    expect(counts(m, { rounds: 6, inserts: 2 })).toEqual([2, 0, 0, 0]);
    expect(counts(m, { rounds: 6 })).toEqual([0, 0, 0, 0]);
  });
});

describe('Was zählt', () => {
  const three = (line: string) => moduleOf('3 Runden For Time', line);
  it('Equipment mit Gewichten, auch ohne eingetragenes Gewicht', () => {
    expect(counts(three('- 5x Front Squat'), { rounds: 3 })).toEqual([3, 0, 0, 0]);
  });
  it('Körpergewicht nur mit Zusatz, der schwerer macht', () => {
    expect(counts(three('- 5x Pull-up w/ BW + 10kg Dip Belt'), { rounds: 3 })).toEqual([3, 0, 0, 0]);
    expect(counts(three('- 5x Pull-up w/ BW'), { rounds: 3 })).toEqual([0, 0, 0, 0]);
    expect(counts(three('- 5x Pull-up'), { rounds: 3 })).toEqual([0, 0, 0, 0]);
    expect(counts(withLoad(three('- 5x Pull-up w/ -10kg Band'), { range: 'Heavy' }), { rounds: 3 })).toEqual([0, 0, 0, 0]);
  });
  it('es gilt die genutzte Last: Gürtel weggelassen zählt nicht, Zusatz statt nur Körpergewicht zählt (P-34)', () => {
    expect(counts(three('- 5x Pull-up w/ BW + 10kg Dip Belt'), { rounds: 3, ...used({ kind: 'bodyweight' }) })).toEqual([0, 0, 0, 0]);
    expect(counts(three('- 5x Pull-up w/ BW + 10kg Dip Belt'), { rounds: 3, ...used({ kind: 'assist', kg: 10 }) })).toEqual([0, 0, 0, 0]);
    expect(counts(three('- 5x Pull-up w/ BW'), { rounds: 3, ...used({ kind: 'added', kg: 5 }) })).toEqual([3, 0, 0, 0]);
    expect(counts(three('- 5x Pull-up'), { rounds: 3, ...used({ kind: 'added', kg: 5 }) })).toEqual([3, 0, 0, 0]);
  });
  it('ein Zusatz, der erst später dazukommt, zählt ab dieser Runde', () => {
    const m = three('- 5x Pull-up w/ BW +10kg je Runde');
    expect(counts(m, { rounds: 3 })).toEqual([2, 0, 0, 0]);
    expect(counts(m, { rounds: 3, load: (_, step) => (step === 3 ? { kind: 'bodyweight' } : undefined) })).toEqual([1, 0, 0, 0]);
  });
  it('Warm-up, Cool-down und unbekannte Übungen zählen nicht', () => {
    const m = three('- 5x Deadlift w/ 60kg');
    for (const role of ['Warm-up', 'Cool-down']) expect(counts({ ...m, role }, { rounds: 3 })).toEqual([0, 0, 0, 0]);
    expect(weightSets(m, new Map(), { rounds: 3 })).toEqual([]);
  });
  it('Meter und Zeit nur mit gewähltem Bereich, Cal nie von selbst', () => {
    const carry = three('- 40m Farmer Carry w/ 2x24kg');
    expect(counts(free(carry), { rounds: 3 })).toEqual([0, 0, 0, 0]);
    expect(counts(withLoad(carry, { range: 'Moderate' }), { rounds: 3 })).toEqual([0, 3, 0, 0]);
    expect(counts(free(three('- 30 s Front Squat w/ 40kg')), { rounds: 3 })).toEqual([0, 0, 0, 0]);
  });
});

describe('Bereich', () => {
  const five = moduleOf('5 Runden For Time', '- 5x Deadlift w/ 60kg');
  it('der gewählte gilt vor den Wdh', () => {
    expect(counts(withLoad(five, { range: 'Light' }), { rounds: 5 })).toEqual([0, 0, 5, 0]);
    expect(counts(free(five), { rounds: 5 })).toEqual([5, 0, 0, 0]);
  });
  it.each([
    [1, 'heavy'],
    [6, 'heavy'],
    [7, 'moderate'],
    [12, 'moderate'],
    [13, 'light'],
    [19, 'light'],
    [20, 'volume'],
  ] as const)('%i Wdh je Satz sind %s', (reps, range) => {
    const m = free(moduleOf('For Time', `- ${reps}x Deadlift w/ 60kg`));
    expect(weightSets(m, lib, { rounds: 1 }).map((s) => s.range)).toEqual([range]);
  });
  it('je Seite gelten die Wdh einer Seite', () => {
    expect(counts(free(moduleOf('For Time', '- 10x KB Snatch w/ 20kg je Seite')), { rounds: 1 })).toEqual([0, 1, 0, 0]);
  });
  it('ein anderes Gewicht als geplant ändert ihn nicht', () => {
    expect(counts(five, { rounds: 5, ...used({ kg: 30 }) })).toEqual([5, 0, 0, 0]);
  });
});

describe('Gewicht je Runde (E-262)', () => {
  it('ändern sich auch die Wdh, entscheiden die Wdh jeder Runde', () => {
    const m = withLoad(moduleOf('For Time 10-8-6-4-2', '- Deadlift w/ 60kg +10kg je Runde'), { range: 'Heavy' });
    expect(counts(m, { rounds: 5 })).toEqual([3, 2, 0, 0]);
    // Nach Plan: Auch wer nach der ersten Runde aufhört, bekommt deren Wdh.
    expect(counts(m, { rounds: 1 })).toEqual([0, 1, 0, 0]);
  });
  it('bleiben sie gleich, wandert der gewählte Bereich mit', () => {
    const m = moduleOf('3 Runden For Time', '- 5x Deadlift w/ 60kg +10kg je Runde');
    const [e] = m.entries as [Entry];
    const steps = (['Light', 'Moderate'] as const).map((range) => ({ load: { range, kg: 70 } }));
    const moved: Module = { ...m, entries: [{ ...e, load: { ...e.load, range: 'Volume' }, ramp: { by: 10, steps } }] };
    expect(counts(moved, { rounds: 3 })).toEqual([0, 1, 1, 1]);
    expect(counts(free(m), { rounds: 3 })).toEqual([3, 0, 0, 0]);
  });
  it('ohne Steigerung gilt der gewählte Bereich für alle Runden', () => {
    const m = withLoad(moduleOf('For Time 10-8-6-4-2', '- Deadlift w/ 60kg'), { range: 'Heavy' });
    expect(counts(m, { rounds: 5 })).toEqual([5, 0, 0, 0]);
  });
});

describe('Angefangen, gefehlt, zusätzlich', () => {
  const m = moduleOf('AMRAP 12', '- 5x Deadlift w/ 60kg', '- 10x Push Press w/ 30kg');
  it('eine angefangene Runde zählt, soweit ihre Übungen dran waren', () => {
    expect(counts(m, { rounds: 3 })).toEqual([3, 3, 0, 0]);
    expect(counts(m, { rounds: 3, extraReps: 2 })).toEqual([4, 3, 0, 0]);
    expect(counts(m, { rounds: 3, extraReps: 6 })).toEqual([4, 4, 0, 0]);
  });
  const five = moduleOf('5 Runden For Time', '- 5x Deadlift w/ 60kg');
  it('fehlende Wdh: erst ein ganzer Satz weniger ändert die Zahl', () => {
    expect([-4, -5, -6, -10, -25].map((by) => counts(five, { rounds: 5, ...adjust(by) })[0])).toEqual([5, 4, 4, 3, 0]);
  });
  it('zusätzliche Wdh machen keinen neuen Satz; ohne Runden eingetragen so viele, wie sie füllen', () => {
    expect(counts(five, { rounds: 5, ...adjust(7) })).toEqual([5, 0, 0, 0]);
    const open = moduleOf('AMRAP 12', '- 5x Deadlift w/ 60kg');
    expect([3, 5, 6, 20].map((by) => counts(open, { rounds: 0, ...adjust(by) })[0])).toEqual([1, 1, 2, 4]);
    const max = free(moduleOf('AMRAP 2', '- max Deadlift w/ 60kg'));
    expect(counts(max, { rounds: 0, ...adjust(25) })).toEqual([0, 0, 0, 1]);
    const insert = moduleOf('AMRAP 12', '- 10x Push-up', '- 5x Deadlift w/ 60kg alle 4 min');
    expect(weightSets(insert, lib, { rounds: 3, adjust: (id) => (id === insert.entries[1]?.id ? 5 : undefined) })).toHaveLength(1);
  });
  it('ohne Runden eingetragene Wdh füllen Runde für Runde, mit Schema und Gewicht je Runde', () => {
    const m = free(moduleOf('AMRAP 12 5-10-15', '- Deadlift w/ 60kg'));
    expect(counts(m, { rounds: 0, ...adjust(30) })).toEqual(counts(m, { rounds: 3 }));
    expect(counts(m, { rounds: 0, ...adjust(12) })).toEqual([1, 1, 0, 0]);
    const heavier = withLoad(moduleOf('AMRAP 12', '- 5x Deadlift w/ 60kg +10kg je Runde'), { range: 'Moderate' });
    const ramped = {
      ...heavier,
      entries: heavier.entries.map((e) => withSteps(e, heavier, lib.get('deadlift'), undefined, () => undefined)),
    };
    expect(counts(ramped, { rounds: 0, ...adjust(15) })).toEqual(counts(ramped, { rounds: 3 }));
    // Ein Einschub, der nie dran war und doch eingetragen ist.
    const insert = moduleOf('AMRAP 12', '- 10x Push-up', '- 5x Deadlift w/ 60kg alle 4 min');
    const id = insert.entries[1]?.id;
    expect(counts(insert, { rounds: 3, adjust: (x) => (x === id ? 12 : undefined) })).toEqual([3, 0, 0, 0]);
  });
  it('nichts gemacht ist kein Satz', () => {
    expect(counts(five, { rounds: 0 })).toEqual([0, 0, 0, 0]);
  });
});

describe('Max', () => {
  const m = moduleOf('3 Runden For Time', '- max Deadlift w/ 60kg');
  const id = m.entries[0]?.id;
  const guess = () => 10;
  it('ohne Wahl nach der Schätzung, eingetragen nach dem Schnitt', () => {
    expect(counts(free(m), { rounds: 3, guess })).toEqual([0, 3, 0, 0]);
    // 30 geschätzt, 15 und 60 gemacht: im Schnitt 5 und 20 je Satz.
    expect(counts(free(m), { rounds: 3, guess, adjust: (x) => (x === id ? -15 : undefined) })).toEqual([3, 0, 0, 0]);
    expect(counts(free(m), { rounds: 3, guess, adjust: (x) => (x === id ? 30 : undefined) })).toEqual([0, 0, 0, 3]);
  });
  it('der gewählte Bereich gilt auch hier, und nichts ist nichts', () => {
    expect(counts(withLoad(m, { range: 'Heavy' }), { rounds: 3, guess, ...adjust(30) })).toEqual([3, 0, 0, 0]);
    expect(counts(m, { rounds: 3, guess, ...adjust(-30) })).toEqual([0, 0, 0, 0]);
  });
  it('eingetragen gilt der Schnitt auch, wenn die Zahl der Schätzung gleicht', () => {
    // 5, 10 und 15 geschätzt; 30 bestätigt sind im Schnitt 10 wie bei 29 und 31.
    const longer = free(moduleOf('Intervalle 20-40-60, Pause 30', '- max Deadlift w/ 60kg'));
    expect(counts(longer, { rounds: 3, guess: () => 5 })).toEqual([1, 1, 1, 0]);
    for (const by of [-1, 0, 1]) expect(counts(longer, { rounds: 3, guess: () => 5, ...adjust(by) })).toEqual([0, 3, 0, 0]);
    // Drei Sätze zu 6,9 stehen als 21 da; wer 21 bestätigt, hat 7 je Satz gemacht.
    expect(counts(free(m), { rounds: 3, guess: () => 6.9 })).toEqual([3, 0, 0, 0]);
    expect(counts(free(m), { rounds: 3, guess: () => 6.9, ...adjust(0) })).toEqual([0, 3, 0, 0]);
  });
  it('wo 0 Wdh stehen, zählt kein Satz (B-324)', () => {
    // Von 11 Wdh der angefangenen Runde gehen 10,7 an die Übung davor, für den Squat bleiben 0,3.
    const two = free(moduleOf('3 x 40/20', '- max Deadlift w/ 60kg', '- 10x Front Squat w/ 40kg'));
    const max = two.entries[0]?.id;
    const worked: Worked = { rounds: 0, extraReps: 11, guess: (x) => (x === max ? 10.7 : undefined) };
    expect(doneEntries(two, lib, worked).map((d) => d.done)).toEqual([11, 0]);
    expect(counts(two, worked)).toEqual([0, 1, 0, 0]);
  });
  it('auf 0 gestellt bleibt nichts übrig, auch bei einer Schätzung mit Komma (B-320)', () => {
    for (const each of [0.3, 1.1, 7.7]) {
      const all = Math.round(3 * each);
      expect(counts(m, { rounds: 3, guess: () => each, ...adjust(-all) })).toEqual([0, 0, 0, 0]);
    }
  });
});

/** Heute ist So 27. Dezember 2026. */
const TODAY = '2026-12-27';
const count = setCounter(START_EXERCISES);
interface Done {
  readonly rounds?: number;
  readonly capped?: boolean;
  readonly skipped?: boolean;
  readonly review?: Partial<Review>;
}
const done = (date: string, m: Module, { rounds = 0, capped = false, skipped = false, review }: Done = {}): HistoryEntry =>
  ({
    id: `h-${date}-${++n}`,
    workoutId: 'w',
    date,
    endedAt: 1,
    grossMs: 60_000,
    results: [{ moduleIndex: 0, startMs: 0, endMs: 60_000, splitsMs: [], rounds, capped, skipped }],
    workout: { ...newWorkout('w', 'm', 0), modules: [m] } satisfies Workout,
    ...(review ? { review: { stars: 4, rpe: {}, extraReps: {}, ...review } } : {}),
    v: 1,
  }) as HistoryEntry;
const sum = (history: HistoryEntry[], weeks = 1) => rangeSets(TODAY, weeks, history, count, TODAY);
const list = (sets: Record<(typeof RANGES)[number], number>) => RANGES.map((r) => sets[r]);

describe('Zeitraum, Muster und Regionen', () => {
  const thruster = moduleOf('3 Runden For Time', '- 5x Thruster w/ 40kg');
  it('jedes Muster und jede Region zählt die Übung voll, alle zusammen einmal', () => {
    const s = sum([done(TODAY, thruster)]);
    expect(list(s.total)).toEqual([3, 0, 0, 0]);
    expect([list(s.families.squat), list(s.families.push), list(s.families.pull)]).toEqual([
      [3, 0, 0, 0],
      [3, 0, 0, 0],
      [0, 0, 0, 0],
    ]);
    expect([s.regions.quads.heavy, s.regions.glutes.heavy, s.regions.press.heavy, s.regions.grip.heavy]).toEqual([3, 3, 3, 0]);
  });
  it('trifft eine Übung dieselbe Region über zwei Muster, zählt sie dort einmal', () => {
    const s = sum([done(TODAY, moduleOf('2 Runden For Time', '- 5x Squat Clean w/ 40kg'))]);
    expect([s.regions.glutes.heavy, s.families.squat.heavy, s.families.hinge.heavy, sumOf(s.total)]).toEqual([2, 2, 2, 2]);
  });
  it('nur Trainings im Zeitraum, freies Training ohne Sätze', () => {
    const log = [done('2026-12-20', thruster), done('2026-12-21', thruster), done(TODAY, thruster)];
    expect(sum(log).total.heavy).toBe(6);
    expect(sum(log, 4).total.heavy).toBe(9);
    const freeTraining = { ...done(TODAY, thruster), results: [], logged: true, patterns: ['squat'] } as unknown as HistoryEntry;
    expect(sumOf(sum([freeTraining]).total)).toBe(0);
  });
  it('dieselben Wochen wie die Arbeitszeit: Künftiges und die Zeit vor dem ersten Training verdünnen nicht', () => {
    const log = [done('2026-12-14', thruster)];
    expect(sum(log, 12).weeks).toBe(2);
    expect(sum(log, 12).weeks).toBe(periodOf(TODAY, 12, log, TODAY).weeks);
  });
});

describe('Je Woche (E-324)', () => {
  const amrap = moduleOf('AMRAP 12', '- 5x Deadlift w/ 60kg');
  const thruster = moduleOf('3 Runden For Time', '- 5x Thruster w/ 40kg');
  it('eine Woche ohne Satz bleibt stehen, was fehlt, steht an seiner Woche', () => {
    const log = [done('2026-12-13', thruster), done('2026-12-21', amrap), done('2026-12-27', thruster), done('2026-12-28', thruster)];
    const weeks = weeklySets(TODAY, 3, log, count);
    expect(weeks.map((w) => [w.start, list(w.total), w.families.push.heavy, w.missing, [...w.unknown]])).toEqual([
      ['2026-12-07', [3, 0, 0, 0], 3, 0, []],
      ['2026-12-14', [0, 0, 0, 0], 0, 0, []],
      ['2026-12-21', [3, 0, 0, 0], 3, 1, ['hinge']],
    ]);
  });
});

describe('Stufe in der Figur', () => {
  it.each([
    [0, 1, 0],
    [1, 12, 1],
    [2, 1, 1],
    [3, 1, 2],
    [5, 1, 2],
    [6, 1, 3],
    [12, 4, 2],
    [24, 4, 3],
  ])('%i Sätze in %i Wochen sind Stufe %i', (sets, weeks, level) => {
    expect(setLevel(sets, weeks).level).toBe(level);
  });
  it('die Farbe passt immer zur gezeigten Zahl', () => {
    // 2,96 je Woche steht als 3 da, also ist es auch „mittel“.
    expect(setLevel(11, 26 / 7)).toEqual({ perWeek: 3, level: 2 });
  });
});

describe('Hinweis, wenn Runden und Wdh fehlen', () => {
  const amrap = moduleOf('AMRAP 12', '- 5x Deadlift w/ 60kg');
  const missing = (...log: HistoryEntry[]) => sum(log).missing;
  it('AMRAP ohne getippte und ohne eingetragene Runden', () => {
    expect(missing(done(TODAY, amrap))).toBe(1);
    expect(missing(done(TODAY, amrap, { rounds: 4 }))).toBe(0);
    expect(missing(done(TODAY, amrap, { review: { rounds: { 0: 5 } } }))).toBe(0);
    expect(missing(done(TODAY, amrap, { review: { rounds: { 0: 0 } } }))).toBe(0);
    expect(missing(done(TODAY, amrap, { review: { extraReps: { 0: 3 } } }))).toBe(0);
    const id = amrap.entries[0]?.id ?? '';
    expect(missing(done(TODAY, amrap, { review: { adjust: { [adjustKey(0, id)]: 20 } } }))).toBe(0);
  });
  it('auch 0 ist eingetragen: Bei Max bestätigt sie, dass es keine Wdh waren', () => {
    const max = moduleOf('AMRAP 12', '- max Deadlift w/ 60kg');
    const two = moduleOf('AMRAP 12', '- max Deadlift w/ 60kg', '- 5x Front Squat w/ 40kg');
    const zero = (m: Module) => ({ review: { adjust: { [adjustKey(0, m.entries[0]?.id ?? '')]: 0 } } });
    expect(missing(done(TODAY, max))).toBe(1);
    expect(missing(done(TODAY, max, zero(max)))).toBe(0);
    // Vom Front Squat weiß weiter niemand, wie viele es waren.
    expect(missing(done(TODAY, two, zero(two)))).toBe(1);
  });
  it('For Time, bei dem das Cap in der ersten Runde kam', () => {
    const m = moduleOf('For Time, Cap 10 min', '- 50x Deadlift w/ 60kg');
    expect(missing(done(TODAY, m, { capped: true }))).toBe(1);
    expect(missing(done(TODAY, m, { capped: true, review: { extraReps: { 0: 30 } } }))).toBe(0);
    expect(missing(done(TODAY, m))).toBe(0);
  });
  it('vorzeitig beendet, bevor eine Runde getippt war: gemacht, aber niemand weiß, wie viel', () => {
    const five = moduleOf('5 Runden For Time', '- 5x Deadlift w/ 60kg');
    expect(missing(done(TODAY, five, { skipped: true }))).toBe(1);
    expect(missing(done(TODAY, five, { skipped: true, review: { rounds: { 0: 0 } } }))).toBe(0);
    expect(missing(done(TODAY, five, { skipped: true, review: { rounds: { 0: 2 } } }))).toBe(0);
  });
  it('nicht ohne Übung mit Gewicht, und je Workout einmal', () => {
    expect(missing(done(TODAY, moduleOf('AMRAP 12', '- 5x Pull-up')))).toBe(0);
    const two = done(TODAY, amrap);
    const both = {
      ...two,
      results: [two.results[0], { ...two.results[0], moduleIndex: 1 }],
      workout: { ...two.workout, modules: [amrap, amrap] },
    } as HistoryEntry;
    expect(missing(both)).toBe(1);
  });
});

describe('Zufällige Workouts (P-07)', () => {
  const { EXERCISES, randomWorkout, played } = workoutMaker(321);
  const log = Array.from({ length: 300 }, () => ({ ...played(randomWorkout()), date: TODAY }));
  const counter = setCounter(EXERCISES);
  it('ganze Zahlen, kein Muster und keine Region hat mehr als alle zusammen, und jeder Satz steht irgendwo', () => {
    for (const e of log) {
      const s = rangeSets(TODAY, 1, [e], counter, TODAY);
      for (const r of RANGES) {
        const parts = Object.values(s.families).map((f) => f[r]);
        for (const n of [s.total[r], ...parts, ...Object.values(s.regions).map((x) => x[r])]) {
          expect(Number.isInteger(n)).toBe(true);
          expect(n).toBeLessThanOrEqual(s.total[r]);
        }
        expect(parts.reduce((a, b) => a + b, 0)).toBeGreaterThanOrEqual(s.total[r]);
      }
    }
    expect(sumOf(rangeSets(TODAY, 1, log, counter, TODAY).total)).toBeGreaterThan(300);
  });
});

describe('Die Wochen ergeben zusammen den Zeitraum', () => {
  const { EXERCISES, randomWorkout, played } = workoutMaker(324);
  const log = Array.from({ length: 200 }, (_, i) => ({ ...played(randomWorkout()), date: addDays(TODAY, 4 - ((i * 5) % 90)) }));
  const counter = setCounter(EXERCISES);
  it.each([1, 4, 12])('%i Wochen, alle Muster und jedes für sich', (n) => {
    const [all, weeks] = [rangeSets(TODAY, n, log, counter, TODAY), weeklySets(TODAY, n, log, counter)];
    const added = (of: (w: (typeof weeks)[number]) => Record<(typeof RANGES)[number], number>) =>
      RANGES.map((r) => weeks.reduce((sum, w) => sum + of(w)[r], 0));
    expect(weeks).toHaveLength(n);
    expect(added((w) => w.total)).toEqual(list(all.total));
    for (const f of PATTERN_FAMILIES) expect(added((w) => w.families[f])).toEqual(list(all.families[f]));
    expect(weeks.reduce((sum, w) => sum + w.missing, 0)).toBe(all.missing);
  });
});

describe('Bilanz im Editor zählt genauso (E-322)', () => {
  const plan = (...modules: Module[]): Workout => ({ ...newWorkout('w', 'x', 0), modules });
  const sets = (family: PatternFamily, ...modules: Module[]) => plannedSets(plan(...modules), lib).get(family);
  const reps = (family: PatternFamily, ...modules: Module[]) =>
    balance(plan(...modules), lib).find((t) => t.family === family)?.amount.reps;

  it('Sätze je Bereich neben den Wdh; Körpergewicht hat keine', () => {
    const squat = moduleOf('5 Runden For Time', '- 5x Front Squat w/ 40kg', '- 12x Toes-to-Bar');
    expect([reps('squat', squat), sets('squat', squat)]).toEqual([25, { heavy: 5 }]);
    expect([reps('core', squat), sets('core', squat)]).toEqual([60, undefined]);
  });
  it('steigt das Gewicht und ändern sich die Wdh, zählen die Wdh jeder Runde', () => {
    const m = withLoad(moduleOf('For Time 10-8-6-4-2', '- Deadlift w/ 60kg +10kg je Runde'), { range: 'Heavy' });
    expect([reps('hinge', m), sets('hinge', m)]).toEqual([30, { heavy: 3, moderate: 2 }]);
  });
  it('jedes Muster zählt die Übung voll, Warm-up und Cool-down nicht, mehrere Module zusammen', () => {
    const thruster = moduleOf('3 Runden For Time', '- 10x Thruster w/ 30kg');
    const push = moduleOf('2 Runden For Time', '- 5x Push Press w/ 40kg');
    const all = [thruster, push, { ...thruster, role: 'Warm-up' }];
    expect([sets('squat', ...all), sets('push', ...all)]).toEqual([{ moderate: 3 }, { heavy: 2, moderate: 3 }]);
  });
  it.each([
    ['6 Runden', 300, 6],
    ['4,8 Runden sind 5', 240, 5],
    ['weniger als eine ist eine', 20, 1],
  ])('AMRAP: die geschätzten Runden, auf ganze gerundet: %s', (_, durationSec, rounds) => {
    const swings = moduleOf('AMRAP 5', '- 15x KB Swing w/ 16kg');
    const fast = new Map([...lib].map(([id, e]) => [id, { ...e, tempo: { reps: 5 }, tempoByRange: {} }]));
    const m: Module = { ...swings, format: { kind: 'amrap', durationSec } };
    expect(plannedSets(plan(m), fast).get('hinge')).toEqual({ light: rounds });
  });
  it('Max im Intervall, beide Seiten im Wechsel: Der Bereich folgt den Wdh einer Seite (B-322)', () => {
    const m = free(moduleOf('Tabata', '- max KB Snatch w/ 16kg alternating'));
    const fast = new Map([...lib].map(([id, e]) => [id, { ...e, tempo: { reps: 10 }, tempoByRange: {} }]));
    // 20 s × 10 Wdh je 10 s sind 20 in der Zeit, also 10 je Seite.
    const [family] = [...plannedSets(plan(m), fast).keys()];
    expect(plannedSets(plan(m), fast).get(family as PatternFamily)).toEqual({ moderate: 8 });
  });
  it('ohne Übung oder Zeit nichts', () => {
    expect(plannedSets(plan({ ...moduleOf('AMRAP 5', '- 15x KB Swing w/ 16kg'), entries: [] }), lib).size).toBe(0);
  });
});
