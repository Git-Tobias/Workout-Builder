import { describe, expect, it } from 'vitest';
import { neighbours } from '../../src/core/calendar/neighbours';
import { weeklyPattern } from '../../src/core/calendar/progress';
import { dayLoad, type LoadSources, rpeGuess, volume, weekAverage, weeklyVolume } from '../../src/core/calendar/volume';
import { patternCounter } from '../../src/core/calendar/week';
import type { Exercise, Pattern } from '../../src/core/library/exercise';
import type { Measure, Workout } from '../../src/core/timer/model';
import type { HistoryEntry } from '../../src/core/workout/history';
import { planWorkout } from '../../src/core/workout/plan';

// Belastung steuern (E-214), Sätze aus docs/spezifikation/kalender.md „Umfang und Belastung“ und „Planen“.
const exercise = (id: string, ...patterns: Pattern[]): Exercise =>
  ({
    id,
    name: id,
    patterns,
    tempi: ['reps'],
    equipmentCount: 1,
    unilateral: false,
    tempo: { reps: 5 },
    source: 'own',
    v: 1,
  }) as unknown as Exercise;
const count = patternCounter([
  exercise('squat', 'squat'),
  exercise('thruster', 'squat', 'pushV'),
  exercise('pull', 'pullV'),
  exercise('run', 'gait'),
]);

type Item = readonly [id: string, value: number, measure?: Measure];
const workout = (id: string, ...items: Item[]): Workout => ({
  id,
  name: id,
  modules: [
    {
      id: 'm',
      role: 'Hauptteil',
      title: '',
      format: { kind: 'forTime', rounds: 1 },
      entries: items.map(([ex, value, measure = 'reps']) => ({
        id: ex,
        exerciseId: ex,
        name: ex,
        measure,
        dose: { mode: 'fixed', value },
      })),
      transition: { kind: 'direct' },
    },
  ],
});
let n = 0;
const done = (date: string, w: Workout, minutes: number, sessionRpe?: number): HistoryEntry => ({
  id: `h${++n}`,
  workoutId: w.id,
  date,
  endedAt: Date.parse(date),
  grossMs: minutes * 60_000,
  results: [{ moduleIndex: 0, startMs: 0, endMs: 1, splitsMs: [1], rounds: 1, capped: false, skipped: false }],
  workout: w,
  ...(sessionRpe === undefined ? {} : { review: { stars: 3, rpe: {}, extraReps: {}, sessionRpe } }),
  v: 1,
});

/** Heute ist Mi 23. Dezember 2026 (Woche 52); ein geplantes Workout dauert geschätzt 20 Minuten. */
const TODAY = '2026-12-23';
const A = workout('a', ['squat', 100]);
const B = workout('b', ['pull', 30]);
const sources = (history: HistoryEntry[], plans: [string, Workout][] = []): LoadSources => ({
  history,
  plans: plans.map(([date, w], i) => planWorkout(w, date, `p${i}`, i)),
  seconds: () => 1200,
  rpe: rpeGuess(history),
  easy: () => [],
  today: TODAY,
});

describe('Erwartete Gesamt-RPE', () => {
  it('wie beim letzten Mal dieses Workouts, sonst der Schnitt; ohne jede RPE unbekannt', () => {
    const guess = rpeGuess([
      done('2026-12-15', A, 20, 9),
      done('2026-12-08', A, 20, 6),
      done('2026-12-20', A, 20),
      done('2026-12-21', B, 20, 6),
    ]);
    expect(guess(A)).toBe(9);
    expect(guess(workout('neu'))).toBe(7);
    expect(rpeGuess([done('2026-12-20', A, 20)])(A)).toBeUndefined();
  });
  it('der Schnitt nimmt nur die letzten zehn Workouts', () => {
    const recent = Array.from({ length: 10 }, (_, i) => done(`2026-12-${10 + i}`, B, 20, 8));
    expect(rpeGuess([done('2026-11-01', A, 20, 5), ...recent])(workout('neu'))).toBe(8);
  });
});

describe('Geplante Belastung', () => {
  const src = sources(
    [done('2026-12-21', A, 30, 8)],
    [
      ['2026-12-22', A],
      [TODAY, A],
      ['2026-12-26', B],
    ],
  );
  it('steht getrennt vom Gemachten, Verpasstes zählt nicht', () => {
    expect(volume(TODAY, 1, { ...src, goals: () => undefined })).toMatchObject({
      load: 240,
      planned: { units: 2, minutes: 40, load: 320 },
    });
    expect(weeklyVolume(TODAY, 1, src)).toEqual([
      { start: '2026-12-21', units: 1, minutes: 30, load: 240, unrated: 0, planned: { units: 2, minutes: 40, load: 320 } },
    ]);
  });
  it('je Tag', () => {
    expect(['2026-12-21', '2026-12-22', TODAY].map((d) => dayLoad(d, src))).toEqual([
      { done: 240, planned: 0, unrated: 0 },
      { done: 0, planned: 0, unrated: 0 },
      { done: 0, planned: 160, unrated: 0 },
    ]);
  });
  it('je Tag sagt auch, was darin fehlt: Workouts ohne Gesamt-RPE (B-315)', () => {
    const history = [done('2026-12-21', A, 30, 8), done('2026-12-21', B, 20)];
    expect(dayLoad('2026-12-21', { ...src, history })).toEqual({ done: 240, planned: 0, unrated: 1 });
  });
  it('je Woche sagt auch, wie viele Workouts ohne Gesamt-RPE darin fehlen (B-327)', () => {
    const history = [done('2026-12-14', B, 20), done('2026-12-21', A, 30, 8), done('2026-12-21', B, 20)];
    expect(weeklyVolume(TODAY, 2, { ...src, history }).map((w) => [w.units, w.load, w.unrated])).toEqual([
      [1, 0, 1],
      [2, 240, 1],
    ]);
  });
  it('fehlt, solange kein Workout eine Gesamt-RPE hat', () => {
    expect(volume(TODAY, 1, { ...sources([], [[TODAY, A]]), goals: () => undefined }).planned.load).toBe(0);
  });
});

