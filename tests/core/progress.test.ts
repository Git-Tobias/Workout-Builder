import { describe, expect, it } from 'vitest';
import { addDays } from '../../src/core/calendar/dates';
import { aimsOf, emptyGoals, type WeekGoals } from '../../src/core/calendar/goals';
import { chartUnits, inUnit, lastDay, missing, patternProgress, reached, relevant, weeklyPattern } from '../../src/core/calendar/progress';
import { patternCounter } from '../../src/core/calendar/week';
import type { Exercise, Pattern } from '../../src/core/library/exercise';
import type { Pause } from '../../src/core/library/pause';
import type { Measure, Workout } from '../../src/core/timer/model';
import type { HistoryEntry } from '../../src/core/workout/history';
import { planWorkout } from '../../src/core/workout/plan';

// Fortschritt je Bewegungsmuster (E-203), Sätze aus docs/spezifikation/kalender.md „Fortschritt“.
const exercise = (id: string, pattern: Pattern): Exercise =>
  ({ id, name: id, patterns: [pattern], tempi: ['reps'], tempo: {} }) as unknown as Exercise;
const count = patternCounter([
  exercise('swing', 'hinge'),
  exercise('row', 'pullH'),
  exercise('pullup', 'pullV'),
  exercise('run', 'gait'),
  exercise('plank', 'core'),
]);
type Item = readonly [id: string, value: number, measure?: Measure];
const workout = (...items: Item[]): Workout => ({
  id: items.map(([id]) => id).join('-'),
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
});
const done = (date: string, ...items: Item[]): HistoryEntry => ({
  id: `h-${date}`,
  workoutId: 'w',
  date,
  endedAt: 1,
  grossMs: 1,
  results: [{ moduleIndex: 0, startMs: 0, endMs: 1, splitsMs: [1], rounds: 0, capped: false, skipped: false }],
  workout: workout(...items),
  v: 1,
});
const goal = (week: string, patterns: WeekGoals['patterns']): WeekGoals => ({ ...emptyGoals(week), patterns });

/** Heute ist Mi 23. Dezember 2026 (Woche 52). */
const TODAY = '2026-12-23';
function run(
  weeks: number,
  history: HistoryEntry[],
  more: { plans?: [string, Workout][]; goals?: WeekGoals[]; date?: string; pauses?: Pause[] } = {},
) {
  const rows = patternProgress(more.date ?? TODAY, weeks, {
    history,
    plans: (more.plans ?? []).map(([date, w], i) => planWorkout(w, date, `p${i}`, i)),
    count,
    goals: (week) =>
      aimsOf(
        week,
        more.goals?.find((g) => g.week === week),
        more.pauses ?? [],
      ),
    today: TODAY,
  });
  return (f: string) => {
    const r = rows.find((x) => x.family === f);
    if (!r) throw new Error(f);
    return r;
  };
}

