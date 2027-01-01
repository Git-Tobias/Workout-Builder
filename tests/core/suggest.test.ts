// „Was passt heute?“ und Vorschläge in Planen (E-063, E-217, E-218), Sätze aus docs/spezifikation/heute.md und kalender.md.
import { describe, expect, it } from 'vitest';
import { addDays, weekStart } from '../../src/core/calendar/dates';
import { candidate, chooser, lastTimes, weekOf } from '../../src/core/calendar/fit';
import type { WeekGoals } from '../../src/core/calendar/goals';
import { doable, type SuggestSources, spread, suggestDay, suggestWeek, wishFor } from '../../src/core/calendar/suggest';
import type { CountedPatterns } from '../../src/core/calendar/week';
import type { Gear, Location } from '../../src/core/equipment/location';
import { PATTERN_FAMILIES, PATTERNS, type Pattern, type PatternFamily } from '../../src/core/library/exercise';
import { WEEKDAYS } from '../../src/core/settings';
import type { LibraryWorkout, WorkoutSource } from '../../src/core/workout/find';
import type { HistoryEntry } from '../../src/core/workout/history';
import { random } from './random';

const patternOf = (f: string): Pattern => (f === 'push' ? 'pushH' : f === 'pull' ? 'pullH' : (f as Pattern));
const item = (
  id: string,
  families: PatternFamily[] = [],
  source: WorkoutSource = 'own',
  extra: Partial<LibraryWorkout> = {},
): LibraryWorkout => ({
  workout: { id, name: id, modules: [] },
  source,
  sec: 900,
  families,
  patterns: families.map(patternOf),
  focus: [],
  equip: [],
  categories: [],
  timers: [],
  words: [],
  exercises: [],
  needs: [],
  ...extra,
});

/** Eine kleine Bibliothek: je Workout Arbeitszeit je Muster in s, dazu 1 Wdh je 3 s; Push und Pull waagerecht. */
type Lib = Record<string, { work: Partial<Record<PatternFamily, number>>; minutes?: number; exercises?: readonly string[] }>;
const itemsOf = (lib: Lib) =>
  Object.entries(lib).map(([id, x]) => item(id, Object.keys(x.work) as PatternFamily[], 'own', { sec: (x.minutes ?? 15) * 60 }));

// Woche 52: Mo 21. bis So 27. Dezember 2026.
const DAYS = ['21', '22', '23', '24', '25', '26', '27'].map((d) => `2026-12-${d}`);
const [MO = '', DI = '', MI = '', DO = '', FR = '', SA = '', SO = ''] = DAYS;

function sources(lib: Lib, x: Partial<SuggestSources> = {}, goals?: Partial<WeekGoals>): SuggestSources {
  const counted = (id: string): CountedPatterns => {
    const work = Object.entries(lib[id]?.work ?? {}).map(([f, sec]) => [patternOf(f), sec] as const);
    return {
      families: Object.keys(lib[id]?.work ?? {}) as PatternFamily[],
      patterns: work.map(([p]) => p),
      amounts: new Map(work.map(([p, sec]) => [p, { reps: sec / 3, meters: 0, seconds: 0 }])),
      work: new Map(work),
      exercises: new Set(lib[id]?.exercises ?? [`Übung ${id}`]),
    };
  };
  return {
    plans: [],
    history: [],
    today: MO,
    seconds: (w) => (lib[w.id]?.minutes ?? 15) * 60,
    rpe: () => 8,
    easy: () => [],
    goals: (week) => (goals ? { week, patterns: {}, v: 1, ...goals } : undefined),
    count: { planned: (w) => counted(w.id), done: (e) => counted(e.workoutId) },
    pool: itemsOf(lib),
    ...x,
  };
}
const done = (id: string, date: string, review: Partial<NonNullable<HistoryEntry['review']>> = {}): HistoryEntry => ({
  id: `${id}-${date}`,
  workoutId: id,
  date,
  endedAt: Date.parse(date),
  grossMs: 900_000,
  results: [],
  workout: { id, name: id, modules: [] },
  review: { stars: 3, rpe: {}, extraReps: {}, sessionRpe: 8, ...review },
  v: 1,
});
const planned = (id: string, date: string) =>
  ({ id: `p-${id}`, date, workout: { id, name: id, modules: [] }, createdAt: 1, v: 1 }) as const;