describe('Eigener Schnitt', () => {
  const load = (history: HistoryEntry[], date = TODAY) => weekAverage(date, 'load', history, TODAY)?.value;
  const four = [done('2026-11-23', A, 100, 10), done('2026-11-25', A, 10, 8), done('2026-12-01', A, 20, 8), done('2026-12-16', A, 20, 6)];

  it('Mittel der vier abgeschlossenen Wochen davor, eine leere zählt als 0, die laufende nie', () => {
    // Woche 48: 1080, 49: 160, 50: 0, 51: 120.
    expect(load([...four, done('2026-12-21', A, 90, 9)])).toBe(340);
    // Nächste Woche vergleicht mit denselben Wochen, sonst zöge die angefangene den Schnitt herunter.
    expect(load(four, '2026-12-30')).toBe(340);
    // Für Woche 51 zählen Woche 48 bis 50; davor gab es noch kein Workout.
    expect(load(four, '2026-12-16')).toBe(413);
  });
  it('Wochen mit unbekannter Belastung bleiben draußen, bei Minuten nicht', () => {
    const history = [...four, done('2026-12-02', A, 30)];
    expect(load(history)).toBe(400);
    expect(weekAverage(TODAY, 'minutes', history, TODAY)).toEqual({ value: 45, weeks: 4, from: '2026-11-23' });
    // Aus so vielen Wochen ist er wirklich, das steht daneben (B-313).
    expect(weekAverage(TODAY, 'load', history, TODAY)).toEqual({ value: 400, weeks: 3, from: '2026-11-23' });
  });
  it('nennt die erste seiner vier Wochen, auch für kommende und vergangene Wochen (B-326)', () => {
    const from = (date: string) => weekAverage(date, 'minutes', four, TODAY)?.from;
    expect([TODAY, '2026-12-30', '2026-12-16'].map(from)).toEqual(['2026-11-23', '2026-11-23', '2026-11-16']);
  });
  it('braucht zwei bekannte Wochen', () => {
    expect(load([done('2026-12-16', A, 20, 6)])).toBeUndefined();
    expect(load([done('2026-12-09', A, 20, 6)])).toBe(60);
    expect(load([])).toBeUndefined();
  });
});

it('Belastung je Muster: jedes Workout mit dem Muster zählt ganz, für jedes seiner Muster', () => {
  const both = workout('t', ['thruster', 10]);
  const history = [done('2026-12-14', A, 20, 8), done('2026-12-21', both, 10, 9), done('2026-12-22', B, 30, 7), done('2026-12-22', A, 30)];
  const loads = (family: 'squat' | 'push', weeks: number) =>
    weeklyPattern(family, TODAY, weeks, history, count).map((w) => [w.load, w.unrated, w.units]);
  expect(loads('squat', 3)).toEqual([
    [0, 0, 0],
    [160, 0, 1],
    [90, 1, 2],
  ]);
  expect(loads('push', 1)).toEqual([[90, 0, 1]]);
});

describe('Nachbartage', () => {
  const near = (date: string, history: HistoryEntry[], plans: [string, Workout][] = []) => neighbours(date, count, sources(history, plans));
  it('die zwei größten Muster des Tages davor, zusammengezählt, mit Belastung', () => {
    const hyrox = workout('h', ['squat', 100], ['pull', 40], ['run', 5000, 'meters']);
    const [day, ...rest] = near(TODAY, [done('2026-12-22', hyrox, 90, 8), done('2026-12-22', A, 10, 6)]);
    expect(rest).toEqual([]);
    expect(day).toMatchObject({ side: 'before', load: 780, estimated: false });
    expect(day?.patterns.map((p) => [p.family, p.amount.reps])).toEqual([
      ['squat', 200],
      ['pull', 40],
    ]);
  });
  it('Geplantes ist geschätzt, Verpasstes fehlt', () => {
    const plans: [string, Workout][] = [
      ['2026-12-22', A],
      ['2026-12-24', B],
    ];
    const got = near(TODAY, [done('2026-12-14', B, 20, 8)], plans);
    expect(got).toMatchObject([{ side: 'after', estimated: true, load: 160, patterns: [{ family: 'pull', amount: { reps: 30 } }] }]);
  });
  it('ohne Gesamt-RPE fehlt die Belastung, auch wenn ein anderes Workout des Tages eine hat', () => {
    const [day] = near(TODAY, [done('2026-12-22', A, 20, 8), done('2026-12-22', B, 20)]);
    expect(day).not.toHaveProperty('load');
    expect(day?.names).toEqual(['a', 'b']);
  });
});
