import { describe, expect, it } from 'vitest';
import { emptyGoals, type WeekGoals } from '../../src/core/calendar/goals';
import { isEmpty, loadOf, volume, weeklyVolume } from '../../src/core/calendar/volume';
import type { Workout } from '../../src/core/timer/model';
import type { HistoryEntry } from '../../src/core/workout/history';
import { planWorkout } from '../../src/core/workout/plan';

// Umfang und Belastung (E-208), Sätze aus docs/spezifikation/kalender.md „Umfang und Belastung“.
const w: Workout = { id: 'w', name: 'W', modules: [] };
const done = (date: string, minutes: number, sessionRpe?: number): HistoryEntry => ({
  id: `${date}-${minutes}`,
  workoutId: 'w',
  date,
  endedAt: 1,
  grossMs: minutes * 60_000,
  results: [],
  workout: w,
  review: { stars: 3, scale: 'rx', rpe: {}, extraReps: {}, ...(sessionRpe === undefined ? {} : { sessionRpe }) },
  v: 1,
});
const goal = (week: string, g: Partial<WeekGoals>): WeekGoals => ({ ...emptyGoals(week), ...g });

/** Heute ist Mi 23. Dezember 2026 (Woche 52); ein geplantes Workout dauert geschätzt 20:20. */
const TODAY = '2026-12-23';
const run = (weeks: number, history: HistoryEntry[], more: { plans?: string[]; goals?: WeekGoals[] } = {}) =>
  volume(TODAY, weeks, {
    history,
    plans: (more.plans ?? []).map((date, i) => planWorkout(w, date, `p${i}`, i)),
    seconds: () => 1220,
    rpe: () => undefined,
    easy: () => [],
    goals: (week) => more.goals?.find((g) => g.week === week),
    today: TODAY,
  });

describe('Belastung eines Workouts', () => {
  it('ist Gesamt-RPE × Brutto-Minuten, gerundet', () => {
    expect(loadOf(done(TODAY, 30, 8))).toBe(240);
    expect(loadOf(done(TODAY, 24.17, 8))).toBe(193);
  });
  it('ist ohne Gesamt-RPE und ohne Bewertung unbekannt, nicht 0', () => {
    expect(loadOf(done(TODAY, 30))).toBeUndefined();
    const { review: _, ...unrated } = done(TODAY, 30);
    expect(loadOf(unrated)).toBeUndefined();
  });
});

describe('Woche', () => {
  it('zählt Gemachtes; ohne Gesamt-RPE fehlt es nur in der Belastung', () => {
    const v = run(1, [done('2026-12-20', 60, 9), done('2026-12-21', 30, 8), done('2026-12-22', 15), done('2026-12-27', 10, 6)]);
    expect(v).toMatchObject({ done: { units: 3, minutes: 55 }, load: 300, unrated: 1 });
  });
  it('rundet erst die Summe: dreimal 10:20 sind 31 Minuten', () => {
    expect(
      run(
        1,
        ['2026-12-21', '2026-12-22', '2026-12-23'].map((d) => done(d, 10 + 1 / 3)),
      ).done.minutes,
    ).toBe(31);
  });
  it('rechnet mit der eingetragenen Zeit eines For Time weiter (E-257)', () => {
    const late = done(TODAY, 20, 8);
    const entry: HistoryEntry = {
      ...late,
      workout: {
        ...w,
        modules: [
          { id: 'm', role: 'Hauptteil', title: '', format: { kind: 'forTime', rounds: 3 }, entries: [], transition: { kind: 'direct' } },
        ],
      },
      results: [{ moduleIndex: 0, startMs: 0, endMs: 15 * 60_000, rounds: 3, splitsMs: [], capped: false, skipped: false }],
      review: { rpe: {}, extraReps: {}, ...late.review, times: { 0: 9 * 60_000 } },
    };
    expect(run(1, [entry])).toMatchObject({ done: { units: 1, minutes: 14 }, load: 8 * 14 });
  });
  it('Geplantes steht getrennt, Verpasstes zählt nicht', () => {
    expect(run(1, [], { plans: ['2026-12-22', '2026-12-23', '2026-12-26'] })).toMatchObject({
      done: { units: 0, minutes: 0 },
      planned: { units: 2, minutes: 41 },
    });
  });
  it('ist leer ohne Gemachtes, Geplantes und Ziel; Ziele nur für Muster zählen nicht', () => {
    expect(isEmpty(run(1, []))).toBe(true);
    expect(isEmpty(run(1, [], { goals: [goal('2026-12-21', { patterns: { pull: { units: 1 } } })] }))).toBe(true);
    expect(isEmpty(run(1, [], { goals: [goal('2026-12-21', { minutes: 90 })] }))).toBe(false);
    expect(isEmpty(run(1, [], { plans: [TODAY] }))).toBe(false);
  });
});

describe('Mehrere Wochen', () => {
  it('summiert die Ziele, je nur wenn jede Woche eines hat', () => {
    const goals = [goal('2026-11-30', { units: 2 }), goal('2026-12-07', { units: 3, minutes: 60 })].concat(
      ['2026-12-14', '2026-12-21'].map((week) => goal(week, { units: 4, minutes: 90 })),
    );
    expect(run(4, [], { goals }).goal).toEqual({ units: 13 });
    expect(run(1, [], { goals }).goal).toEqual({ units: 4, minutes: 90 });
  });
  it('je Woche Minuten und Belastung, auch leere Wochen', () => {
    const none = { units: 0, minutes: 0, load: 0 };
    expect(
      weeklyVolume(TODAY, 3, {
        history: [done('2026-12-06', 99, 9), done('2026-12-07', 20, 7), done('2026-12-21', 30, 8), done('2026-12-22', 15)],
        plans: [],
        seconds: () => 0,
        rpe: () => undefined,
        easy: () => [],
        today: TODAY,
      }),
    ).toEqual([
      { start: '2026-12-07', units: 1, minutes: 20, load: 140, unrated: 0, planned: none },
      { start: '2026-12-14', units: 0, minutes: 0, load: 0, unrated: 0, planned: none },
      { start: '2026-12-21', units: 2, minutes: 45, load: 240, unrated: 1, planned: none },
    ]);
  });
});