const shown = (s: ReturnType<typeof suggestWeek>) => [...s].map(([d, x]) => [d.slice(-2), x.item.workout.id]);
const ids = (xs: readonly { item: LibraryWorkout }[]) => xs.map((x) => x.item.workout.id);

describe('Zur Wahl', () => {
  const lib: Lib = {
    schon: { work: { push: 180 } },
    nein: { work: { push: 180 } },
    geplant: { work: { push: 180 } },
    verpasst: { work: { push: 180 } },
    ja: { work: { push: 180 } },
    timer: { work: {}, exercises: [] },
  };
  const history = [done('schon', MO), done('nein', '2026-12-01', { again: false })];
  const src = sources(lib, { today: MI, history, plans: [planned('geplant', SA), planned('verpasst', DI)] });
  it('nicht dabei: diese Woche gemacht oder geplant, „Wieder machen?“ Nein, ohne Übungen; ein verpasster Plan schon', () => {
    expect(ids(suggestDay(MI, src.pool, { free: [], count: 1 }, src)).sort()).toEqual(['ja', 'verpasst']);
  });
  it('für den Tag zählt, was dort zur Wahl steht, für die anderen Tage die ganze Auswahl', () => {
    const only = src.pool.filter((x) => x.workout.id === 'ja');
    expect(ids(suggestDay(MI, only, { free: [DO, FR], count: 3 }, src))).toEqual(['ja']);
  });
  it('vom letzten Mal zählen Datum und die letzte Bewertung, egal wie der Verlauf sortiert ist', () => {
    const e = (date: string, review?: HistoryEntry['review']) =>
      ({ workoutId: 'w', date, endedAt: Date.parse(date), ...(review ? { review } : {}) }) as HistoryEntry;
    const review = (stars: number, again?: boolean) => ({ stars, rpe: {}, extraReps: {}, ...(again === undefined ? {} : { again }) });
    const h = [e('2026-12-10'), e('2026-12-05', review(5, true)), e('2026-12-01', review(1, false))];
    expect(lastTimes(h).get('w')).toEqual({ date: '2026-12-10', stars: 5, again: true });
  });
});

describe('Machbar', () => {
  const place = (id: string, types: Gear['type'][]): Location => ({
    id,
    name: id,
    sets: [],
    gear: types.map((type) => ({ id: type, type, icon: 'barbell', count: 1, load: { kind: 'none' }, rounding: 'down' })),
    rules: [],
    v: 3,
  });
  const bar = item('bar', ['hinge'], 'own', { needs: [{ equipment: 'barbell' }] });
  const [home, box, empty] = [place('home', []), place('box', ['barbell']), place('leer', [])];
  it('gewählter Ort zählt immer, auch ohne Equipment', () => {
    expect(doable(bar, [home, box], home)).toBe(false);
    expect(doable(bar, [home, box], box)).toBe(true);
  });
  it('ohne Wahl am Ort des Workouts, sonst irgendwo; ohne Orte mit Equipment ist alles machbar', () => {
    const hall = place('halle', ['kettlebell']);
    expect(doable(bar, [], undefined)).toBe(true);
    expect(doable(bar, [empty])).toBe(true);
    expect(doable(bar, [hall])).toBe(false);
    expect(doable(bar, [hall, box])).toBe(true);
    expect(doable({ ...bar, workout: { ...bar.workout, place: 'halle' } }, [hall, box])).toBe(false);
  });
});

describe('Welche Tage', () => {
  const days = (n: number, free = DAYS, taken: string[] = []) => spread(free, taken, n).map((d) => d.slice(-2));
  it('leere Woche: möglichst viel Pause, die Woche zählt als Kreis', () => {
    expect(days(0)).toEqual([]);
    expect(days(1)).toEqual(['21']);
    expect(days(2)).toEqual(['21', '24']);
    expect(days(3)).toEqual(['21', '23', '25']);
    expect(days(4)).toEqual(['21', '22', '24', '26']);
    // Drei Tage, Pause, zwei Tage, Pause: nie vier hintereinander.
    expect(days(5)).toEqual(['21', '22', '23', '25', '26']);
    expect(days(7)).toHaveLength(7);
  });
  it('Gemachtes, Geplantes und die Nachbarwochen zählen mit', () => {
    expect(days(1, DAYS, ['2026-12-20'])).toEqual(['23']);
    expect(days(1, [SA, SO], ['2026-12-28'])).toEqual(['26']);
    expect(days(1, [MI, DO, FR, SO], [DI, SA])).toEqual(['24']);
  });
  it('nimmt man einen Vorschlag an, bleiben die anderen Tage stehen', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const r = random(seed);
      const free = DAYS.filter(() => r() < 0.8);
      const taken = ['2026-12-19', '2026-12-20', '2026-12-28', ...DAYS.filter((d) => !free.includes(d))].filter(() => r() < 0.5);
      const all = spread(free, taken, Math.min(free.length, 1 + Math.floor(r() * 5)));
      for (const d of all)
        expect(
          spread(
            free.filter((x) => x !== d),
            [...taken, d],
            all.length - 1,
          ),
        ).toEqual(all.filter((x) => x !== d));
    }
  });
});

