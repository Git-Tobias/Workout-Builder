// Viele Daten (E-105, E-256): Was beim Öffnen einer Seite rechnet, bleibt auch nach zehn Jahren kurz. Die Grenze liegt weit über
// der üblichen Zeit, damit ein langsamer Rechner nicht stört; was mit jedem Paar aus Workout und Training wächst, fällt trotzdem auf.
import { describe, expect, it } from 'vitest';
import { addDays, weekDays } from '../../src/core/calendar/dates';
import { lastDay, patternProgress, weeklyPattern } from '../../src/core/calendar/progress';
import { rangeSets, setCounter, weeklySets } from '../../src/core/calendar/sets';
import { type SuggestSources, suggestDay, suggestWeek } from '../../src/core/calendar/suggest';
import { easyRpeGuess, rpeGuess, volume, weekAverage, weeklyVolume } from '../../src/core/calendar/volume';
import { dayItems, monthOf, patternCounter } from '../../src/core/calendar/week';
import { byId, PATTERN_FAMILIES } from '../../src/core/library/exercise';
import type { Workout } from '../../src/core/timer/model';
import { easySecs, workoutSec } from '../../src/core/workout/balance';
import { linkExercises, problems } from '../../src/core/workout/edit';
import { exerciseHistory } from '../../src/core/workout/exercise-history';
import { describeWorkouts, filterWorkouts, hasWords, historyWords, NO_WORKOUT_FILTER } from '../../src/core/workout/find';
import { bestIds, byMonth, usageByWorkout } from '../../src/core/workout/history';
import { planWorkout } from '../../src/core/workout/plan';
import { workoutMaker } from './random-workout';

const TODAY = '2026-12-26';
const WORKOUTS = 3000;
const TRAININGS = 3000;
const LIMIT_MS = 1500;

const { EXERCISES, randomWorkout, played } = workoutMaker(256);
const some = Array.from({ length: 300 }, randomWorkout).filter((w) => !problems(w).length);
// Eigene Objekte, sonst rechnete der Zwischenspeicher nur einmal.
const workouts = Array.from(
  { length: WORKOUTS },
  (_, i): Workout => ({ ...structuredClone(some[i % some.length] as Workout), id: `w${i}` }),
);
const done = some.map((w) => played(w));
const history = Array.from({ length: TRAININGS }, (_, i) => {
  const date = addDays(TODAY, -Math.floor((i * 3650) / TRAININGS));
  const entry = structuredClone(done[i % done.length] as (typeof done)[number]);
  return { ...entry, id: `h${i}`, workoutId: `w${(i * 7) % WORKOUTS}`, date, endedAt: Date.parse(date) + i };
});
const plans = Array.from({ length: 300 }, (_, i) => planWorkout(workouts[i] as Workout, addDays(TODAY, i - 280), `p${i}`, i));

const lib = byId(EXERCISES);
const count = patternCounter(EXERCISES);
const items = describeWorkouts(
  workouts.map((workout) => ({ workout, source: 'own' as const })),
  EXERCISES,
);
const easyRpe = easyRpeGuess(history);
const sources: SuggestSources = {
  plans,
  history,
  today: TODAY,
  seconds: (w) => workoutSec(linkExercises(w, EXERCISES), lib),
  rpe: rpeGuess(history),
  easy: (w) => easySecs(linkExercises(w, EXERCISES), lib).map(({ module, sec }) => ({ ms: sec * 1000, rpe: easyRpe(w, module) })),
  goals: () => undefined,
  count,
  pool: items,
};
const free = weekDays(addDays(TODAY, 7));

describe(`${WORKOUTS} Workouts und ${TRAININGS} Trainings`, () => {
  it.each<[string, () => unknown]>([
    [
      'Liste beschreiben',
      () =>
        describeWorkouts(
          items.map((x) => ({ ...x })),
          [...EXERCISES],
        ),
    ],
    ['Liste durchsuchen', () => filterWorkouts(items, { ...NO_WORKOUT_FILTER, query: 'swing' })],
    ['wie oft und wann zuletzt', () => usageByWorkout(history)],
    ['Vorschläge für einen Tag', () => suggestDay(TODAY, items, { free: weekDays(TODAY) }, sources)],
    ['Vorschläge für eine Woche', () => suggestWeek(free[0] ?? TODAY, { free }, sources)],
    ['Woche im Kalender', () => weekDays(TODAY).map((d) => dayItems(d, plans, history))],
    ['Monat im Kalender', () => monthOf(TODAY, plans, history, TODAY).weeks.map((w) => volume(w.start, 1, sources))],
    ['Fortschritt über 12 Wochen', () => patternProgress(TODAY, 12, { ...sources, count: patternCounter(EXERCISES) })],
    ['zuletzt je Muster', () => PATTERN_FAMILIES.map((f) => lastDay(f, history, patternCounter(EXERCISES)))],
    ['Diagramm eines Musters', () => weeklyPattern('hinge', TODAY, 12, history, count)],
    ['Sätze je Bereich über 12 Wochen', () => rangeSets(TODAY, 12, history, setCounter(EXERCISES), TODAY)],
    ['Sätze je Bereich und Woche', () => weeklySets(TODAY, 12, history, setCounter(EXERCISES))],
    [
      'Umfang und Belastung',
      () => [volume(TODAY, 12, sources), weeklyVolume(TODAY, 12, sources), weekAverage(TODAY, 'load', history, TODAY)],
    ],
    ['Verlauf je Monat', () => byMonth(history)],
    // Beim ersten Suchwort: Suchwörter aller Trainings und die Suche (E-302).
    ['Verlauf durchsuchen', () => history.filter((e) => hasWords(historyWords(e, lib), ['swing', 'ruhiger']))],
    ['Verlauf einer Übung', () => exerciseHistory(history, 'air-squat')],
    ['Bestes Mal', () => bestIds(history)],
  ])('%s', (_, run) => {
    const start = performance.now();
    run();
    expect(performance.now() - start).toBeLessThan(LIMIT_MS);
  });
});
