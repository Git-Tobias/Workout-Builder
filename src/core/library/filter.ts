// Suche und Filter der Übungsliste (FA-31, E-064). Rein und ohne Browser, damit sie testbar ist.
import { hasGear, type Location } from '../equipment/location';
import { type Exercise, familyOf, patternsOf } from './exercise';
import { allTags, equipTagOf, fitsFocus, focusOf, NO_TAGS, type TagFilter } from './tags';

export interface ExerciseFilter extends TagFilter {
  readonly query: string;
  /** Nur Übungen ohne Equipment oder mit passendem Equipment am Ort (E-151); fehlt = alle Orte. */
  readonly place?: Location | undefined;
}

export const NO_FILTER: ExerciseFilter = { query: '', ...NO_TAGS };

/** Groß-/Kleinschreibung, Bindestriche und Leerzeichen zählen nicht: „pullup“ findet „Pull-up“. */
export const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9äöüß]+/g, '');

export function matches(e: Exercise, f: ExerciseFilter): boolean {
  if (f.place && !hasGear(f.place, e)) return false;
  if (!allTags(f.families, patternsOf(e).map(familyOf)) || !fitsFocus(f.focus, focusOf(e))) return false;
  // Jede Übung hat genau einen Equipment-Tag, darum reicht hier einer der gewählten (E-193).
  if (f.equip.length && !f.equip.includes(equipTagOf(e))) return false;
  const q = norm(f.query);
  if (!q) return true;
  return [e.name, ...(e.aliases ?? [])].some((n) => norm(n).includes(q));
}

/** Treffer nach Name sortiert; Namen, die mit der Suche beginnen, zuerst. */
export function filterExercises(all: readonly Exercise[], f: ExerciseFilter): Exercise[] {
  const q = norm(f.query);
  const starts = (e: Exercise) => (q && norm(e.name).startsWith(q) ? 0 : 1);
  return all.filter((e) => matches(e, f)).sort((a, b) => starts(a) - starts(b) || a.name.localeCompare(b.name, 'en'));
}
