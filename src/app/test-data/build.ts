// Testdaten (E-241): macht aus `content.ts` die Einträge, wie die App sie selbst anlegen würde: Workouts über „Als Text“, Ergebnisse
// über den Timer, Pläne als Kopie. Wird erst beim Laden im Profil geholt, der Alltag kennt diese Datei nicht.
import { TEST_ID } from '../../adapters/test-data';
import { addDays, weekdayIndex, weekStart } from '../../core/calendar/dates';
import type { WeekGoals } from '../../core/calendar/goals';
import { builtinGear, builtinId, newPlace, newSet } from '../../core/equipment/catalog';
import type { Bodyweight, Builtin, Load, Location } from '../../core/equipment/location';
import { byId, type Exercise, hasWeights, takesMaxReps } from '../../core/library/exercise';
import { withRecord } from '../../core/library/past';
import { startWeights } from '../../core/rules/nuzzo';
import { buildPlan, replay, type TimerEvent, type TimerView } from '../../core/timer/engine';
import type { Entry, Module, Workout } from '../../core/timer/model';
import { estimatedRounds, moduleSec } from '../../core/workout/balance';
import { startTotals, totalOf } from '../../core/workout/body';
import type { Collection } from '../../core/workout/collection';
import { newWorkout, rpeLoad, withLibrary } from '../../core/workout/edit';
import { type HistoryEntry, recordOf } from '../../core/workout/history';
import { loggedFree, loggedResults, loggedWorkout } from '../../core/workout/logged';
import { type PlannedWorkout, planWorkout } from '../../core/workout/plan';
import { guessesOf, type Review, rateItems } from '../../core/workout/review';
import { type SavedModule, toSaved } from '../../core/workout/saved-module';
import type { StoredWorkout } from '../../core/workout/schema';
import { parseWorkoutText } from '../../core/workout/text';
import { adjustKey } from '../../core/workout/used-load';
import { equipLabelAt } from '../../i18n/de';
import { CATALOG_WORKOUTS } from '../catalog';
import { prepared } from '../prepared';
import {
  AHEAD,
  BARBELL_1RM,
  BODY_1RM,
  BODY_EARLIER,
  BODY_MAX_REPS,
  BODYWEIGHTS,
  COLLECTIONS,
  type FreeRun,
  GOALS,
  MISSED,
  MODULES,
  OLD_1RM,
  PAST,
  PAST_1RM,
  PLACES,
  type PlaceKey,
  type PlaceSpec,
  type Run,
  type Source,
  THIS_WEEK,
  WEIGHTS,
  WORKOUTS,
  type WorkoutKey,
  type WorkoutSpec,
} from './content';

export interface TestDataInput {
  readonly today: string;
  /** Übungen der Bibliothek, wie sie jetzt sind. */
  readonly exercises: readonly Exercise[];
  /** Körpergewicht im Profil; ohne eines gilt das aus den Testdaten. */
  readonly bodyweight: number | undefined;
  readonly holdPrepSec: number;
}

export interface TestData {
  readonly locations: readonly Location[];
  /** Übungen, die Gewichte bekommen haben; wer schon eines hatte, fehlt hier. */
  readonly exercises: readonly Exercise[];
  readonly bodyweights: readonly Bodyweight[];
  readonly workouts: readonly StoredWorkout[];
  readonly history: readonly HistoryEntry[];
  readonly plans: readonly PlannedWorkout[];
  readonly goals: readonly WeekGoals[];
  readonly collections: readonly Collection[];
  readonly modules: readonly SavedModule[];
}

const id = (kind: string, key: string | number) => `${TEST_ID}${kind}-${key}`;
const placeId = (key: PlaceKey) => id('ort', key);

const pieces = (list: readonly (readonly [kg: number, count: number])[] = []) => list.map(([kg, count]) => ({ kg, count }));
const BANDS = [
  { kg: 5, count: 1, color: 'yellow' },
  { kg: 15, count: 1, color: 'red' },
  { kg: 25, count: 1, color: 'black' },
] as const;

