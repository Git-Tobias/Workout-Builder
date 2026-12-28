// Workout-Bibliothek (Doku 15 „Workout-Bibliothek“, E-064, E-141): eigene Workouts, Beispiele und der
// Startbestand in einer Liste, mit Suche und Filtern. Rein, damit es ohne Browser testbar ist.
import { feasibleAt, type Gaps, gapsAt, type Location, type Need } from '../equipment/location';
import { type BodyFocus, byId, type Exercise, type Pattern, type PatternFamily } from '../library/exercise';
import { norm, searchWords } from '../library/filter';
import { allTags, type EquipFilter, equipTagOf, fitsFocus, hasTags, mainFocusOf, NO_TAGS, type TagFilter } from '../library/tags';
import type { Module, Workout } from '../timer/model';
import { type Lib, patternsIn, workoutFamilies, workoutSec } from './balance';
import { type Category, categoriesOf, goesWithNothing, type TimerFilter, timersOf } from './category';
import { entryNeeds, linkExercises, mainModules, withLibrary } from './edit';
import type { HistoryEntry } from './history';
import { START_GROUPS } from './start-workouts';

/** Mitgelieferte Sammlungen; sie lassen sich ausblenden, nie löschen (E-274). */
export const FIXED_SOURCES = ['sample', ...START_GROUPS] as const;
export type FixedSource = (typeof FIXED_SOURCES)[number];

/** Herkunft, zugleich die Abschnitte der Liste in dieser Reihenfolge. */
export const WORKOUT_SOURCES = ['own', ...FIXED_SOURCES] as const;
export type WorkoutSource = (typeof WORKOUT_SOURCES)[number];

/** Andere Reihenfolge der Liste (FA-97, E-258): lange nicht gemacht oder am besten bewertet zuerst. */
export const ORDERS = ['longAgo', 'best'] as const;
export type Order = (typeof ORDERS)[number];

/** Ein Workout mit seiner Herkunft, so wie die Liste es bekommt. */
export interface SourcedWorkout {
  readonly workout: Workout;
  readonly source: WorkoutSource;
  /** Kennungen der eigenen Sammlungen, in denen es steht (E-273). */
  readonly collections?: readonly string[];
}

export interface LibraryWorkout extends SourcedWorkout {
  readonly sec: number;
  /** Muster nach Menge sortiert, das häufigste zuerst. */
  readonly families: readonly PatternFamily[];
  /** Dieselben mit Richtung (E-283). */
  readonly patterns: readonly Pattern[];
  /** Hauptfokus und Equipment seiner Übungen (E-169, E-193); „none“ nur, wenn das ganze Workout ohne geht (E-244). */
  readonly focus: readonly BodyFocus[];
  readonly equip: readonly EquipFilter[];
  readonly categories: readonly Category[];
  readonly timers: readonly TimerFilter[];
  /** Kleingeschriebene Namen von Workout und Übungen für die Suche, auch die weiteren („HSPU“, B-191). */
  readonly words: readonly string[];
  /** Alle Übungen des Workouts, auch in Warm-up, Cool-down und als Einschub. */
  readonly exercises: readonly Exercise[];
  /** Übungen mit Equipment: Art und Wahl je Ort (Ort-Chip, E-151, E-154). */
  readonly needs: readonly Need[];
}

/** Tags: ALLE gewählten müssen in Übungen des Workouts vorkommen (z. B. Hinge + Push, E-058, E-169); Full zählt als Upper + Lower (E-195). */
export interface WorkoutFilter extends TagFilter {
  readonly query: string;
  /** Mitgelieferte Sammlungen und Kennungen eigener: Eine davon reicht (E-273); leer = alle. */
  readonly sources: readonly string[];
  /** Höchstens so viele Minuten (E-244); fehlt = egal. */
  readonly minutes?: number | undefined;
  readonly category?: Category | undefined;
  readonly timer?: TimerFilter | undefined;
  readonly order?: Order | undefined;
  /** Nur am Ort machbare Workouts (E-151); fehlt = alle Orte. */
  readonly place?: Location | undefined;
}

export const NO_WORKOUT_FILTER: WorkoutFilter = { query: '', sources: [], ...NO_TAGS };

export const isFilteredWorkouts = (f: WorkoutFilter): boolean =>
  searchWords(f.query).length > 0 || f.sources.length > 0 || !!(f.minutes || f.category || f.timer || f.order || f.place) || hasTags(f);

/** Kurz genug, gerechnet mit der Zahl, die in der Zeile steht: „≈ 20 min“ passt in 20 Minuten (B-192). */
export const fitsMinutes = (sec: number, minutes: number): boolean => Math.round(sec / 60) <= minutes;

