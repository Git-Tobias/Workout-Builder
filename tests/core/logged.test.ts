import { describe, expect, it } from 'vitest';
import { neighbours } from '../../src/core/calendar/neighbours';
import { lastDay, patternProgress } from '../../src/core/calendar/progress';
import { loadOf, volume } from '../../src/core/calendar/volume';
import { dayItems, patternCounter } from '../../src/core/calendar/week';
import { byId, type Exercise, type Pattern } from '../../src/core/library/exercise';
import type { Module, Workout } from '../../src/core/timer/model';
import { bestIds, mainResult, parseHistoryEntry, scoreOf } from '../../src/core/workout/history';
import { loggedFree, loggedGaps, loggedResults, loggedWorkout, minutesOf, withLogged } from '../../src/core/workout/logged';
import { planWorkout } from '../../src/core/workout/plan';
import { draftOf, type Review, reviewOf } from '../../src/core/workout/review';

// Training ohne Timer nachtragen (E-215), Sätze aus docs/spezifikation/kalender.md „Nachtragen“ und verlauf.md.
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
const exercises = [exercise('squat', 'squat'), exercise('push', 'pushH')];
const lib = byId(exercises);
const count = patternCounter(exercises);

const module = (id: string, format: Module['format'], ex: string, value: number): Module => ({
  id,
  role: 'Hauptteil',
  title: '',
  format,
  entries: [{ id: `${id}-e`, exerciseId: ex, name: ex, measure: 'reps', dose: { mode: 'fixed', value } }],
  transition: { kind: 'direct' },
});
const forTime: Workout = { id: 'hyrox', name: 'Hyrox', modules: [module('a', { kind: 'forTime', rounds: 5 }, 'squat', 20)] };
// 10 Wdh in 20 s, mit 40 % Pause 33,3 s je Runde: in 10 min 18 Runden.
const amrap: Workout = { id: 'cindy', name: 'Cindy', modules: [module('a', { kind: 'amrap', durationSec: 600 }, 'push', 10)] };

const DAY = '2026-12-22';
const TODAY = '2026-12-23';
const input = (id: string, minutes: number, review: Partial<Review> = {}) => ({
  id,
  date: DAY,
  endedAt: Date.parse(DAY),
  minutes,
  review: { rpe: {}, extraReps: {}, sessionRpe: 8, ...review },
});
const log = (w: Workout, minutes = 45, review: Partial<Review> = {}, id = 'x', planId?: string) =>
  loggedWorkout(input(id, minutes, review), w, loggedResults(w, lib), planId);

describe('Workout nachtragen', () => {
  it('Belastung aus Minuten und Gesamt-RPE, Muster und Mengen aus dem Workout, ganz geschafft', () => {
    const e = log(forTime);
    expect(loadOf(e)).toBe(360);
    expect(count.done(e).families).toEqual(['squat']);
    expect(count.done(e).amounts.get('squat')?.reps).toBe(100);
  });
  it('ein AMRAP zählt mit den geschätzten Runden, bis man sie einträgt', () => {
    expect(count.done(log(amrap)).amounts.get('pushH')?.reps).toBe(180);
    expect(count.done(log(amrap, 10, { rounds: { 0: 12 }, extraReps: { 0: 5 } })).amounts.get('pushH')?.reps).toBe(125);
  });
  it('Pausen-Module haben auch hier kein Ergebnis', () => {
    const w = { ...forTime, modules: [...forTime.modules, { ...module('p', { kind: 'rest', durationSec: 60 }, 'squat', 1), entries: [] }] };
    expect(loggedResults(w, lib).map((r) => r.moduleIndex)).toEqual([0]);
  });
  it('kein Ergebnis aus erfundenen Zahlen: ohne Zeiten, nur mit selbst eingetragenen Runden', () => {
    const score = (e: ReturnType<typeof log>) => {
      const r = mainResult(e);
      return r && scoreOf(e, r);
    };
    expect(score(log(forTime))).toBeUndefined();
    expect(score(log(amrap))).toBeUndefined();
    expect(score(log(amrap, 10, { rounds: { 0: 12 } }))).toEqual({ kind: 'rounds', rounds: 12, reps: 0 });
  });
  it('geschätzt wird nie „Bestes“, eingetragen schon', () => {
    const real = log(amrap, 10, { rounds: { 0: 12 } }, 'a');
    const less = log(amrap, 10, { rounds: { 0: 11 } }, 'b');
    expect([...bestIds([real, less, log(amrap, 10, {}, 'c')])]).toEqual(['a']);
  });
  it('ohne Hauptteil steht das längste Modul für das Workout, auch ohne gemessene Zeiten (B-169)', () => {
    const warmUp = { ...module('w', { kind: 'forTime', rounds: 1 }, 'squat', 10), role: 'Warm-up' };
    const finisher = { ...module('f', { kind: 'amrap', durationSec: 600 }, 'push', 10), role: 'Finisher' };
    const e = log({ id: 'w', name: 'W', modules: [warmUp, finisher] }, 15, { rounds: { 1: 12 } });
    expect(mainResult(e)?.moduleIndex).toBe(1);
  });
  it('ein nachgetragener Plan ist gemacht und steht nicht mehr als geplant da', () => {
    const plan = planWorkout(forTime, DAY, 'p', 1);
    expect(dayItems(DAY, [plan], [log(forTime, 45, {}, 'x', 'p')]).map((it) => it.kind)).toEqual(['done']);
  });
});