function place(key: PlaceKey): Location {
  const { name, gear, items = {}, plates, rule }: PlaceSpec = PLACES[key];
  const filled = (b: Builtin): Load => {
    const { load } = builtinGear(b);
    if (load.kind === 'fixed') return { ...load, items: pieces(items[b]) };
    if (load.kind === 'bands') return { ...load, items: [...BANDS] };
    if (load.kind !== 'stack') return load;
    // Der Gürtel zählt hier nicht mit, dann passen glatte Zusatzgewichte.
    return b === 'dipBelt' ? { ...load, base: 0 } : { ...load, ...(items[b] ? { own: pieces(items[b]) } : {}) };
  };
  return {
    ...newPlace(placeId(key), name),
    sets: plates ? [{ ...newSet(id('satz', key)), items: pieces(plates) }] : [],
    gear: gear.map((b) => ({ ...builtinGear(b), load: filled(b) })),
    rules: rule ? [rule.map(builtinId)] : [],
  };
}

/** Übung mit Arbeitsgewichten und 1RM; undefined, wenn sie schon eigene hat oder hier keine bekommt. */
function weighted(ex: Exercise, date: string, bw: number): Exercise | undefined {
  if (ex.weights || ex.oneRm || ex.bwTotals || ex.bwOneRm || ex.maxReps) return undefined;
  if (ex.pastOneRm || ex.pastBwOneRm || ex.pastMaxReps) return undefined;
  const max = BARBELL_1RM[ex.id];
  if (max && hasWeights(ex)) {
    const before = PAST_1RM.reduce((x, [weeks, less]) => withRecord(x, 'oneRm', max - less, addDays(date, -7 * weeks)), ex);
    return { ...withRecord(before, 'oneRm', max, date), weights: startWeights(max) };
  }
  const kg = WEIGHTS[ex.id];
  if (kg && hasWeights(ex)) return { ...ex, weights: { heavy: kg[0], moderate: kg[1], light: kg[2], volume: kg[3] } };
  const total = BODY_1RM[ex.id] === undefined || hasWeights(ex) ? undefined : totalOf(ex, BODY_1RM[ex.id] ?? 0, bw);
  const reps = takesMaxReps(ex) ? BODY_MAX_REPS[ex.id] : undefined;
  const earlier = addDays(date, -7 * BODY_EARLIER.weeks);
  if (total === undefined && reps === undefined) return undefined;
  const counted =
    reps === undefined ? ex : withRecord(withRecord(ex, 'maxReps', Math.max(1, reps - BODY_EARLIER.reps), earlier), 'maxReps', reps, date);
  if (total === undefined) return counted;
  const bwTotals = startTotals(ex, total, bw);
  const lifted = withRecord(withRecord(counted, 'bwOneRm', total - BODY_EARLIER.kg, earlier), 'bwOneRm', total, date);
  return { ...lifted, ...(bwTotals ? { bwTotals } : {}) };
}

/** Sekunden je Runde nach der Schätzung der App; mit Schema dauern große Stufen länger. */
function roundSec(w: Workout, i: number, lib: ReadonlyMap<string, Exercise>): (round: number) => number {
  const m = w.modules[i] as Module;
  if (m.format.kind !== 'forTime') {
    // Ein AMRAP in der Restzeit bekommt etwa so viel Zeit, wie die Schätzung ihm gibt.
    const one = m.format.kind === 'amrap' ? m.format.durationSec / Math.max(0.5, estimatedRounds(w, i, lib) ?? 1) : 75;
    return () => one;
  }
  const { capSec: _, roundRestSec: _rest, ...format } = m.format;
  const total = moduleSec({ ...m, format }, lib) ?? 60;
  const steps = m.schema ?? Array.from({ length: m.format.rounds }, () => 1);
  const sum = steps.reduce((a, b) => a + b, 0);
  return (round) => (total * (steps[round - 1] ?? 1)) / sum;
}

