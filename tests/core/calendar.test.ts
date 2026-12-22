import { describe, expect, it } from 'vitest';
import { addDays, isoWeek, weekDays, weekdayIndex, weekStart } from '../../src/core/calendar/dates';
import { copyGoals, emptyGoals, openFamilies, parseWeekGoals } from '../../src/core/calendar/goals';
import { dayItems, familiesWith, monthPatterns, monthWeeks, repsWith, suggestForWeek, weekPatterns } from '../../src/core/calendar/week';
import { START_EXERCISES } from '../../src/core/library/start-exercises';
import type { Workout } from '../../src/core/timer/model';
import { describeWorkouts } from '../../src/core/workout/find';
import type { HistoryEntry } from '../../src/core/workout/history';
import { adaptPlan, parsePlannedWorkout, planWorkout, sameWorkout, takeOver } from '../../src/core/workout/plan';
import { startWorkouts } from '../../src/core/workout/start-workouts';

const stock = startWorkouts(START_EXERCISES, () => 'Gerät');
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
  results: [],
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
  it('Muster-Raster: gemacht schlägt geplant, Einheiten je Muster, zuletzt aus dem ganzen Verlauf', () => {
    const days = weekDays('2026-12-17');
    const plans = [planWorkout(get('Helen'), '2026-12-18', 'p1', 1)];
    const history = [entry(get('Cindy'), '2026-12-14'), entry(get('Fran'), '2026-12-15'), entry(get('Murph'), '2026-12-01')];
    const rows = weekPatterns(days, plans, history, familiesWith(START_EXERCISES));
    const pull = rows.find((r) => r.family === 'pull');
    expect(pull).toMatchObject({ done: 2, planned: 1, last: '2026-12-15' });
    expect(pull?.days).toEqual(['done', 'done', undefined, undefined, 'planned', undefined, undefined]);
    expect(rows.find((r) => r.family === 'gait')).toMatchObject({ done: 0, planned: 1, last: '2026-12-01' });
    expect(rows.find((r) => r.family === 'carry')).toEqual({
      family: 'carry',
      days: Array(7).fill(undefined),
      done: 0,
      planned: 0,
      reps: 0,
    });
    // Wdh der Woche nur mit Zählfunktion: Cindy 20 min ≈ 10 Runden × 5 Pull-ups, Fran 45 Pull-ups.
    const withReps = weekPatterns(days, plans, history, familiesWith(START_EXERCISES), repsWith(START_EXERCISES));
    expect(withReps.find((r) => r.family === 'pull')?.reps).toBeGreaterThan(45);
  });
});

describe('Monat und „Passt in die Woche“ (E-143)', () => {
  it('Dezember 2026: sechs Wochenzeilen ab Mo 30. Nov, Zahlen nur aus dem Monat', () => {
    const plans = [planWorkout(get('Helen'), '2026-12-18', 'p1', 1)];
    const history = [entry(get('Cindy'), '2026-11-30'), entry(get('Fran'), '2026-12-01')];
    const weeks = monthWeeks('2026-12-17', plans, history);
    expect(weeks.map((w) => w.week)).toEqual([49, 50, 51, 52, 53]);
    expect(weeks[0]).toMatchObject({ start: '2026-11-30', done: 1, planned: 0 });
    expect(weeks[0]?.days[0]).toEqual({ date: '2026-11-30', inMonth: false, mark: 'done' });
    expect(weeks[2]).toMatchObject({ planned: 1 });
    expect(monthPatterns('2026-12', history, familiesWith(START_EXERCISES))).toEqual(expect.arrayContaining([{ family: 'pull', done: 1 }]));
  });
  it('Vorschläge decken offene Muster ab, die meisten zuerst, nichts ohne offenes Muster', () => {
    const lib = describeWorkouts(
      stock.map((s) => ({ workout: s.workout, source: s.group })),
      START_EXERCISES,
    );
    const days = weekDays('2026-12-17');
    const rows = weekPatterns(days, [], [entry(get('Cindy'), '2026-12-14')], familiesWith(START_EXERCISES));
    const s = suggestForWeek(lib, openFamilies(rows, undefined), () => undefined, 30);
    expect(s.length).toBeGreaterThan(0);
    for (const x of s) expect(x.open.every((f) => !['squat', 'push', 'pull', 'core'].includes(f))).toBe(true);
    expect(s.map((x) => x.item.workout.name)).not.toContain('Angie');
    const counts = s.map((x) => x.open.length);
    expect(counts).toEqual([...counts].sort((a, b) => b - a));
  });
});

describe('Wochenziele (E-144)', () => {
  const days = weekDays('2026-12-17');
  const rows = weekPatterns(
    days,
    [planWorkout(get('Helen'), '2026-12-18', 'p1', 1)],
    [entry(get('Cindy'), '2026-12-14')],
    familiesWith(START_EXERCISES),
  );
  it('offen ist, was das Soll noch nicht deckt; ohne Soll je Muster gilt „nichts in der Woche“', () => {
    const goals = { ...emptyGoals('2026-12-14'), patterns: { pull: { units: 3 }, squat: { units: 1 }, lunge: { units: 1, reps: 60 } } };
    // Pull: 1 gemacht + 1 geplant < 3; Squat gedeckt; Lunge nichts.
    expect(openFamilies(rows, goals)).toEqual(['lunge', 'pull']);
    expect(openFamilies(rows, emptyGoals('2026-12-14'))).toEqual(openFamilies(rows, undefined));
    expect(openFamilies(rows, undefined)).toEqual(['lunge', 'carry', 'jump']);
  });
  it('Vorwoche kopieren übernimmt alles außer der Woche; die Prüfung lässt nur gültige Werte durch', () => {
    const g = {
      ...emptyGoals('2026-12-07'),
      atp: 'Base 2 · W3 · Build',
      units: 4,
      minutes: 90,
      patterns: { hinge: { units: 2, reps: 60 } },
    };
    const c = copyGoals(g, '2026-12-14');
    expect(c).toMatchObject({ week: '2026-12-14', atp: 'Base 2 · W3 · Build', units: 4, patterns: { hinge: { units: 2, reps: 60 } } });
    expect(parseWeekGoals(c).ok).toBe(true);
    expect(parseWeekGoals({ ...c, patterns: { hinge: { units: -1 } } }).ok).toBe(false);
    expect(parseWeekGoals({ ...c, patterns: { tanzen: { units: 1 } } }).ok).toBe(false);
  });
});
