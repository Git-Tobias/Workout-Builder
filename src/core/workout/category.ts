// Kategorien ganzer Workouts zum Filtern (E-244). Sie folgen aus den Übungen und Mengen, niemand muss sie pflegen.
import { type Exercise, hasWeights, isEndurance } from '../library/exercise';
import { equipTagOf, needsNothing } from '../library/tags';
import { resolveDose, roundCount, roundRest } from '../timer/dose';
import type { Entry, Module, Workout, WorkRange } from '../timer/model';
import { type FormatKind, loadsOver, mainModules, targetKg } from './edit';

export const CATEGORIES = ['hybrid', 'endurance', 'power', 'strength', 'bodyweight'] as const;
export type Category = (typeof CATEGORIES)[number];

/** Timer zum Filtern; „AMRAP in der Restzeit“ ist ein AMRAP, eine Pause kein Timer, den man sucht. */
export const TIMERS = ['forTime', 'amrap', 'everyX', 'intervals'] as const;
export type TimerFilter = (typeof TIMERS)[number];
const TIMER_OF: Record<FormatKind, TimerFilter | undefined> = {
  forTime: 'forTime',
  amrap: 'amrap',
  amrapUntilCap: 'amrap',
  everyX: 'everyX',
  intervals: 'intervals',
  rest: undefined,
};

export const timersOf = (w: Workout): TimerFilter[] => [...new Set(mainModules(w).flatMap((m) => TIMER_OF[m.format.kind] ?? []))];

type Lib = ReadonlyMap<string, Exercise>;
interface Used {
  readonly entry: Entry;
  readonly module: Module;
  /** Fehlt, wenn die Bibliothek die Übung nicht kennt. */
  readonly ex: Exercise | undefined;
}
const usedIn = (modules: readonly Module[], lib: Lib): Used[] =>
  modules.flatMap((module) => module.entries.map((entry) => ({ entry, module, ex: lib.get(entry.exerciseId ?? '') })));

/** Größte Menge je Satz und Seite; bei Max unbekannt. */
function mostReps({ entry, module }: Used): number | undefined {
  const sets = (module.schema ?? [0]).map((_, i) => resolveDose(entry, module, i + 1).value);
  return sets.includes(undefined) ? undefined : Math.max(...sets.map((v) => v ?? 0));
}

interface Weighty {
  readonly reps: number;
  readonly ranges: readonly WorkRange[];
}
/** So viele Wdh je Satz und diese Bereiche erlaubt Power (E-317), und für Maximalkraft Strength (E-318). */
export const POWER: Weighty = { reps: 8, ranges: ['Heavy', 'Moderate'] };
export const STRENGTH: Weighty = { reps: 6, ranges: ['Heavy'] };

/**
 * Eine Übung mit Gewicht, höchstens so viele Wdh je Satz; wo es keine gibt (Max, Meter, Zeit), muss der Bereich gewählt sein.
 * Bei Gewicht je Runde zählt jede (B-319).
 */
function isWeighty(u: Used, { reps: most, ranges }: Weighty): boolean {
  const { ex, entry, module } = u;
  if (!ex) return false;
  const reps = entry.measure === 'reps' ? mostReps(u) : undefined;
  if (reps !== undefined && reps > most) return false;
  return loadsOver(entry, module).every(
    ({ kind, range }) => (hasWeights(ex) || kind === 'added') && (range ? ranges.includes(range) : reps !== undefined),
  );
}

/** Gibt der Timer Pause (E-318)? Beim EMOM ist sie der Rest des Fensters; Intervalle können ihre letzte streichen (B-318). */
function hasPauses(m: Module): boolean {
  const f = m.format;
  if (f.kind === 'intervals') return f.restSec > 0 && ((roundCount(m) ?? 1) > 1 || !f.skipLastRest);
  return f.kind === 'everyX' || roundRest(m) > 0;
}

/** Jede Kategorie beschreibt das ganze Workout ohne Warm-up und Cool-down (E-277). Eine unbekannte Übung passt nie zu „nur …“. */
export function categoriesOf(w: Workout, lib: Lib): Category[] {
  const used = usedIn(mainModules(w), lib);
  if (!used.length) return [];
  const endurance = used.filter((u) => u.ex && isEndurance(u.ex)).length;
  const is: Record<Category, boolean> = {
    hybrid: endurance > 0 && endurance < used.length,
    endurance: endurance === used.length,
    power: used.every((u) => isWeighty(u, POWER)),
    strength: used.every((u) => isWeighty(u, STRENGTH) && hasPauses(u.module)),
    bodyweight: endurance < used.length && used.every((u) => u.ex && equipTagOf(u.ex) === 'bodyweight'),
  };
  return CATEGORIES.filter((c) => is[c]);
}

/** Geht das ganze Workout ohne Equipment (E-244)? Auch eine Weste ist Equipment, selbst wenn der Ort keine hat (B-195). */
export const goesWithNothing = (w: Workout, lib: Lib): boolean =>
  usedIn(w.modules, lib).every((u) => !!u.ex && needsNothing(u.ex) && !targetKg(u.entry.load));