const must = <T>(x: T | undefined): T => {
  if (x === undefined) throw new Error('fehlt');
  return x;
};
const weekUnits = (items: readonly LibraryWorkout[], src: SuggestSources) =>
  new Map(items.map((x) => [x.workout.id, candidate(x.workout, true, src)]));

describe('Vorschläge der Woche', () => {
  const full = (...fs: PatternFamily[]) => ({ work: Object.fromEntries(fs.map((f) => [f, 180])) });
  const lib: Lib = { a: full('hinge', 'push'), b: full('pull'), c: full('squat', 'pull'), d: full('core') };
  const goal = (units: Partial<Record<PatternFamily, number>>): Partial<WeekGoals> => ({
    patterns: Object.fromEntries(Object.entries(units).map(([f, n]) => [f, { units: n }])),
  });

  it('sucht die beste Woche, nicht Tag für Tag das beste Workout', () => {
    // „viel“ deckt am ersten Tag am meisten ab, danach bliebe aber nur eines, das Squat und Push am Folgetag wiederholt.
    const greedy: Lib = {
      viel: full('squat', 'push', 'hinge'),
      links: full('squat', 'push', 'jump'),
      rechts: full('hinge', 'pull', 'core'),
    };
    const src = sources(greedy, {}, goal({ squat: 1, push: 1, hinge: 1, jump: 1, pull: 1, core: 1 }));
    expect(
      shown(suggestWeek(MO, { free: [MO, DI], count: 2 }, src))
        .map(([, id]) => id)
        .sort(),
    ).toEqual(['links', 'rechts']);
  });
  it('findet auch mit wenigen Zwischenständen fast immer die beste Kombination', () => {
    let exact = 0;
    for (let seed = 1; seed <= 25; seed++) {
      const r = random(seed);
      const some = Object.fromEntries(
        Array.from({ length: 12 }, (_, i) => {
          const work = Object.fromEntries(
            PATTERNS.filter(() => r() < 0.3).map((p) => [p.replace(/[HV]$/, ''), 40 + Math.floor(r() * 300)]),
          );
          return [`w${i}`, { work, minutes: 6 + Math.floor(r() * 25), exercises: [`x${Math.floor(r() * 5)}`, `y${i}`] }] as const;
        }),
      );
      const src = sources(
        some,
        { history: [done('w1', '2026-12-18'), done('w2', '2026-12-20')] },
        { minutes: 50, units: 3, ...goal({ squat: 2, push: 1, pull: 1, hinge: 1 }) },
      );
      const days = [MO, MI, FR];
      const found = suggestWeek(MO, { free: days, count: 3 }, src);
      const { empty, put } = chooser(days, weekOf(MO, src));
      const units = suggestDay(MO, src.pool, { free: [], count: 1 }, src).map(({ item }) => item);
      const candidates = weekUnits(units, src);
      const value = (picks: readonly string[]) => picks.reduce((c, id, i) => put(c, i, must(candidates.get(id))), empty).points;
      let best = Number.NEGATIVE_INFINITY;
      const all = [...candidates.keys()];
      for (const a of all)
        for (const b of all) for (const c of all) if (a !== b && b !== c && a !== c) best = Math.max(best, value([a, b, c]));
      const mine = value([...found.values()].map((s) => s.item.workout.id));
      expect(mine).toBeGreaterThan(best - 0.1);
      if (mine > best - 1e-9) exact++;
    }
    expect(exact).toBeGreaterThanOrEqual(23);
  });
  it('so viele wie gewünscht, keines zweimal, nur an freien Tagen', () => {
    const src = sources(lib, { today: MI, history: [done('d', DI)], plans: [planned('c', SA)] }, goal({ hinge: 1, push: 1, pull: 1 }));
    const wish = { free: [MI, DO, FR, SO] };
    expect(shown(suggestWeek(MI, { ...wish, count: 0 }, src))).toEqual([]);
    expect(shown(suggestWeek(MI, { ...wish, count: 1 }, src))).toEqual([['24', 'a']]);
    // „d“ und „c“ gibt es diese Woche schon: mehr als zwei Workouts bleiben nicht.
    expect(shown(suggestWeek(MI, { ...wish, count: 4 }, src))).toHaveLength(2);
  });
  it('gibt es weniger Workouts als gewünscht, verteilt sich der Rest über die ganze Woche (B-170)', () => {
    const two = sources({ a: full('push'), b: full('pull') });
    expect([...suggestWeek(MO, { free: DAYS, count: 7 }, two).keys()]).toEqual([MO, DO]);
  });
  it('ohne Zahl, bis jedes offene Muster dabei ist oder ein Tag mehr keines dazubringt', () => {
    const n = (units: Partial<Record<PatternFamily, number>>) => suggestWeek(MO, { free: DAYS }, sources(lib, {}, goal(units))).size;
    expect(n({ hinge: 1 })).toBe(1);
    expect(n({ hinge: 1, core: 1 })).toBe(2);
    expect(n({ hinge: 1, carry: 1 })).toBe(1);
    expect(n({ carry: 1 })).toBe(0);
    // Ohne Musterziele zählt jedes Muster einmal: a, c und d decken alles ab, was es gibt.
    expect(suggestWeek(MO, { free: DAYS }, sources(lib)).size).toBe(3);
  });
  it('ohne Zahl auch, bis Minuten und Wdh der Woche zu 90 % erreicht sind (B-172)', () => {
    const n = (goals: Partial<WeekGoals>) => suggestWeek(MO, { free: DAYS }, sources(lib, {}, goals)).size;
    expect(n({ ...goal({ hinge: 1 }), minutes: 60 })).toBe(4);
    expect(n({ ...goal({ hinge: 1 }), minutes: 50 })).toBe(3);
    expect(n({ ...goal({ hinge: 1 }), minutes: 15 })).toBe(1);
    // Je Workout 60 Wdh.
    const pull = (reps: number) =>
      suggestWeek(MO, { free: DAYS }, sources({ a: full('pull'), b: full('pull') }, {}, { patterns: { pull: { units: 1, reps } } })).size;
    expect(pull(60)).toBe(1);
    expect(pull(120)).toBe(2);
  });
  it('gleiche Muster liegen nicht an zwei Tagen hintereinander, wenn es anders geht', () => {
    const x: Lib = { squat1: full('squat'), squat2: full('squat'), push1: full('push') };
    const src = sources(x, { history: [done('squat1', '2026-12-20')] }, goal({ squat: 1, push: 1 }));
    expect(shown(suggestWeek(MO, { free: [MO, DI], count: 2 }, src))).toEqual([
      ['21', 'push1'],
      ['22', 'squat2'],
    ]);
  });
});