/** Einmal durch den Timer: Runden werden getippt, sobald sie nach Schätzung und Tempo um sind; alles andere läuft von selbst. */
function played(w: Workout, { pace = 1, stop }: Run, lib: ReadonlyMap<string, Exercise>): TimerView {
  const plan = buildPlan(w, 0);
  const events: TimerEvent[] = [{ type: 'start', at: 0 }];
  let now = 0;
  const pass = (sec: number) => (now += Math.max(1000, Math.round(sec) * 1000));
  for (let view = replay(w, plan, events, now); view.status !== 'done'; view = replay(w, plan, events, now)) {
    const seg = view.segment;
    const format = w.modules[seg?.moduleIndex ?? 0]?.format;
    const end = stop && format?.kind === 'amrap' ? format.durationSec * 1000 * stop : Number.POSITIVE_INFINITY;
    if (now >= end) {
      events.push({ type: 'finish', at: now });
      continue;
    }
    const taps = seg?.kind === 'work' && (format?.kind === 'forTime' || format?.kind === 'amrap' || format?.kind === 'amrapUntilCap');
    if (!seg || !taps) {
      pass((view.segmentRemainingMs ?? 1000) / 1000);
      continue;
    }
    const round = seg.durationMs === undefined && format.kind === 'forTime' ? seg.round : view.amrapRounds + 1;
    // Gegen Ende wird man langsamer.
    const sec = roundSec(w, seg.moduleIndex, lib)(round) * pace * (0.94 + 0.03 * round);
    const left = view.segmentRemainingMs ?? view.capRemainingMs ?? Number.POSITIVE_INFINITY;
    if (sec * 1000 >= Math.min(left, end - now)) {
      pass(Math.min(left, end - now) / 1000);
      continue;
    }
    pass(sec);
    events.push({ type: 'round', at: now });
  }
  return replay(w, plan, events, now);
}

const entryIn = (w: Workout, exerciseId: string): { readonly key: string; readonly entry: Entry } | undefined =>
  w.modules.flatMap((m, i) =>
    m.entries.filter((e) => e.exerciseId === exerciseId).map((entry) => ({ key: adjustKey(i, entry.id), entry })),
  )[0];

/** Bewertung samt RPE je Übung und Korrekturen, wie „Danach“ sie speichert. */
function reviewOf(
  run: Run,
  w: Workout,
  results: HistoryEntry['results'],
  lib: ReadonlyMap<string, Exercise>,
  bw: number,
): Review | undefined {
  if (!run.review) return undefined;
  const items = rateItems(w, results, lib, bw);
  const felt = run.felt ?? [];
  const rpe = Object.fromEntries(
    items.flatMap((it, i) => (felt[i] === undefined ? [] : [[it.key, Math.min(10, Math.max(5, it.targetRpe + felt[i]))]])),
  );
  const main = w.modules.findLastIndex((m) => m.format.kind === 'amrap' || m.format.kind === 'amrapUntilCap');
  const adjusted = run.adjust && entryIn(w, run.adjust[0]);
  const used = run.used && entryIn(w, run.used[0]);
  const guesses = guessesOf(w, lib);
  return {
    ...run.review,
    rpe,
    extraReps: main >= 0 && run.extra ? { [String(main)]: run.extra } : {},
    ...(adjusted ? { adjust: { [adjusted.key]: run.adjust?.[1] ?? 0 } } : {}),
    ...(used ? { loads: { [used.key]: { kg: run.used?.[1] ?? 0 } } } : {}),
    ...(Object.keys(guesses).length ? { guesses } : {}),
    ...(items.length ? { targets: Object.fromEntries(items.map((it) => [it.key, it.targetRpe])) } : {}),
  };
}

