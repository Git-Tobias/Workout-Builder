import { describe, expect, it } from 'vitest';
import { addDays, isoWeek, weekDays, weekdayIndex, weekStart } from '../../src/core/calendar/dates';
import { copyGoals, emptyGoals, openCounts, parseWeekGoals } from '../../src/core/calendar/goals';
import { patternProgress } from '../../src/core/calendar/progress';
import { dayItems, monthOf, patternCounter } from '../../src/core/calendar/week';
import { BodyweightSchema } from '../../src/core/equipment/location';
import { START_EXERCISES } from '../../src/core/library/start-exercises';
import { parseWith } from '../../src/core/parse';
import type { Workout } from '../../src/core/timer/model';
import { type HistoryEntry, parseHistoryEntry } from '../../src/core/workout/history';
import { adaptPlan, parsePlannedWorkout, planWorkout, sameWorkout, takeOver } from '../../src/core/workout/plan';
import { startWorkouts } from '../../src/core/workout/start-workouts';

const stock = startWorkouts(START_EXERCISES, () => 'Gerät');
const count = patternCounter(START_EXERCISES);
/** Muster der Woche vom 14. Dezember, von ihrem Montag aus gesehen. */
const rowsOf = (plans: ReturnType<typeof planWorkout>[], history: HistoryEntry[]) =>
  patternProgress('2026-12-17', 1, { plans, history, count, goals: () => undefined, today: '2026-12-14' });
const get = (n: string): Workout => {
  const w = stock.find((s) => s.workout.name === n)?.workout;
  if (!w) throw new Error(n);
  return w;
};
const entry = (w: Workout, date: string, planId?: string): HistoryEntry => ({
  id: `h-${w.id}-${date}`,
  workoutId: w.id,
  ...(planId ? { planId } : {}),
  date,
  endedAt: Number(date.replaceAll('-', '')),
  grossMs: 1,
  // Alle Module bis zum Ende; AMRAP mit 12 Runden.
  results: w.modules.map((_, moduleIndex) => ({
    moduleIndex,
    startMs: 0,
    endMs: 1,
    splitsMs: [],
    rounds: 12,
    capped: false,
    skipped: false,
  })),
  workout: w,
  v: 1,
});

describe('Kalendertage (E-142)', () => {
  it('Wochen beginnen am Montag, auch über den Jahreswechsel', () => {
    expect(weekStart('2026-12-17')).toBe('2026-12-14');
    expect(weekdayIndex('2026-12-20')).toBe(6);
    expect(weekDays('2026-12-31')).toEqual([
      '2026-12-28',
      '2026-12-29',
      '2026-12-30',
      '2026-12-31',
      '2027-01-01',
      '2027-01-02',
      '2027-01-03',
    ]);
    expect(addDays('2026-03-28', 2)).toBe('2026-03-30');
  });
  it('Kalenderwoche nach ISO 8601', () => {
    expect(isoWeek('2026-12-17')).toEqual({ year: 2026, week: 51 });
    expect(isoWeek('2027-01-01')).toEqual({ year: 2026, week: 53 });
    expect(isoWeek('2026-01-01')).toEqual({ year: 2026, week: 1 });
    expect(isoWeek('2025-12-29')).toEqual({ year: 2026, week: 1 });
  });
});

describe('Planen und Woche (E-061, E-142)', () => {
  it('Plan ist eine Kopie mit der Kennung der Vorlage und besteht die Prüfung', () => {
    const own = { ...get('Fran'), status: 'saved', updatedAt: 5, v: 1 } as Workout;
    const p = planWorkout(own, '2026-12-18', 'p1', 1);
    expect(p.workout.id).toBe(get('Fran').id);
    expect('status' in p.workout).toBe(false);
    expect(parsePlannedWorkout(p).ok).toBe(true);
  });
  it('Plan behält den Ort des Workouts (B-101)', () => {
    expect(planWorkout({ ...get('Fran'), place: 'gym' }, '2026-12-18', 'p1', 1).workout.place).toBe('gym');
  });
  it('Anpassen gilt nur für den Plan: Kennung des Originals bleibt, das Original auch (E-183)', () => {
    const own = { ...get('Fran'), status: 'saved', updatedAt: 5, v: 1 } as const;
    const p = planWorkout(own, '2026-12-18', 'p1', 1);
    const shorter = { ...own, id: 'anders', modules: own.modules.slice(0, 1), name: 'Fran kurz' };
    const q = adaptPlan(p, shorter);
    expect(q).toMatchObject({ id: 'p1', date: '2026-12-18', workout: { id: own.id, name: 'Fran kurz' } });
    expect('status' in q.workout).toBe(false);
    expect(parsePlannedWorkout(q).ok).toBe(true);
    expect(sameWorkout(p.workout, own)).toBe(true);
    expect(sameWorkout(q.workout, own)).toBe(false);
  });
  it('Vergleich sieht nur den Inhalt: Reihenfolge der Schlüssel egal, Ort zählt', () => {
    const a = get('Fran');
    const b = Object.fromEntries(Object.entries(a).reverse()) as unknown as Workout;
    expect(sameWorkout(a, b)).toBe(true);
    expect(sameWorkout(a, { ...a, place: 'gym' })).toBe(false);
  });
  it('„Ins Original übernehmen“: Inhalt vom Plan, Kennung und Status vom Original', () => {
    const own = { ...get('Fran'), place: 'gym', status: 'saved', updatedAt: 5, v: 1 } as const;
    const next = takeOver(own, { ...get('Cindy'), id: 'x' }, 9);
    expect(next).toMatchObject({ id: own.id, name: 'Cindy', status: 'saved', updatedAt: 9, v: 1 });
    // Auch „kein Ort“ kommt aus dem Plan.
    expect(next.place).toBeUndefined();
  });
  it('ein gemachter Plan steht nur einmal am Tag, als gemacht', () => {
    const p = planWorkout(get('Cindy'), '2026-12-17', 'p1', 1);
    const p2 = planWorkout(get('Fran'), '2026-12-17', 'p2', 2);
    const items = dayItems('2026-12-17', [p, p2], [entry(get('Cindy'), '2026-12-17', 'p1')]);
    expect(items.map((i) => [i.kind, i.workout.name])).toEqual([
      ['done', 'Cindy'],
      ['planned', 'Fran'],
    ]);
  });
});