describe('Ein Tag', () => {
  const full = (...fs: PatternFamily[]) => ({ work: Object.fromEntries(fs.map((f) => [f, 180])) });
  const lib: Lib = { a: full('hinge', 'push'), b: full('pull'), c: full('squat', 'pull'), d: full('core') };
  it('zeigt jedes Workout, das passendste ist dasselbe wie in Planen', () => {
    const src = sources(lib);
    const wish = { free: DAYS, count: 3 };
    const today = suggestDay(MO, src.pool, wish, src);
    expect(ids(today).sort()).toEqual(['a', 'b', 'c', 'd']);
    expect(today[0]?.item.workout.id).toBe(suggestWeek(MO, wish, src).get(MO)?.item.workout.id);
  });
  it('auch eines, das an jedem späteren Tag besser passt (B-171)', () => {
    const ids = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
    const lib: Lib = Object.fromEntries(ids.map((id) => [id, { work: { squat: 300 } }]));
    const all = itemsOf(lib);
    const names = (items: LibraryWorkout[]) =>
      suggestDay(MO, items, { free: DAYS, count: 7 }, sources(lib))
        .map((s) => s.item.workout.id)
        .sort();
    expect(names(all)).toEqual(ids);
    // Nur eines ist heute machbar, gewählt wird es trotzdem.
    for (const one of all) expect(names([one])).toEqual([one.workout.id]);
  });
  it('auch wenn das Ziel erreicht oder kein anderer Tag frei ist', () => {
    const src = sources(lib);
    expect(suggestDay(MO, src.pool, { free: [], count: 0 }, src)).toHaveLength(4);
    expect(suggestDay(MO, src.pool, { free: [] }, src)).toHaveLength(4);
    expect(suggestDay(MO, [], { free: DAYS, count: 3 }, src)).toEqual([]);
  });
});

