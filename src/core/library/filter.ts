// Suche und Filter der Übungsliste (FA-31, E-058, E-064). Rein und ohne Browser, damit sie testbar ist.
import { hasGear, type Location } from '../equipment/location';
import { type Exercise, familyOf, patternsOf } from './exercise';
import { anyTag, equipTagOf, focusOf, NO_TAGS, type TagFilter } from './tags';

export interface ExerciseFilter extends TagFilter {
  readonly query: string;
  /** Nur „Meine Übungen“ (E-058). */
  readonly mine: boolean;
  /** Nur Übungen ohne Equipment oder mit passendem Equipment am Ort (E-151); fehlt = alle Orte. */
  readonly place?: Location | undefined;
}

export const NO_FILTER: ExerciseFilter = { query: '', mine: false, ...NO_TAGS };

/** Groß-/Kleinschreibung, Bindestriche und Leerzeichen zählen nicht: „pullup“ findet „Pull-up“. */
export const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9äöüß]+/g, '');

export function matches(e: Exercise, f: ExerciseFilter): boolean {
  if (f.mine && !e.mine) return false;
  if (f.place && !hasGear(f.place, e)) return false;
  if (!anyTag(f.families, patternsOf(e).map(familyOf))) return false;
  if (!anyTag(f.focus, [focusOf(e)]) || !anyTag(f.equip, [equipTagOf(e)])) return false;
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