describe('Zeitraum und Einheiten', () => {
  const history = [
    done('2026-11-29', ['swing', 9]),
    done('2026-11-30', ['swing', 10], ['swing', 5]),
    done('2026-12-21', ['swing', 20]),
    done('2026-12-27', ['swing', 1]),
  ];
  it('endet mit der Woche des Tages, je Workout eine Einheit, Mengen zusammen', () => {
    expect(run(1, history)('hinge')).toMatchObject({ done: 2, amount: { reps: 21 } });
    expect(run(4, history)('hinge')).toMatchObject({ done: 3, amount: { reps: 36 } });
    expect(run(12, history)('hinge')).toMatchObject({ done: 4, amount: { reps: 45 } });
    expect(run(1, history, { date: '2026-12-14' })('hinge')).toMatchObject({ done: 0 });
    expect(run(4, history)('squat')).toEqual({
      family: 'squat',
      done: 0,
      planned: 0,
      amount: { reps: 0, meters: 0, seconds: 0 },
      parts: [],
      items: [],
    });
  });
  it('letzter Tag eines Musters im ganzen Verlauf, egal in welcher Reihenfolge; ohne Training keiner', () => {
    for (const list of [history, history.toReversed()]) {
      expect(lastDay('hinge', list, count)).toBe('2026-12-27');
      expect(lastDay('squat', list, count)).toBeUndefined();
    }
    expect(lastDay('hinge', [done('2026-12-27', ['row', 5]), ...history.slice(0, 2)], count)).toBe('2026-11-30');
  });
  it('Push und Pull nach Richtung; ein Workout mit beiden ist eine Einheit Pull, aber je Richtung eine', () => {
    const pull = run(1, [done('2026-12-21', ['row', 12], ['pullup', 5]), done('2026-12-22', ['pullup', 10])])('pull');
    expect(pull).toMatchObject({ done: 2, amount: { reps: 27 } });
    expect(pull.parts).toMatchObject([
      { pattern: 'pullH', done: 1, amount: { reps: 12 } },
      { pattern: 'pullV', done: 2, amount: { reps: 15 } },
    ]);
  });
  it('Workouts neueste zuerst, je mit der Menge dieses Musters', () => {
    const { items } = run(4, history, { plans: [['2026-12-24', workout(['swing', 50], ['row', 3])]] })('hinge');
    expect(items.map((x) => [x.item.kind, x.amount.reps])).toEqual([
      ['done', 1],
      ['planned', 0],
      ['done', 20],
      ['done', 15],
    ]);
  });
});

describe('Geplant und Ziele', () => {
  it('ein verpasster Plan zählt nicht mehr als geplant, einer von heute schon', () => {
    const plans: [string, Workout][] = [
      ['2026-12-22', workout(['swing', 5])],
      [TODAY, workout(['swing', 5])],
      ['2026-12-26', workout(['pullup', 5])],
    ];
    const at = run(1, [], { plans, goals: [goal('2026-12-21', { hinge: { units: 3 }, pull: { units: 1 } })] });
    expect(at('hinge')).toMatchObject({ done: 0, planned: 1 });
    expect(missing(at('hinge'))).toBe(2);
    expect(missing(at('pull'))).toBe(0);
    expect(reached(at('pull'))).toBe(false);
    expect(at('pull').parts.map((p) => p.planned)).toEqual([0, 1]);
  });
  it('Ziel ist die Summe der Wochen, nur wenn jede Woche Ziele hat; Wdh nur, wenn jede Woche ein Wdh-Ziel hat', () => {
    const weeks = [0, 7, 14, 21].map((n) => addDays('2026-11-30', n));
    const goals = weeks.map((w, i) => goal(w, { hinge: { units: 2, reps: 100 }, ...(i ? { core: { units: 1, reps: 50 } } : {}) }));
    expect(run(4, [], { goals })('hinge').goal).toEqual({ units: 8, reps: 400 });
    expect(run(4, [], { goals })('core').goal).toEqual({ units: 3 });
    expect(run(4, [], { goals })('jump').goal).toBeUndefined();
    expect(run(4, [], { goals: goals.slice(1) })('hinge').goal).toBeUndefined();
    // Eine Woche nur mit ATP-Name hat keine Ziele.
    expect(run(4, [], { goals: [emptyGoals('2026-11-30'), ...goals.slice(1)] })('hinge').goal).toBeUndefined();
  });
  it('erreicht heißt Einheiten und Wdh-Ziel', () => {
    const goals = [goal('2026-12-21', { hinge: { units: 1, reps: 30 }, pull: { units: 0, reps: 10 } })];
    expect(reached(run(1, [done('2026-12-21', ['swing', 20])], { goals })('hinge'))).toBe(false);
    expect(reached(run(1, [done('2026-12-21', ['swing', 30])], { goals })('hinge'))).toBe(true);
    expect(reached(run(1, [done('2026-12-21', ['row', 10])], { goals })('pull'))).toBe(true);
    expect(reached(run(1, [])('hinge'))).toBe(false);
  });
  it('ein Ziel nur mit Wdh zählt als eine Einheit, wie in der Woche (B-331)', () => {
    const at = run(1, [], { goals: [goal('2026-12-21', { pull: { units: 0, reps: 10 } })] })('pull');
    expect(at.goal).toEqual({ units: 1, reps: 10 });
    expect(missing(at)).toBe(1);
  });
});