describe('Monat (E-143)', () => {
  it('Dezember 2026: fünf Wochen ab Mo 30. Nov; die Summe zählt nur Tage des Monats, Balken haben alle', () => {
    const plans = [planWorkout(get('Helen'), '2026-12-18', 'p1', 1)];
    const history = [entry(get('Cindy'), '2026-11-30'), entry(get('Fran'), '2026-12-01')];
    const month = monthOf('2026-12-17', plans, history, '2026-12-17');
    expect(month.weeks.map((w) => w.week)).toEqual([49, 50, 51, 52, 53]);
    expect(month).toMatchObject({ done: 1, planned: 1 });
    expect(month.weeks[0]?.start).toBe('2026-11-30');
    expect(month.weeks[0]?.days[0]).toEqual({ date: '2026-11-30', inMonth: false, marks: ['done'] });
  });
  it('ein verpasster Plan zählt nicht als geplant und bekommt kein Zeichen (B-184, B-311)', () => {
    const month = monthOf('2026-12-17', [planWorkout(get('Helen'), '2026-12-18', 'p1', 1)], [], '2026-12-19');
    expect(month).toMatchObject({ done: 0, planned: 0 });
    expect(month.weeks[2]?.days[4]?.marks).toEqual([]);
  });
  it('je Workout ein Zeichen: So viele gefüllte, wie die Woche Einheiten hat (B-311)', () => {
    const history = [entry(get('Cindy'), '2026-12-18'), entry(get('Fran'), '2026-12-18')];
    const month = monthOf('2026-12-17', [planWorkout(get('Helen'), '2026-12-18', 'p1', 1)], history, '2026-12-18');
    expect(month.weeks[2]?.days[4]?.marks).toEqual(['done', 'done', 'planned']);
  });
});

describe('Wochenziele (E-144)', () => {
  const rows = rowsOf([planWorkout(get('Helen'), '2026-12-18', 'p1', 1)], [entry(get('Cindy'), '2026-12-14')]);
  it('offen ist, was das Soll noch nicht deckt; ohne Soll je Muster gilt „nichts in der Woche“', () => {
    const goals = { ...emptyGoals('2026-12-14'), patterns: { pull: { units: 3 }, squat: { units: 1 }, lunge: { units: 1, reps: 60 } } };
    // Pull: 1 gemacht + 1 geplant < 3; Squat gedeckt; Lunge nichts.
    expect([...openCounts(rows, goals)]).toEqual([
      ['lunge', 1],
      ['pull', 1],
    ]);
    expect(openCounts(rows, emptyGoals('2026-12-14'))).toEqual(openCounts(rows, undefined));
    expect([...openCounts(rows, undefined).keys()]).toEqual(['lunge', 'core', 'carry', 'jump']);
  });
  it('Vorwoche kopieren übernimmt alles außer der Woche; die Prüfung lässt nur gültige Werte durch', () => {
    const g = {
      ...emptyGoals('2026-12-07'),
      atp: 'Base 2 · W3 · Build',
      units: 4,
      minutes: 90,
      patterns: { hinge: { units: 2, reps: 60 } },
    };
    const c = copyGoals(g, emptyGoals('2026-12-14'));
    expect(c).toMatchObject({ week: '2026-12-14', atp: 'Base 2 · W3 · Build', units: 4, patterns: { hinge: { units: 2, reps: 60 } } });
    // Ein eigener Name bleibt stehen (E-310).
    expect(copyGoals(g, { ...emptyGoals('2026-12-14'), atp: 'Base 2 · W4 · Deload' })).toMatchObject({
      atp: 'Base 2 · W4 · Deload',
      units: 4,
    });
    expect(parseWeekGoals(c).ok).toBe(true);
    expect(parseWeekGoals({ ...c, patterns: { hinge: { units: -1 } } }).ok).toBe(false);
    expect(parseWeekGoals({ ...c, patterns: { tanzen: { units: 1 } } }).ok).toBe(false);
  });
});

it('Ein Tag, den es nicht gibt, macht den Eintrag unlesbar, statt ihn still nirgends zu zeigen (B-228)', () => {
  const cindy = get('Cindy');
  const read: ((date: string) => { ok: boolean })[] = [
    (date) => parseHistoryEntry(entry(cindy, date)),
    (date) => parsePlannedWorkout(planWorkout(cindy, date, 'p', 1)),
    (week) => parseWeekGoals(emptyGoals(week)),
    (date) => parseWith(BodyweightSchema, { date, kg: 80 }),
  ];
  for (const parse of read) {
    expect(parse('2024-02-29').ok).toBe(true);
    for (const date of ['2026-02-29', '2026-13-45', '2026-1-5', '']) expect(parse(date).ok, date).toBe(false);
  }
});
