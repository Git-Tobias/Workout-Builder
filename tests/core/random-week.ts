// Zufällige, aber wiederholbare Kalender für die Vorschläge (P-35): alles, was die Regel lesen kann, in jeder Mischung. Neue Felder
// an Verlauf, Bewertung, Plan, Wochenzielen oder Einstellungen fallen hier als Typfehler auf und gehören dann mit hinein.
import { addDays, weekStart } from '../../src/core/calendar/dates';
import { aimsOf, type WeekGoals } from '../../src/core/calendar/goals';
import { fitting, pausesFor, type SuggestSources, type Wish, wishFor } from '../../src/core/calendar/suggest';
import { easyRpeGuess, rpeGuess } from '../../src/core/calendar/volume';
import { patternCounter } from '../../src/core/calendar/week';
import type { Location } from '../../src/core/equipment/location';
import { byId, PATTERN_FAMILIES, PATTERNS } from '../../src/core/library/exercise';
import type { Pause } from '../../src/core/library/pause';
import { MAX_MINUTES_CHOICES, type Settings, SUGGEST_MODES, WEEKDAYS } from '../../src/core/settings';
import type { Workout } from '../../src/core/timer/model';
import { easySecs, workoutSec } from '../../src/core/workout/balance';
import { linkExercises, problems } from '../../src/core/workout/edit';
import { describeWorkouts, type LibraryWorkout } from '../../src/core/workout/find';
import type { HistoryEntry } from '../../src/core/workout/history';
import { loggedFree, loggedResults, loggedWorkout } from '../../src/core/workout/logged';
import { type PlannedWorkout, planWorkout } from '../../src/core/workout/plan';
import type { Review } from '../../src/core/workout/review';
import { startWorkouts } from '../../src/core/workout/start-workouts';
import { label, workoutMaker } from './random-workout';

type SuggestSettings = Pick<Settings, Extract<keyof Settings, `suggest${string}`>>;

/** Alles, was die Vorschläge lesen. */
export interface Life {
  readonly today: string;
  /** Tag der Woche, die geplant wird. */
  readonly date: string;
  readonly items: readonly LibraryWorkout[];
  readonly places: readonly Location[];
  readonly place?: Location;
  readonly plans: readonly PlannedWorkout[];
  readonly history: readonly HistoryEntry[];
  readonly goals: readonly WeekGoals[];
  readonly settings: SuggestSettings;
  readonly pauses: readonly Pause[];
}