describe('Gründe', () => {
  const lib: Lib = {
    beides: { work: { push: 180, squat: 180 } },
    push: { work: { push: 180 } },
    wenig: { work: { squat: 60 } },
    viel: { work: { squat: 400 } },
    lang: { work: { core: 180 }, minutes: 40 },
  };
  const why = (id: string, x: Partial<SuggestSources>, goals?: Partial<WeekGoals>) => {
    const src = sources(lib, { today: MI, ...x }, goals);
    return suggestDay(MI, src.pool, { free: [], count: 1 }, src).find((s) => s.item.workout.id === id);
  };
  it('offene Muster; an späteren Tagen ohne das, was ein früherer Vorschlag schon abdeckt', () => {
    const goals = { patterns: { push: { units: 1 }, squat: { units: 1 } } };
    expect(why('beides', {}, goals)?.open).toEqual(['push', 'squat']);
    const src = sources({ beides: lib.beides ?? { work: {} }, push: { work: { push: 180 } } }, {}, goals);
    const week = [...suggestWeek(MO, { free: DAYS, count: 2 }, src).values()];
    expect(week.map((s) => [s.item.workout.id, s.open])).toEqual([
      ['beides', ['push', 'squat']],
      ['push', []],
    ]);
  });
  it('fehlende Wdh, wenn die Einheiten schon reichen', () => {
    const goals = { patterns: { push: { units: 1, reps: 130 } } };
    expect(why('push', {}, goals)).toMatchObject({ open: ['push'], reps: [] });
    expect(why('beides', { history: [done('push', MO)] }, goals)).toMatchObject({ open: [], reps: [{ family: 'push', missing: 70 }] });
  });
  it('dasselbe Muster gestern oder morgen, nur mit nennenswerter Arbeit in beiden', () => {
    const x = { history: [done('viel', DI)], plans: [planned('push', DO)] };
    expect(why('beides', x)?.near).toEqual([
      { side: 'before', family: 'squat' },
      { side: 'after', family: 'push' },
    ]);
    expect(why('beides', { history: [done('wenig', DI)] })?.near).toEqual([{ side: 'before', family: 'squat' }]);
    expect(why('wenig', { history: [done('wenig', DI)] })).toBeUndefined();
    expect(why('beides', { history: [done('viel', MO)] })?.near).toEqual([]);
    // Am selben Tag, wenn man noch eins machen möchte (E-339).
    expect(why('beides', { history: [done('viel', MI)], plans: [planned('push', DO)] })?.near).toEqual([
      { side: 'same', family: 'squat' },
      { side: 'after', family: 'push' },
    ]);
    // Vorschläge sind füreinander Nachbartage.
    const two = sources({ a: { work: { push: 180 } }, b: { work: { push: 180 } } });
    expect([...suggestWeek(MO, { free: [MO, DI], count: 2 }, two).values()].map((s) => s.near)).toEqual([
      [{ side: 'after', family: 'push' }],
      [{ side: 'before', family: 'push' }],
    ]);
  });
  it('ungewohnt viel oder lang ab dem 1,5-Fachen der letzten 30 Tage', () => {
    expect(why('viel', {})?.jump).toBe('squat');
    expect(why('lang', {})?.jump).toBe('minutes');
    expect(why('beides', {})?.jump).toBeUndefined();
    expect(why('viel', { history: [done('viel', '2026-12-10')] })?.jump).toBeUndefined();
  });
  it('wann zuletzt', () => {
    expect(why('push', { history: [done('push', '2026-12-10')] })?.last).toBe('2026-12-10');
    expect(why('push', {})).not.toHaveProperty('last');
  });
});

