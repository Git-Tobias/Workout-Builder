import { describe, expect, it } from 'vitest';
import {
  copyGoals,
  easier,
  filled,
  type GoalKey,
  goalIn,
  keepPaused,
  maxOf,
  spread,
  stepped,
  tooMany,
  withGoal,
  withReps,
} from '../../src/core/calendar/goal-table';
import { emptyGoals, isBlank, parseWeekGoals, type WeekGoals } from '../../src/core/calendar/goals';
import { nameParts } from '../../src/core/calendar/meso';
import { PATTERN_FAMILIES } from '../../src/core/library/exercise';
import { random } from './random';

// Ziele mehrerer Wochen ändern, Sätze aus docs/spezifikation/kalender.md „Wochenziele“ (E-325).
const week: WeekGoals = {
  ...emptyGoals('2027-01-04'),
  atp: 'Base 3 · W1 · Build',
  units: 5,
  minutes: 120,
  patterns: { squat: { units: 2, reps: 200 }, lunge: { units: 1 }, hinge: { units: 3 } },
};

describe('Ein Wert', () => {
  it('0 heißt kein Ziel und nimmt das Wdh-Ziel mit; sonst bleibt es', () => {
    expect(withGoal(week, 'squat', 3).patterns.squat).toEqual({ units: 3, reps: 200 });
    expect(withGoal(week, 'squat', 0).patterns).not.toHaveProperty('squat');
    expect(withGoal(week, 'units', 0)).not.toHaveProperty('units');
  });
  it('bleibt in seinen Grenzen', () => {
    expect(withGoal(week, 'units', 99).units).toBe(21);
    expect(withGoal(week, 'minutes', 9999).minutes).toBe(1500);
    expect(withGoal(week, 'pull', 99).patterns.pull).toEqual({ units: 14 });
    expect(withGoal(week, 'pull', -1)).toEqual(week);
  });
  it('− und + gehen zum nächsten vollen Schritt', () => {
    expect(stepped({ ...week, minutes: 123 }, 'minutes', 1).minutes).toBe(125);
    expect(stepped({ ...week, minutes: 123 }, 'minutes', -1).minutes).toBe(120);
    expect(stepped(week, 'minutes', 1).minutes).toBe(125);
    expect(stepped(week, 'pull', 1).patterns.pull).toEqual({ units: 1 });
    expect(stepped(week, 'pull', -1)).toEqual(week);
  });
  it('Ein Wdh-Ziel braucht eine Einheit; auch ein altes ohne zählt als eine (B-331)', () => {
    expect(withReps(week, 'pull', 100).patterns.pull).toEqual({ units: 1, reps: 100 });
    expect(withReps(week, 'squat', 0).patterns.squat).toEqual({ units: 2 });
    expect(withReps(week, 'pull', 0)).toEqual(week);
    const old = { ...week, patterns: { pull: { units: 0, reps: 80 } } };
    expect(goalIn(old, 'pull')).toBe(1);
    expect(stepped(old, 'pull', 1).patterns.pull).toEqual({ units: 2, reps: 80 });
  });
});

describe('Der Balken unter einer Zahl (E-326)', () => {
  it('endet beim Ziel: Gemachtes zuerst, dann Geplantes, der Rest ist offen', () => {
    expect(filled(3, { done: 1, planned: 1 })).toEqual({ done: 1, planned: 1 });
    expect(filled(2, { done: 1, planned: 3 })).toEqual({ done: 1, planned: 1 });
    expect(filled(2, { done: 4, planned: 1 })).toEqual({ done: 2, planned: 0 });
    expect(filled(2, { done: 0, planned: 0 })).toEqual({ done: 0, planned: 0 });
  });
});

describe('Eine ganze Woche', () => {
  it('Übertragen nimmt alle Ziele mit, aber nie den Namen', () => {
    const into = { ...emptyGoals('2027-01-11'), atp: 'Base 3 · W2 · Build', patterns: { jump: { units: 1 } } };
    expect(copyGoals(week, into)).toEqual({ ...week, week: into.week, atp: into.atp });
    expect(copyGoals(week, emptyGoals('2027-01-11'))).not.toHaveProperty('atp');
  });
  it('minus 40 %: Minuten auf fünf, Einheiten nie auf 0, was keins hat, bekommt keins', () => {
    expect(easier(week)).toEqual({
      ...week,
      units: 3,
      minutes: 70,
      patterns: { squat: { units: 1, reps: 120 }, lunge: { units: 1 }, hinge: { units: 2 } },
    });
    expect(easier(emptyGoals('2027-01-04'))).toEqual(emptyGoals('2027-01-04'));
  });
  it('Ein Muster für alle: Einheiten und Wdh-Ziel, ohne Ziel verlieren sie es', () => {
    const all = spread(week, 'squat', PATTERN_FAMILIES);
    expect(Object.values(all.patterns)).toEqual(PATTERN_FAMILIES.map(() => ({ units: 2, reps: 200 })));
    expect(spread(week, 'jump', PATTERN_FAMILIES).patterns).toEqual({});
  });
  it('Pausiertes bleibt, wie es war', () => {
    const next = keepPaused(week, withGoal(withGoal(week, 'squat', 5), 'pull', 2), ['squat', 'pull']);
    expect(next).toEqual(week);
  });
  it('Geht nicht auf: ein Muster öfter als die Woche Einheiten hat, außer es ist pausiert', () => {
    expect(tooMany(week)).toEqual([]);
    expect(tooMany({ ...week, units: 2 })).toEqual(['hinge']);
    expect(tooMany({ ...week, units: 2, paused: ['hinge'] })).toEqual([]);
    // Ohne Ziel für Einheiten gibt es nichts zu vergleichen.
    expect(tooMany(withGoal(week, 'units', 0))).toEqual([]);
  });
});

it('Was auch immer man tut: gültig, ohne leere Ziele, Woche und Name bleiben', () => {
  const rand = random(325);
  const pick = <T>(list: readonly T[]): T => list[Math.floor(rand() * list.length)] as T;
  const keys: readonly GoalKey[] = ['units', 'minutes', ...PATTERN_FAMILIES];
  let g = week;
  for (let i = 0; i < 5000; i++) {
    const k = pick(keys);
    const f = pick(PATTERN_FAMILIES);
    g = pick([
      () => withGoal(g, k, Math.floor(rand() * maxOf(k) * 1.2)),
      () => stepped(g, k, pick([1, -1])),
      () => withReps(g, f, Math.floor(rand() * 5000)),
      () => easier(g),
      () => spread(g, f, [pick(PATTERN_FAMILIES)]),
    ])();
    expect(parseWeekGoals(g).ok).toBe(true);
    expect(g).toMatchObject({ week: week.week, atp: week.atp });
    expect([g.units, g.minutes, ...Object.values(g.patterns).flatMap((p) => [p.units, p.reps])]).not.toContain(0);
  }
  expect(isBlank(copyGoals(emptyGoals(''), emptyGoals('2027-01-04')))).toBe(true);
});

it('Mesozyklus und Mikrozyklus aus dem Namen; frei Geschriebenes bleibt ganz', () => {
  expect(nameParts('Base 3 · W2 · Build')).toEqual({ meso: 'Base 3', micro: 'Build' });
  expect(nameParts('Hyrox 2027 · W10 · Deload')).toEqual({ meso: 'Hyrox 2027', micro: 'Deload' });
  expect(nameParts('Base 3 · W2')).toEqual({ meso: 'Base 3', micro: 'W2' });
  expect(nameParts('Urlaub')).toEqual({ micro: 'Urlaub' });
  expect(nameParts(undefined)).toEqual({});
});
