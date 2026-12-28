// Eigene Datenprüfung (E-299): dieselben Schemas, einmal mit `core/schema`, einmal mit Zod gebaut, müssen bei guten und
// bei beschädigten Daten dasselbe liefern: angenommen oder nicht, dieselben Felder, dieselbe Reihenfolge.
import { describe, expect, it, vi } from 'vitest';
import { testData } from '../../src/app/test-data/build';
import { START_EXERCISES } from '../../src/core/library/start-exercises';
import * as z from '../../src/core/schema';
import { random } from '../core/random';

const load = async () => {
  vi.resetModules();
  const [exercise, pause, location, collection, history, saved, goals, review, workout, plan] = await Promise.all([
    import('../../src/core/library/exercise'),
    import('../../src/core/library/pause'),
    import('../../src/core/equipment/location'),
    import('../../src/core/workout/collection'),
    import('../../src/core/workout/history'),
    import('../../src/core/workout/saved-module'),
    import('../../src/core/calendar/goals'),
    import('../../src/core/workout/review'),
    import('../../src/core/workout/schema'),
    import('../../src/core/workout/plan'),
  ]);
  type Read = (x: unknown) => { success: true; data: unknown } | { success: false };
  const parsed =
    (parse: (x: unknown) => { ok: true; value: unknown } | { ok: false }): Read =>
    (x) => {
      const r = parse(x);
      return r.ok ? { success: true, data: r.value } : { success: false };
    };
  const checked =
    (s: { safeParse: Read }): Read =>
    (x) => {
      const r = s.safeParse(x);
      return r.success ? { success: true, data: r.data } : { success: false };
    };
  return {
    exercises: parsed(exercise.parseExercise),
    pauses: (x) => ({ success: true, data: pause.parsePauses([x]) }),
    locations: checked(location.LocationSchema),
    bodyweights: checked(location.BodyweightSchema),
    collections: parsed(collection.parseCollection),
    history: parsed(history.parseHistoryEntry),
    modules: parsed(saved.parseSavedModule),
    goals: parsed(goals.parseWeekGoals),
    reviews: checked(review.ReviewInputSchema),
    workouts: parsed(workout.parseStoredWorkout),
    plans: parsed(plan.parsePlannedWorkout),
  } satisfies Record<string, Read>;
};

const ours = await load();
vi.doMock('../../src/core/schema', () => import('zod/mini'));
const zods = await load();
vi.doUnmock('../../src/core/schema');

const data = testData({ today: '2026-12-25', exercises: START_EXERCISES, bodyweight: undefined, holdPrepSec: 3 });
const review = data.history.flatMap((h) => h.review ?? []);
const rows: Record<keyof typeof ours, readonly unknown[]> = {
  ...data,
  exercises: [
    ...data.exercises,
    ...START_EXERCISES,
    {
      ...START_EXERCISES[0],
      equipment: 'own:Sled',
      ownWeights: true,
      focus: ['full'],
      cue: 'Kurz',
      description: 'Ein Satz.',
      standard: 'Unten: tief\nOben: gestreckt',
      video: { id: 'aB3_-xYz901', start: 12 },
      tempoByRange: { reps: { heavy: 3 } },
      mine: true,
      pastMaxReps: [{ reps: 12, date: '2026-01-01' }],
    },
  ],
  pauses: [
    { kind: 'pattern', id: 'squat', from: '2026-12-01', until: '2026-12-08' },
    { kind: 'exercise', id: 'kb-swing', from: '2026-12-01', settled: true },
  ],
  reviews: review.map((r) => ({
    review: {
      ...r,
      easyRpe: { 0: 3 },
      rounds: { 1: 4 },
      times: { 2: 60_000 },
      adjust: { 'a|0': -6 },
      loads: { 'a|0': { kind: 'added', kg: 5 } },
      guesses: { 'a|1': 12.5 },
    },
    offers: { a: true },
    hints: { b: false },
  })),
};

type Node = Record<string, unknown>;
const isNode = (x: unknown): x is Node => typeof x === 'object' && x !== null;
/** Jedes Objekt und jede Liste darin, auch ganz außen. */
const nodes = (x: unknown): Node[] => (isNode(x) ? [x, ...Object.values(x).flatMap(nodes)] : []);

const JUNK: readonly unknown[] = [
  undefined,
  null,
  '',
  ' ',
  '1',
  'x'.repeat(65),
  'x'.repeat(1001),
  '2026-13-45',
  0,
  -1,
  1,
  2.5,
  7,
  501,
  1e9,
  2 ** 53,
  Number.NaN,
  Number.POSITIVE_INFINITY,
  true,
  false,
  [],
  {},
  [1, 1],
];

describe('Datenprüfung wie mit Zod', () => {
  it.each(Object.keys(ours) as (keyof typeof ours)[])('%s', (kind) => {
    const samples = rows[kind];
    expect(samples.length).toBeGreaterThan(0);
    const same = (x: unknown) => {
      const [a, b] = [ours[kind](x), zods[kind](x)];
      expect(a, JSON.stringify(x)).toStrictEqual(b);
      if (a.success) expect(JSON.stringify(a)).toBe(JSON.stringify(b));
      return a.success;
    };
    for (const x of samples) expect(same(x)).toBe(true);
    for (const x of JUNK) same(x);

    const rnd = random(299);
    const pick = <T>(list: readonly T[]): T => list[Math.floor(rnd() * list.length)] as T;
    const keys = [...new Set(samples.slice(0, 40).flatMap((x) => nodes(x).flatMap((n) => (Array.isArray(n) ? [] : Object.keys(n)))))];
    for (let i = 0; i < 1500; i++) {
      const x = structuredClone(pick(samples));
      const all = nodes(x);
      const node = pick(all);
      const way = rnd();
      const key = pick(Object.keys(node)) ?? pick(keys);
      if (way < 0.2) delete node[key];
      else if (way < 0.6) node[key] = pick(JUNK);
      else if (way < 0.8) node[Array.isArray(node) ? node.length : pick(keys)] = pick(JUNK);
      else node[key] = structuredClone(pick(Object.values(pick(all))));
      same(x);
    }
  });

  it('sagt, wo es nicht passt', () => {
    const s = z.object({ days: z.array(z.object({ kg: z.number().check(z.gt(0)) })) });
    expect(s.safeParse({ days: [{ kg: 5 }, { kg: 0 }] })).toEqual({ success: false, error: 'days.1.kg: erwartet mehr als 0' });
    expect(s.safeParse(null)).toEqual({ success: false, error: 'Ganzes: erwartet Objekt' });
  });

  it('ein Schlüssel „__proto__“ tauscht die Herkunft nicht aus', () => {
    const r = z.partialRecord(z.string(), z.object({ kg: z.number() })).safeParse(JSON.parse('{"__proto__":{"kg":5},"a":{"kg":1}}'));
    expect(r).toStrictEqual({ success: true, data: { a: { kg: 1 } } });
  });
});
