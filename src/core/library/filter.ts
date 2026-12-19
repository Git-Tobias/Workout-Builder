// Suche und Filter der Übungsliste (FA-31, E-058, E-064). Rein und ohne Browser, damit sie testbar ist.
import { hasGear, type Location } from '../equipment/location';
import { type Exercise, familyOf, type PatternFamily, patternsOf } from './exercise';

export interface ExerciseFilter {
  readonly query: string;
  /** Nur „Meine Übungen“ (E-058). */
  readonly mine: boolean;
  /** Mindestens eines dieser Muster, Haupt- oder Nebenmuster; leer = alle. */
  readonly families: readonly PatternFamily[];
  /** Nur Übungen ohne Equipment oder mit passendem Equipment am Ort (E-151); fehlt = alle Orte. */
  readonly place?: Location | undefined;
}

export const NO_FILTER: ExerciseFilter = { query: '', mine: false, families: [] };

/** Groß-/Kleinschreibung, Bindestriche und Leerzeichen zählen nicht: „pullup“ findet „Pull-up“. */
export const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9äöüß]+/g, '');

export function matches(e: Exercise, f: ExerciseFilter): boolean {
  if (f.mine && !e.mine) return false;
  if (f.place && !hasGear(f.place, e.equipment)) return false;
  if (f.families.length > 0) {
    const fam = patternsOf(e).map(familyOf);
    if (!f.families.some((x) => fam.includes(x))) return false;
  }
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
