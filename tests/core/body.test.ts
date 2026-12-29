import { describe, expect, it } from 'vitest';
import { bodyLoad, regionCounter } from '../../src/core/calendar/body';
import { patternCounter } from '../../src/core/calendar/week';
import type { Exercise, Pattern } from '../../src/core/library/exercise';
import { REGION_FAMILIES, REGIONS, type Region, regionsOf } from '../../src/core/library/region';
import type { Measure } from '../../src/core/timer/model';
import type { HistoryEntry } from '../../src/core/workout/history';
import { BODY } from '../../src/i18n/de';

// Figur im Fortschritt (E-291), Sätze aus docs/spezifikation/kalender.md „Figur (E-291)“.
/** 10 Wdh oder Meter je 10 s: Die Menge ist zugleich die Arbeitszeit in s. */
const exercise = (id: string, ...patterns: Pattern[]): Exercise =>
  ({ id, name: id, patterns, tempi: ['reps', 'meters'], tempo: { reps: 10, meters: 10 } }) as unknown as Exercise;
const EXERCISES = [
  exercise('push', 'pushH'),
  exercise('row', 'pullH'),
  exercise('swing', 'hinge'),
  exercise('squatClean', 'squat', 'hinge'),
  exercise('run', 'gait'),
  exercise('jump', 'jump'),
  exercise('plank', 'core'),
];
const count = regionCounter(patternCounter(EXERCISES), EXERCISES);

type Item = readonly [id: string, value: number, measure?: Measure];
const done = (date: string, ...items: Item[]): HistoryEntry => ({
  id: `h-${date}`,
  workoutId: 'w',
  date,
  endedAt: 1,
  grossMs: 1,
  results: [{ moduleIndex: 0, startMs: 0, endMs: 1, splitsMs: [1], rounds: 0, capped: false, skipped: false }],
  workout: {
    id: 'w',
    name: 'W',
    modules: [
      {
        id: 'm',
        role: 'Hauptteil',
        title: '',
        format: { kind: 'forTime', rounds: 1 },
        entries: items.map(([id, value, measure = 'reps']) => ({ id, exerciseId: id, name: id, measure, dose: { mode: 'fixed', value } })),
        transition: { kind: 'direct' },
      },
    ],
  },
  v: 1,
});
const free = (date: string, minutes: number, ...patterns: Pattern[]): HistoryEntry =>
  ({ ...done(date), grossMs: minutes * 60_000, results: [], logged: true, patterns }) as unknown as HistoryEntry;

/** Heute ist So 27. Dezember 2026: Die Woche ist voll, eine Woche davor beginnt am 14. */
const TODAY = '2026-12-27';
const loads = (history: HistoryEntry[], weeks = 1, today = TODAY, date = today) =>
  Object.fromEntries(bodyLoad(date, weeks, history, count, today).map((l) => [l.region, l])) as Record<
    Region,
    ReturnType<typeof bodyLoad>[number]
  >;
const colored = (history: HistoryEntry[]) => REGIONS.filter((r) => loads(history)[r].level > 0);

describe('Regionen folgen nur aus den Mustern', () => {
  it('jedes Muster färbt seine Regionen', () => {
    expect(regionsOf(['pushH'])).toEqual(['press']);
    expect(regionsOf(['pullV'])).toEqual(['pull', 'grip']);
    expect(regionsOf(['lunge'])).toEqual(['quads', 'glutes']);
    expect(regionsOf(['hinge'])).toEqual(['glutes', 'hamstrings', 'grip']);
    expect(regionsOf(['gait'])).toEqual(regionsOf(['jump']));
    expect(regionsOf([])).toEqual([]);
  });

  it('kein Muster geht verloren', () => {
    expect(new Set(Object.values(REGION_FAMILIES).flat()).size).toBe(9);
  });

  it('Max auf 0 gestellt färbt nichts, auch bei einer Schätzung mit Komma (B-320)', () => {
    const e = done(TODAY, ['push', 1]);
    const [m] = e.workout.modules;
    const entries = m?.entries.map((x) => ({ ...x, dose: { mode: 'max' } })) ?? [];
    const zero = (each: number) =>
      ({
        ...e,
        workout: { ...e.workout, modules: [{ ...m, format: { kind: 'forTime', rounds: 3 }, entries }] },
        review: { rpe: {}, extraReps: {}, guesses: { '0|push': each }, adjust: { '0|push': -Math.round(3 * each) } },
      }) as HistoryEntry;
    for (const each of [0.3, 1.1, 7.7]) expect(colored([zero(each)])).toEqual([]);
  });

  it('eine Übung ohne Muster und eine unbekannte färben nichts', () => {
    expect(colored([done(TODAY, ['weg', 500])])).toEqual([]);
  });
});

