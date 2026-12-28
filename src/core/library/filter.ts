// Suche und Filter der Übungsliste (FA-31, E-064). Rein und ohne Browser, damit sie testbar ist.
import { hasGear, type Location } from '../equipment/location';
import { countedPatterns, type Exercise, familyOf } from './exercise';
import {
  allTags,
  type CategoryFilter,
  equipTagOf,
  fitsCategories,
  fitsDirections,
  fitsFocus,
  focusOf,
  hasTags,
  NO_TAGS,
  needsNothing,
  type TagFilter,
} from './tags';

export interface ExerciseFilter extends TagFilter {
  readonly query: string;
  /** Nur „Meine Übungen“ (E-279). */
  readonly mine: boolean;
  /** Kategorien (E-278), alle müssen passen. */
  readonly categories: readonly CategoryFilter[];
  /** Nur Übungen ohne Equipment oder mit passendem Equipment am Ort (E-151); fehlt = alle Orte. */
  readonly place?: Location | undefined;
}

export const NO_FILTER: ExerciseFilter = { query: '', mine: false, categories: [], ...NO_TAGS };

/** Groß-/Kleinschreibung, Bindestriche und Leerzeichen zählen nicht: „pullup“ findet „Pull-up“. */
export const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9äöüß]+/g, '');

/** Suchwörter; Satzzeichen und Leerzeichen allein sind keine Suche (B-191). */
export const searchWords = (query: string): string[] => query.split(/\s+/).map(norm).filter(Boolean);

export const isFiltered = (f: ExerciseFilter): boolean =>
  searchWords(f.query).length > 0 || hasTags(f) || f.categories.length > 0 || f.mine || !!f.place;

const namesOf = (e: Exercise): string[] => [e.name, ...(e.aliases ?? [])].map(norm);

/** Jedes Suchwort steht in einem der Namen, egal in welcher Reihenfolge, wie bei den Workouts: „swing kb“ (B-191). */
export function matches(e: Exercise, f: ExerciseFilter, words = searchWords(f.query)): boolean {
  if (f.mine && !e.mine) return false;
  if (f.place && !hasGear(f.place, e)) return false;
  if (!allTags(f.families, e.patterns.map(familyOf)) || !fitsFocus(f.focus, focusOf(e))) return false;
  if (!fitsCategories(f.categories, e)) return false;
  if (!fitsDirections(f.directions, countedPatterns(e))) return false;
  // Jede Übung hat genau einen Equipment-Tag, darum reicht hier eines der gewählten (E-193).
  if (f.equip.length && !f.equip.some((t) => (t === 'none' ? needsNothing(e) : t === equipTagOf(e)))) return false;
  if (!words.length) return true;
  const names = namesOf(e);
  return words.every((w) => names.some((n) => n.includes(w)));
}

/** Treffer nach Name sortiert, „Meine Übungen“ vorn (E-279); bei einer Suche je zuerst Namen, die mit der Suche beginnen, dann die mit der Suche am Stück („l sit“ vor Wall Sit). */
export function filterExercises(all: readonly Exercise[], f: ExerciseFilter): Exercise[] {
  const words = searchWords(f.query);
  const q = words.join('');
  const rank = (e: Exercise) => {
    if (!q || norm(e.name).startsWith(q)) return 0;
    return namesOf(e).some((n) => n.includes(q)) ? 1 : 2;
  };
  return all
    .filter((e) => matches(e, f, words))
    .map((e) => ({ e, own: e.mine ? 0 : 1, r: rank(e) }))
    .sort((a, b) => a.own - b.own || a.r - b.r || a.e.name.localeCompare(b.e.name, 'en'))
    .map((x) => x.e);
}