// Wird es schlechter als hier, ist eine Änderung an den Punkten schuld: erst verstehen, nicht die Grenze verschieben.
describe('Güte: ein halbes Jahr nach den Vorschlägen trainiert, ab und zu fällt eines aus (P-35)', () => {
  function halfYear(goals: Partial<WeekGoals>) {
    const r = random(1);
    const lib: Lib = Object.fromEntries(
      Array.from({ length: 40 }, (_, i) => {
        const families = PATTERN_FAMILIES.filter(() => r() < 0.33);
        const work = Object.fromEntries((families.length ? families : ['core']).map((f) => [f, 90 + Math.floor(r() * 210)]));
        return [`w${i}`, { work, minutes: 7 + Math.floor(r() * 20), exercises: [`x${Math.floor(r() * 12)}`, `y${i % 20}`] }];
      }),
    );
    const history: HistoryEntry[] = [];
    for (const today of Array.from({ length: 26 * 7 }, (_, i) => addDays(MO, i))) {
      const src = sources(lib, { today, history }, goals);
      const next = suggestWeek(today, wishFor(today, { suggestMode: 'goal', suggestDays: WEEKDAYS }, src), src).get(today);
      if (!next || r() < 0.03) continue;
      const { workout, sec } = { ...next.item };
      const review = { sessionRpe: 6 + Math.floor(r() * 4), stars: 2 + Math.floor(r() * 4) };
      history.push({ ...done(workout.id, today, review), grossMs: sec * 1000 });
    }
    // Die ersten vier Wochen fehlt noch der eigene Schnitt.
    const weeks = Array.from({ length: 22 }, (_, i) => history.filter((e) => weekStart(e.date) === addDays(MO, 7 * (i + 4))));
    const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);
    const families = (es: readonly HistoryEntry[]) => es.flatMap((e) => Object.keys(lib[e.workoutId]?.work ?? {}));
    const loads = weeks.map((w) => sum(w.map((e) => (e.grossMs / 60_000) * (e.review?.sessionRpe ?? 0))));
    const wanted = Object.entries(goals.patterns ?? {}).flatMap(([f, g]) =>
      weeks.map((w) => [families(w).filter((x) => x === f).length, g.units]),
    );
    return {
      patterns: sum(wanted.map(([n = 0, goal = 0]) => Math.min(n, goal))) / Math.max(1, sum(wanted.map(([, goal = 0]) => goal))),
      nextDay:
        sum(
          weeks.flat().map((e) => {
            const after = families(history.filter((x) => x.date === addDays(e.date, 1)));
            return families([e]).filter((f) => after.includes(f)).length;
          }),
        ) / weeks.length,
      minutesOff: sum(weeks.map((w) => Math.abs(sum(w.map((e) => e.grossMs / 60_000)) / (goals.minutes ?? 1) - 1))) / weeks.length,
      rise: Math.max(...loads.slice(4).map((x, i) => x / (sum(loads.slice(i, i + 4)) / 4))),
    };
  }
  const each = (units: Partial<Record<PatternFamily, number>>) =>
    Object.fromEntries(Object.entries(units).map(([f, n]) => [f, { units: n }]));
  const four = { squat: 2, hinge: 2, push: 2, pull: 2 };

  it.each<[string, Partial<WeekGoals>]>([
    ['3 Einheiten, 50 min', { units: 3, minutes: 50 }],
    ['4 Einheiten, Muster', { units: 4, patterns: each({ ...four, core: 1, gait: 1 }) }],
    ['5 Einheiten, 85 min, Muster', { units: 5, minutes: 85, patterns: each({ ...four, jump: 1 }) }],
    ['60 min, Muster', { minutes: 60, patterns: each({ squat: 1, hinge: 1, push: 2, pull: 2, carry: 1 }) }],
  ])('%s: Muster geschafft, kaum eines an zwei Tagen hintereinander, Minuten getroffen, keine Sprünge', (_, goals) => {
    const x = halfYear(goals);
    if (goals.patterns) expect(x.patterns).toBeGreaterThan(0.94);
    expect(x.nextDay).toBeLessThan(0.6);
    if (goals.minutes) expect(x.minutesOff).toBeLessThan(0.12);
    expect(x.rise).toBeLessThan(1.45);
  });
});