export function weekMaker(seed: number) {
  const { int, chance, pick, newId, EXERCISES, lib, PLACES, randomWorkout, played } = workoutMaker(seed);
  const some = <T>(list: readonly T[], p: number): T[] => list.filter(() => chance(p));
  const shuffled = <T>(list: readonly T[]): T[] =>
    list
      .map((x) => [int(0, 1e9), x] as const)
      .sort(([a], [b]) => a - b)
      .map(([, x]) => x);
  /** Mal alle Felder, mal nur einige: So kommt jede Mischung vor. */
  const partial = <T extends object>(all: Required<T>, p: number): Partial<T> =>
    Object.fromEntries(Object.entries(all).filter(() => chance(p))) as Partial<T>;

  const own: readonly Workout[] = Array.from({ length: 150 }, randomWorkout)
    .filter((w) => !problems(w).length)
    .map((w, i) => ({ ...w, id: `own${i}`, name: `Eigenes ${i}` }));
  const catalog = startWorkouts(EXERCISES, label);
  const count = patternCounter(EXERCISES);
  /** Kein Zeitpunkt doppelt, damit feststeht, was zuletzt war. */
  let ended = 0;
  const seconds = (w: Workout) => workoutSec(linkExercises(w, EXERCISES), byId(EXERCISES));

  const randomReview = (): Review => {
    const all: Required<Review> = {
      stars: int(1, 5),
      sessionRpe: int(1, 10),
      easyRpe: { 0: int(2, 7) },
      scale: pick(['scaled', 'rx', 'rxplus']),
      fun: int(1, 5),
      stimulus: int(1, 5),
      flow: int(1, 5),
      again: chance(0.8),
      note: 'Notiz',
      rpe: {},
      extraReps: {},
      rounds: {},
      times: { 0: int(1, 5400) * 1000 },
      adjust: {},
      loads: {},
      guesses: {},
      targets: {},
    };
    return { ...partial<Review>(all, pick([0, 0.6, 0.9, 1])), rpe: {}, extraReps: {} };
  };

  function randomEntry(date: string, workouts: readonly Workout[], planId?: string): HistoryEntry {
    const base = { id: newId(), date, endedAt: Date.parse(date) + int(5, 22) * 3_600_000 + ++ended, review: randomReview() };
    if (chance(0.15)) return loggedFree({ ...base, minutes: int(1, 120) }, 'Kurs', some(PATTERNS, 0.3));
    const w = pick(workouts);
    if (chance(0.5)) return loggedWorkout({ ...base, minutes: int(1, 90) }, w, loggedResults(w, lib), planId);
    const { review, ...rest } = base;
    const entry = played(w, rest.id, date);
    return { ...entry, ...rest, ...(chance(0.8) ? { review } : {}), ...(planId ? { planId } : {}) };
  }

  function randomGoals(week: string): WeekGoals {
    const reps = () => pick([0, 1, 50, 100, 300, 5000]);
    const patterns = Object.fromEntries(
      some(PATTERN_FAMILIES, pick([0, 0.4, 1])).map((f) => [f, { units: int(0, 3), ...(chance(0.4) ? { reps: reps() } : {}) }]),
    );
    const all: Required<WeekGoals> = {
      week,
      atp: 'Base 2 · W3 · Deload',
      units: pick([0, 1, 2, 3, 4, 5, 6, 7, 14]),
      minutes: pick([0, 5, 30, 60, 90, 150, 1500]),
      patterns,
      v: 1,
    };
    return { ...partial<WeekGoals>(all, 0.6), week, patterns, v: 1 };
  }

  /** Vergangene, laufende und lange Pausen; oft beide Richtungen von Push oder Pull (E-286). */
  function randomPauses(today: string): Pause[] {
    const range = () => ({ from: addDays(today, -int(0, 40)), ...(chance(0.7) ? { until: addDays(today, int(-10, 20)) } : {}) });
    const both = pick([[], ['pushH', 'pushV'], ['pullH', 'pullV']] as const);
    return [
      ...[...new Set([...both, ...some(PATTERNS, 0.1)])].map((id) => ({ kind: 'pattern' as const, id, ...range() })),
      ...some(EXERCISES, 0.03).map(({ id }) => ({ kind: 'exercise' as const, id, ...range() })),
    ].filter((p) => !p.until || p.until >= p.from);
  }

  /** Oft rund um Jahreswechsel, Schalttag und Zeitumstellung: Dort fallen Fehler beim Rechnen mit Tagen auf. */
  const randomDay = (): string =>
    chance(0.4)
      ? addDays(pick(['2026-12-31', '2027-03-28', '2027-10-31', '2028-02-29', '2032-12-31']), int(-9, 9))
      : addDays('2026-01-01', int(0, 2500));

  function randomLife(): Life {
    const today = randomDay();
    const date = addDays(today, pick([0, 0, 0, 7, 14, 40, -7]));
    const mine = some(own, pick([0, 0.02, 0.1, 0.5]));
    const known = some(catalog, pick([0, 0.1, 1, 1]));
    const sourced = [
      ...mine.map((workout) => ({ workout, source: 'own' as const })),
      ...known.map(({ workout, group }) => ({ workout, source: group })),
    ];
    // Im Verlauf steht auch, was es in der Bibliothek nicht mehr gibt.
    const workouts = [...sourced.map((x) => x.workout), ...some(own, 0.05), pick(own)];
    const plans = Array.from({ length: pick([0, 0, 2, 6]) }, () =>
      planWorkout(pick(workouts), addDays(pick([today, date]), int(-9, 13)), newId(), int(0, 1e6)),
    );
    const span = pick([7, 30, 120]);
    const history = [
      ...Array.from({ length: pick([0, 0, 2, 10, 30]) }, () => randomEntry(addDays(today, -int(0, span)), workouts)),
      ...some(plans, 0.2)
        .filter((p) => p.date <= today)
        .map((p) => ({ ...randomEntry(p.date, [p.workout]), planId: p.id })),
    ];
    const weeks = [-7, 0, 7].map((d) => addDays(weekStart(date), d));
    const place = pick([undefined, undefined, ...PLACES]);
    return {
      today,
      date,
      items: describeWorkouts(shuffled(sourced), EXERCISES),
      places: some(PLACES, 0.6),
      ...(place ? { place } : {}),
      plans: shuffled(plans),
      history: shuffled(history),
      goals: some(weeks, 0.7).map(randomGoals),
      settings: {
        suggestMode: pick(SUGGEST_MODES),
        suggestDays: chance(0.6) ? WEEKDAYS : some(WEEKDAYS, 0.5),
        suggestMinutes: chance(0.6) ? 0 : pick(MAX_MINUTES_CHOICES),
      },
      pauses: chance(0.5) ? randomPauses(today) : [],
    };
  }

  /** Wie in der App verdrahtet (`app/suggest.svelte.ts`, `app/progress.svelte.ts`). */
  function sourcesOf(life: Life): { readonly src: SuggestSources; readonly wish: Wish } {
    const { today, date, items, places, plans, history, goals, settings, pauses } = life;
    const guess = easyRpeGuess(history);
    const easy = (w: Workout) =>
      easySecs(linkExercises(w, EXERCISES), byId(EXERCISES)).map(({ module, sec }) => ({ ms: sec * 1000, rpe: guess(w, module) }));
    const aims = (w: string) =>
      aimsOf(
        w,
        goals.find((g) => g.week === w),
        pauses,
      );
    const volume = { plans, history, seconds, rpe: rpeGuess(history), easy, today, goals: aims };
    const pool = fitting(items, settings.suggestMinutes, pausesFor(date, today, pauses), places);
    return { src: { ...volume, count, pool }, wish: wishFor(date, settings, volume) };
  }

  return { int, chance, pick, shuffled, count, seconds, randomLife, sourcesOf };
}
