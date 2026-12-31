// Training ohne Timer nachtragen (E-215): ein Workout aus der Bibliothek oder freies Training mit Name und Mustern.
import type { Exercise, Pattern } from '../library/exercise';
import { insertOf, roundCount } from '../timer/dose';
import type { ModuleResult } from '../timer/engine';
import type { Workout } from '../timer/model';
import { estimatedInserts, estimatedRounds, moduleSecAt, workoutSec } from './balance';
import { isEasy, onlyEasy } from './edit';
import type { HistoryEntry } from './history';
import type { Review } from './review';

const MINUTE = 60_000;
export const MAX_MINUTES = 1440;

export const minutesOf = (e: Pick<HistoryEntry, 'grossMs'>): number => Math.max(1, Math.round(e.grossMs / MINUTE));

/** Geschätzter Anteil eines Moduls an der ganzen Dauer (E-280). */
function shareOf(w: Workout, i: number, lib: ReadonlyMap<string, Exercise>): number {
  const all = workoutSec(w, lib);
  return all ? Math.min(1, (moduleSecAt(w, i, lib) ?? 0) / all) : 0;
}

/** Alle Module ganz gemacht, ohne Zeiten; ein AMRAP mit den geschätzten Runden. */
export const loggedResults = (w: Workout, lib: ReadonlyMap<string, Exercise>): ModuleResult[] =>
  w.modules.flatMap((m, moduleIndex) =>
    m.format.kind === 'rest'
      ? []
      : [
          {
            moduleIndex,
            startMs: 0,
            endMs: 0,
            splitsMs: [],
            rounds: roundCount(m) === undefined ? Math.round(estimatedRounds(w, moduleIndex, lib) ?? 0) : 0,
            ...(insertOf(m) ? { inserts: estimatedInserts(w, moduleIndex, lib) } : {}),
            ...(isEasy(m) ? { share: shareOf(w, moduleIndex, lib) } : {}),
            capped: false,
            skipped: false,
          },
        ],
  );

/** Ergebnisse von vor E-280 kennen den Anteil von Warm-up und Cool-down noch nicht; geschätzt wird er beim Bearbeiten (B-256). */
export const withShares = (w: Workout, results: readonly ModuleResult[], lib: ReadonlyMap<string, Exercise>): readonly ModuleResult[] =>
  results.map((r) => {
    const m = w.modules[r.moduleIndex];
    return m && isEasy(m) && r.share === undefined ? { ...r, share: shareOf(w, r.moduleIndex, lib) } : r;
  });

/** Was zum Nachtragen noch fehlt, in der Reihenfolge der Felder. */
export type Gap = 'workout' | 'name' | 'minutes' | 'rpe';

/** Eingaben im Formular; Minuten und Gesamt-RPE sind Pflicht, bei freiem Training auch der Name. Nur aus Warm-up und Cool-down ohne RPE (E-338). */
interface LoggedForm {
  readonly free: boolean;
  readonly name: string;
  readonly minutes: number | undefined;
  readonly rpe: number | undefined;
  readonly workout: Workout;
}
export const loggedGaps = (f: LoggedForm, picked = true): Gap[] => [
  ...(!f.free && !picked ? (['workout'] as const) : []),
  ...(f.free && !f.name.trim() ? (['name'] as const) : []),
  ...(f.minutes === undefined ? (['minutes'] as const) : []),
  ...(f.rpe === undefined && !onlyEasy(f.workout) ? (['rpe'] as const) : []),
];

export interface LoggedInput {
  readonly id: string;
  readonly date: string;
  readonly endedAt: number;
  readonly minutes: number;
  readonly review: Review;
}

/** Eintrag aus einem Workout der Bibliothek oder einem Plan. */
export const loggedWorkout = (
  { minutes, ...x }: LoggedInput,
  workout: Workout,
  results: readonly ModuleResult[],
  planId: string | undefined,
): HistoryEntry => ({
  ...x,
  workoutId: workout.id,
  ...(planId ? { planId } : {}),
  grossMs: minutes * MINUTE,
  results,
  workout,
  logged: true,
  v: 1,
});

/** Freies Training: ein Workout ohne Module, dafür mit Mustern. */
export const loggedFree = ({ minutes, ...x }: LoggedInput, name: string, patterns: readonly Pattern[]): HistoryEntry => ({
  ...x,
  workoutId: x.id,
  grossMs: minutes * MINUTE,
  results: [],
  workout: { id: x.id, name: name.trim(), modules: [] },
  patterns,
  logged: true,
  v: 1,
});

/** Nachgetragenes hinterher ändern; Name und Muster nur bei freiem Training. */
export const withLogged = (
  e: HistoryEntry,
  { name, patterns, minutes }: { readonly name: string; readonly patterns: readonly Pattern[]; readonly minutes: number | undefined },
): HistoryEntry => ({
  ...e,
  ...(minutes === undefined ? {} : { grossMs: minutes * MINUTE }),
  ...(e.patterns ? { patterns, workout: { ...e.workout, name: name.trim() } } : {}),
});