describe('Farbe nach Arbeitszeit', () => {
  it('Wdh, Meter und Zeit zählen gleich', () => {
    const l = loads([done(TODAY, ['push', 200], ['run', 200, 'meters'], ['plank', 200, 'seconds'])]);
    expect([l.press.sec, l.calves.sec, l.core.sec]).toEqual([200, 200, 200]);
  });

  it.each([
    [1, 1],
    [149, 1],
    [180, 2],
    [329, 2],
    [360, 3],
  ])('%i s je Woche sind Stufe %i', (sec, level) => {
    expect(loads([done(TODAY, ['push', sec])]).press.level).toBe(level);
  });

  it('dieselbe gezeigte Zahl hat immer dieselbe Farbe (B-321)', () => {
    const seen = new Map<string, Set<number>>();
    for (let sec = 1; sec < 500; sec++) {
      const { press } = loads([done(TODAY, ['push', sec])]);
      const text = BODY.work(press, 1);
      seen.set(text, (seen.get(text) ?? new Set()).add(press.level));
    }
    expect([...seen].filter(([, levels]) => levels.size > 1).map(([text]) => text)).toEqual([]);
  });

  it('trifft eine Übung dieselbe Region über zwei Muster, zählt sie dort einmal', () => {
    const l = loads([done(TODAY, ['squatClean', 100])]);
    expect([l.quads.sec, l.glutes.sec, l.hamstrings.sec]).toEqual([100, 100, 100]);
  });

  it('verschiedene Übungen derselben Region zählen zusammen', () => {
    expect(loads([done(TODAY, ['run', 100, 'meters'], ['jump', 50])]).calves.sec).toBe(150);
  });

  it('gemacht, aber ohne bekannte Menge, ist wenig statt nichts', () => {
    const l = loads([done(TODAY, ['push', 0])]);
    expect(l.press).toMatchObject({ sec: 0, level: 1 });
    expect(l.core.level).toBe(0);
  });

  it('freies Training: seine Zeit ohne Pausenanteil, gleich auf die Muster verteilt', () => {
    const l = loads([free(TODAY, 60, 'gait', 'squat', 'lunge')]);
    // 60 min × 60 % ÷ 3 Muster = 12 min; Squat und Lunge treffen beide die Beine.
    expect(l.calves.sec).toBeCloseTo(720);
    expect(l.quads.sec).toBeCloseTo(1440);
    expect(l.press.level).toBe(0);
  });

  it('freies Training ohne Muster färbt nichts', () => {
    expect(colored([free(TODAY, 60)])).toEqual([]);
  });
});

describe('Schnitt je Woche', () => {
  const four = ['2026-12-04', '2026-12-08', '2026-12-15', '2026-12-22'].map((d) => done(d, ['push', 200]));

  it('über mehrere Wochen gilt der Schnitt, die Summe bleibt daneben', () => {
    expect(loads([...four, done('2026-11-01', ['push', 999])], 4).press).toEqual({ region: 'press', sec: 800, perWeek: 200, level: 2 });
  });

  it('Tage, die noch kommen, verdünnen nicht', () => {
    // Mi 23. Dezember: drei volle Wochen und drei Tage.
    const old = done('2026-11-01', ['push', 1]);
    expect(loads([...four, old], 4, '2026-12-23').press.perWeek).toBeCloseTo(800 / (24 / 7));
  });

  it('die Zeit vor dem ersten Training auch nicht, mindestens zählt eine Woche', () => {
    expect(loads([done('2026-12-26', ['push', 200])], 12).press.perWeek).toBe(200);
    expect(loads([done('2026-12-14', ['push', 200])], 12).press.perWeek).toBe(100);
  });

  it('am Montag ist die neue Woche leer, eine frühere bleibt ganz', () => {
    expect(loads(four, 1, '2026-12-28').press.level).toBe(0);
    expect(loads(four, 1, '2026-12-28', '2026-12-22').press.perWeek).toBe(200);
  });
});