describe('Freies Training', () => {
  const run = loggedFree(input('run', 60, { sessionRpe: 6 }), ' Lauf ', ['gait']);
  it('zählt je Muster eine Einheit, Mengen bleiben unbekannt', () => {
    expect(run.workout.name).toBe('Lauf');
    const rows = patternProgress(TODAY, 1, { plans: [], history: [run], count, goals: () => undefined, today: TODAY });
    expect(rows.find((r) => r.family === 'gait')).toMatchObject({ done: 1, amount: { reps: 0, meters: 0, seconds: 0 } });
    expect(lastDay('gait', [run], count)).toBe(DAY);
    expect(rows.filter((r) => r.done > 0)).toHaveLength(1);
  });
  it('zählt wie jedes Workout zu Einheiten, Minuten und Belastung der Woche (E-216)', () => {
    const v = volume(TODAY, 1, {
      plans: [],
      history: [run, log(forTime)],
      today: TODAY,
      seconds: () => 0,
      rpe: () => undefined,
      easy: () => [],
      goals: () => undefined,
    });
    expect(v).toMatchObject({ done: { units: 2, minutes: 105 }, load: 720, unrated: 0 });
  });
  it('Push H und Push V sind ein Push', () => {
    expect(count.done(loggedFree(input('g', 30), 'Kraft', ['pushH', 'pushV'])).families).toEqual(['push']);
  });
  it('nennt am Nachbartag das Muster hinter denen mit Menge', () => {
    const src = { plans: [], history: [run, log(forTime)], today: TODAY, seconds: () => 0, rpe: () => undefined, easy: () => [] };
    expect(neighbours(TODAY, count, src)[0]).toMatchObject({
      load: 720,
      patterns: [{ family: 'squat' }, { family: 'gait', amount: { reps: 0 } }],
    });
  });
  it('Name, Muster und Minuten lassen sich hinterher ändern; das Workout eines anderen Eintrags bleibt', () => {
    const now = withLogged(run, { name: 'Trail', patterns: ['gait', 'core'], minutes: 75 });
    expect(now).toMatchObject({ workout: { name: 'Trail' }, patterns: ['gait', 'core'] });
    expect(minutesOf(now)).toBe(75);
    const w = withLogged(log(forTime), { name: 'Anders', patterns: [], minutes: 50 });
    expect(w.workout.name).toBe('Hyrox');
    expect(w).not.toHaveProperty('patterns');
  });
});

describe('Eingaben', () => {
  it('nennt, was fehlt, in der Reihenfolge der Felder', () => {
    const workout: Workout = { id: '', name: '', modules: [] };
    expect(loggedGaps({ free: false, name: '', minutes: undefined, rpe: undefined, workout }, false)).toEqual([
      'workout',
      'minutes',
      'rpe',
    ]);
    expect(loggedGaps({ free: true, name: ' ', minutes: 30, rpe: 7, workout }, false)).toEqual(['name']);
  });
  it('braucht die Gesamt-RPE statt der Sterne; nach dem Timer bleiben die Sterne Pflicht', () => {
    expect(reviewOf({ ...draftOf(), sessionRpe: 8 }, undefined, {}, true)).toEqual({ sessionRpe: 8, rpe: {}, extraReps: {} });
    expect(reviewOf({ ...draftOf(), sessionRpe: 8 }, undefined, {})).toBeUndefined();
  });
  it('beide Arten überstehen Speichern und Lesen', () => {
    for (const e of [log(amrap), loggedFree(input('run', 60), 'Lauf', [])])
      expect(parseHistoryEntry(structuredClone(e))).toEqual({ ok: true, value: e });
  });
});
