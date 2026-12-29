// Kategorien ganzer Workouts zum Filtern (E-244). Sie folgen aus den Übungen und Mengen, niemand muss sie pflegen.
import { type Exercise, hasWeights, isEndurance } from '../library/exercise';
import { equipTagOf, needsNothing } from '../library/tags';
import { resolveDose } from '../timer/dose';
import type { Entry, Module, Workout } from '../timer/model';
import { type FormatKind, mainModules, targetKg } from './edit';

export const CATEGORIES = ['hybrid', 'endurance', 'power', 'bodyweight'] as const;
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

/** So viele Wdh je Satz sind bei „Power“ höchstens erlaubt (E-317). */
const POWER_REPS = 8;

/**
 * Eher schwer, wenige Wdh: eine Übung mit Gewicht, höchstens `POWER_REPS` je Satz und kein leichter Bereich. Wo es keine Wdh gibt
 * (Max, Meter, Zeit), muss der Bereich Heavy oder Moderate sein.
 */
function isHeavy(u: Used): boolean {
  if (!u.ex || !(hasWeights(u.ex) || u.entry.load?.kind === 'added')) return false;
  const range = u.entry.load?.range;
  if (range === 'Light' || range === 'Volume') return false;
  const reps = u.entry.measure === 'reps' ? mostReps(u) : undefined;
  return reps === undefined ? range !== undefined : reps <= POWER_REPS;
}

/** Jede Kategorie beschreibt das ganze Workout ohne Warm-up und Cool-down (E-277). Eine unbekannte Übung passt nie zu „nur …“. */
export function categoriesOf(w: Workout, lib: Lib): Category[] {
  const used = usedIn(mainModules(w), lib);
  if (!used.length) return [];
  const endurance = used.filter((u) => u.ex && isEndurance(u.ex)).length;
  const is: Record<Category, boolean> = {
    hybrid: endurance > 0 && endurance < used.length,
    endurance: endurance === used.length,
    power: used.every(isHeavy),
    bodyweight: endurance < used.length && used.every((u) => u.ex && equipTagOf(u.ex) === 'bodyweight'),
  };
  return CATEGORIES.filter((c) => is[c]);
}

/** Geht das ganze Workout ohne Equipment (E-244)? Auch eine Weste ist Equipment, selbst wenn der Ort keine hat (B-195). */
export const goesWithNothing = (w: Workout, lib: Lib): boolean =>
  usedIn(w.modules, lib).every((u) => !!u.ex && needsNothing(u.ex) && !targetKg(u.entry.load));