describe('Pausiert (E-286)', () => {
  const pauses: Pause[] = [{ kind: 'pattern', id: 'hinge', from: '2026-12-14' }];
  const goals = [0, 7, 14, 21].map((n) => goal(addDays('2026-11-30', n), { hinge: { units: 2, reps: 100 }, core: { units: 1 } }));
  it('im ganzen Zeitraum pausiert: kein Ziel, in der Übersicht steht es trotzdem', () => {
    const at = run(1, [], { goals, pauses });
    expect(at('hinge')).toMatchObject({ paused: true, done: 0 });
    expect(at('hinge').goal).toBeUndefined();
    expect(at('core')).not.toHaveProperty('paused');
    expect(relevant([at('hinge'), at('jump'), at('core')]).map((r) => r.family)).toEqual(['hinge', 'core']);
  });
  it('über mehrere Wochen zählen nur die pausierten 0, auch beim Wdh-Ziel', () => {
    const at = run(4, [], { goals, pauses });
    expect(at('hinge').goal).toEqual({ units: 4, reps: 200 });
    expect(at('hinge')).not.toHaveProperty('paused');
  });
  it('Wochen ohne Ziele bekommen durch eine Pause keine', () => {
    expect(run(1, [], { pauses })('core').goal).toBeUndefined();
  });
});

describe('Balken je Woche', () => {
  const weeks = (family: 'pull' | 'gait' | 'core' | 'squat', ...history: HistoryEntry[]) => weeklyPattern(family, TODAY, 8, history, count);
  it('acht Wochen bis zur gewählten, beide Richtungen zusammen; ein Workout ist eine Einheit', () => {
    const w = weeks(
      'pull',
      done('2026-11-02', ['row', 7]),
      done('2026-12-21', ['row', 12], ['pullup', 5]),
      done('2026-12-27', ['pullup', 1]),
      done('2026-12-28', ['row', 99]),
      done('2026-11-01', ['row', 99]),
    );
    expect(w).toHaveLength(8);
    expect(w[0]).toMatchObject({ start: '2026-11-02', units: 1, amount: { reps: 7 } });
    expect(w[1]).toMatchObject({ start: '2026-11-09', units: 0, amount: { reps: 0 } });
    expect(w[7]).toMatchObject({ start: '2026-12-21', units: 2, amount: { reps: 18 } });
  });
  it('jede Einheit, die es gibt, lässt sich zeigen; ab 1000 m in einer Woche Kilometer (B-325)', () => {
    expect(chartUnits(weeks('pull', done(TODAY, ['row', 5])))).toEqual(['reps']);
    expect(chartUnits(weeks('gait', done(TODAY, ['run', 800, 'meters'])))).toEqual(['meters']);
    const km = weeks('gait', done(TODAY, ['run', 1600, 'meters']));
    expect(chartUnits(km)).toEqual(['km']);
    expect(inUnit(km[7]?.amount ?? { reps: 0, meters: 0, seconds: 0 }, 'km')).toBe(1.6);
    // Situps in einer Woche, Stillhalten in der anderen: Beides war Training.
    expect(chartUnits(weeks('core', done('2026-12-15', ['plank', 30]), done(TODAY, ['plank', 90, 'seconds'])))).toEqual([
      'reps',
      'minutes',
    ]);
    expect(chartUnits(weeks('squat', done(TODAY, ['row', 5])))).toEqual([]);
  });
  it('eine Woche ohne bekannte Menge zählt trotzdem als trainiert (B-325)', () => {
    const free: HistoryEntry = { ...done(TODAY), patterns: ['gait'] };
    expect(weeks('gait', free)[7]).toMatchObject({ units: 1, amount: { reps: 0, meters: 0, seconds: 0 } });
    expect(chartUnits(weeks('gait', free))).toEqual([]);
  });
});