/** Wie im Briefing, mit dem heutigen Stand von Steckbrief und Körpergewicht `bw` (P-29, B-196), aber ohne Ort. */
export function describeWorkout(
  workout: Workout,
  exercises: readonly Exercise[],
  bw?: number,
  lib: Lib = byId(exercises),
): Omit<LibraryWorkout, 'source' | 'collections'> {
  const linked = withLibrary(workout, exercises, undefined, () => undefined, bw);
  const usedIn = (modules: readonly Module[]) => modules.flatMap((m) => m.entries.flatMap((e) => lib.get(e.exerciseId ?? '') ?? []));
  const used = usedIn(linked.modules);
  const names = [
    workout.name,
    ...linked.modules.flatMap((m) => [m.title ?? '', ...m.entries.map((e) => e.name)]),
    ...used.flatMap((e) => e.aliases ?? []),
  ];
  return {
    workout,
    sec: workoutSec(linked, lib),
    families: workoutFamilies(linked, lib),
    patterns: patternsIn(linked, lib),
    focus: [...new Set(usedIn(mainModules(linked)).flatMap((e) => mainFocusOf(e) ?? []))],
    equip: [...(goesWithNothing(linked, lib) ? (['none'] as const) : []), ...new Set(used.map(equipTagOf))],
    categories: categoriesOf(linked, lib),
    timers: timersOf(linked),
    words: [...new Set(names.map(norm))].filter(Boolean),
    exercises: used,
    needs: entryNeeds(linked, lib),
  };
}
/** Wonach man ein gemachtes Workout findet (E-302): Name, Titel, Übungen von damals und unter heutigem Namen, Wörter der Notiz. */
export function historyWords(e: Pick<HistoryEntry, 'workout' | 'review'>, lib: Lib): string[] {
  const entries = e.workout.modules.flatMap((m) => m.entries);
  const today = entries.flatMap((x) => lib.get(x.exerciseId ?? '') ?? []);
  const names = [
    e.workout.name,
    ...e.workout.modules.map((m) => m.title ?? ''),
    ...entries.map((x) => x.name),
    ...today.flatMap((x) => [x.name, ...(x.aliases ?? [])]),
  ];
  // Die Notiz wortweise: Am Stück gelesen fände „eran“ auch „ruhiger anfangen“.
  return [...new Set([...names.map(norm), ...searchWords(e.review?.note ?? '')])].filter(Boolean);
}

export const describeWorkouts = (list: readonly SourcedWorkout[], exercises: readonly Exercise[], bw?: number): LibraryWorkout[] =>
  list.map((x) => ({ ...describeWorkout(x.workout, exercises, bw), ...x }));

/** Alle Workouts mit dieser Übung, Reihenfolge bleibt (Steckbrief „In Workouts“, E-182). */
export function workoutsWith(list: readonly SourcedWorkout[], exercises: readonly Exercise[], exerciseId: string): SourcedWorkout[] {
  return list.filter((x) => linkExercises(x.workout, exercises).modules.some((m) => m.entries.some((e) => e.exerciseId === exerciseId)));
}

export const hasWords = (words: readonly string[], search: readonly string[]): boolean =>
  search.every((p) => words.some((w) => w.includes(p)));

/** Jedes Suchwort muss im Namen, einem Modultitel oder einer Übung stehen: „fran thruster“, „pullup“, „hspu“. */
export function matchesWorkout(w: LibraryWorkout, f: WorkoutFilter, search = searchWords(f.query)): boolean {
  if (f.sources.length && !f.sources.some((s) => s === w.source || w.collections?.includes(s))) return false;
  // Ohne Übungen und Zeit (leerer Entwurf) ist die Dauer unbekannt.
  if (f.minutes && !(w.sec > 0 && fitsMinutes(w.sec, f.minutes))) return false;
  if ((f.category && !w.categories.includes(f.category)) || (f.timer && !w.timers.includes(f.timer))) return false;
  if (!allTags(f.families, w.families) || !allTags(f.directions, w.patterns)) return false;
  if (!fitsFocus(f.focus, w.focus) || !allTags(f.equip, w.equip)) return false;
  if (f.place && !feasibleAt(w.needs, f.place)) return false;
  return hasWords(w.words, search);
}

/**
 * Mit Ort-Chip (E-063, E-166): Treffer ohne Ort gefiltert, dann geteilt in machbare und nicht machbare mit Grund; die
 * Reihenfolge bleibt in beiden Teilen.
 */
export function splitAtPlace(
  list: readonly LibraryWorkout[],
  loc: Location,
): { ok: LibraryWorkout[]; not: { item: LibraryWorkout; gaps: Gaps }[] } {
  const ok: LibraryWorkout[] = [];
  const not: { item: LibraryWorkout; gaps: Gaps }[] = [];
  for (const item of list) {
    const gaps = gapsAt(item.needs, loc);
    if (gaps.missing.length || gaps.rules.length) not.push({ item, gaps });
    else ok.push(item);
  }
  return { ok, not };
}

/** Reihenfolge bleibt (eigene zuerst, dann Beispiele und Startbestand), damit die Liste nicht springt. */
export function filterWorkouts(all: readonly LibraryWorkout[], f: WorkoutFilter): LibraryWorkout[] {
  const search = searchWords(f.query);
  return all.filter((w) => matchesWorkout(w, f, search));
}

/** Nach jedem Datum. */
const NEVER = '~';

/** Ordnet um, ohne etwas auszublenden: Was dafür keinen Wert hat, steht am Ende in der bisherigen Reihenfolge (E-258). */
export function sortWorkouts(
  list: readonly LibraryWorkout[],
  order: Order,
  lastTime: (id: string) => { readonly date: string; readonly stars?: number } | undefined,
): LibraryWorkout[] {
  const rank = new Map(list.map((w) => [w, lastTime(w.workout.id)]));
  const stars = (w: LibraryWorkout) => (order === 'best' && rank.get(w)?.stars) || 0;
  const days = (w: LibraryWorkout) => rank.get(w)?.date ?? NEVER;
  return list.toSorted((a, b) => stars(b) - stars(a) || (days(a) < days(b) ? -1 : days(a) > days(b) ? 1 : 0));
}