export function testData({ today, exercises, bodyweight, holdPrepSec }: TestDataInput): TestData {
  const monday = weekStart(today);
  const day = (week: number, weekday: number) => addDays(monday, 7 * week + weekday);
  const at = (date: string, time = '18:30') => new Date(`${date}T${time}`).getTime();
  const bw = bodyweight ?? BODYWEIGHTS.at(-1)?.[1] ?? 80;

  const withWeights = exercises.flatMap((ex) => weighted(ex, day(ex.id === OLD_1RM ? -16 : -6, 0), bw) ?? []);
  const lib = new Map([...byId(exercises), ...byId(withWeights)]);
  const all = [...lib.values()];
  const locations = (Object.keys(PLACES) as PlaceKey[]).map(place);
  const placeOf = (w: Workout) => locations.find((l) => l.id === w.place);

  const read = (text: string, key: string, location?: Location) => {
    let ids = 0;
    const equipLabel = (ex: Exercise, load?: Entry['load']) => equipLabelAt(ex, location, load);
    return parseWorkoutText(text, { exercises: all, location, bodyweight: bw, equipLabel, newId: () => `${key}-${++ids}` });
  };

  const workouts = (Object.keys(WORKOUTS) as WorkoutKey[]).map((key, n): StoredWorkout => {
    const spec: WorkoutSpec = WORKOUTS[key];
    const loc = locations.find((l) => spec.place && l.id === placeId(spec.place));
    const text = read(spec.text, key, loc);
    const byRpe = (e: Entry, m: Module): Entry => {
      const ex = lib.get(e.exerciseId ?? '');
      return spec.byRpe && ex && e.rpe !== undefined ? { ...e, load: rpeLoad(ex, e, m, loc, bw) } : e;
    };
    const noted = (e: Entry): Entry => {
      const note = spec.notes?.[e.name];
      return note ? { ...e, note } : e;
    };
    return {
      ...newWorkout(id('w', key), '', at(addDays(today, -1)) - n * 3_600_000),
      name: text.name ?? '',
      ...(spec.description ? { description: spec.description } : {}),
      modules: text.modules.map((m, i) => ({
        ...m,
        entries: m.entries.map((e) => noted(byRpe(e, m))),
        transition: spec.transitions?.[i] ?? m.transition,
      })),
      ...(loc ? { place: loc.id } : {}),
      status: spec.draft ? 'draft' : 'saved',
    };
  });

  const sources = new Map<string, Workout>([
    ...CATALOG_WORKOUTS.map((w) => [w.id, w] as const),
    ...workouts.map((w) => [w.id.replace(id('w', ''), ''), w] as const),
  ]);
  const sourceOf = (key: Source): Workout => {
    const w = sources.get(key);
    if (!w) throw new Error(`Testdaten: ${key} fehlt`);
    return w;
  };

  const history: HistoryEntry[] = [];
  const plans: PlannedWorkout[] = [];
  const plan = (source: Source, date: string): string => {
    const planId = id('plan', plans.length + 1);
    plans.push(planWorkout(sourceOf(source), date, planId, at(addDays(monday, -7))));
    return planId;
  };

  function record(date: string, run: Run | FreeRun): void {
    const entryId = id('mal', history.length + 1);
    if ('free' in run) {
      const { free, patterns, minutes, review } = run;
      const base = { id: entryId, date, endedAt: at(date, '12:00'), minutes, review: { ...review, rpe: {}, extraReps: {} } };
      history.push(loggedFree(base, free, patterns));
      return;
    }
    const planId = run.planned && plan(run.source, date);
    const source = sourceOf(run.source);
    const now = prepared(withLibrary(source, all, placeOf(source), equipLabelAt, bw), holdPrepSec, lib);
    const was = run.was;
    const then = !was
      ? now
      : {
          ...now,
          modules: now.modules.map((m) => ({
            ...m,
            entries: m.entries.map((e) => (e.exerciseId === was[0] ? { ...e, load: { ...e.load, kg: was[1] } } : e)),
          })),
        };
    if (run.minutes !== undefined) {
      const results = loggedResults(then, lib);
      const review = reviewOf(run, then, results, lib, bw);
      if (review)
        history.push(loggedWorkout({ id: entryId, date, endedAt: at(date, '12:00'), minutes: run.minutes, review }, then, results, planId));
      return;
    }
    const view = played(then, run, lib);
    const second = history.some((e) => e.date === date);
    const entry = recordOf(
      then,
      view,
      entryId,
      at(date, second ? '19:30' : '18:30'),
      date,
      planId,
      reviewOf(run, then, view.results, lib, bw),
    );
    if (entry) history.push(entry);
  }

  for (const [week, weekday, run] of PAST) record(day(week, weekday), run);
  const [lastWeekday, lastWeek, thisWeek] = MISSED;
  plan(lastWeek, day(-1, lastWeekday));
  for (const [weekday, run] of THIS_WEEK.filter(([d]) => d < weekdayIndex(today))) {
    if (run === 'missed') plan(thisWeek, day(0, weekday));
    else record(day(0, weekday), run);
  }
  for (const [days, source] of AHEAD) plan(source, addDays(today, days));

  return {
    locations,
    exercises: withWeights,
    bodyweights: BODYWEIGHTS.map(([ago, kg]) => ({ date: addDays(today, -ago), kg })),
    workouts,
    history,
    plans,
    goals: GOALS.map(([week, g]) => ({ ...g, week: day(week, 0), v: 1 })),
    collections: COLLECTIONS.map(([name, sources], i) => ({
      id: id('sammlung', i + 1),
      name,
      workouts: sources.map((s) => sourceOf(s).id),
      v: 1,
    })),
    modules: MODULES.flatMap(([name, text], i) => read(text, `modul-${i + 1}`).modules.map((m) => toSaved(id('modul', i + 1), m, name))),
  };
}
