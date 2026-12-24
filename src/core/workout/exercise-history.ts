// Verlauf einer Übung (E-181): in welchen gemachten Workouts sie dran war, mit Last und Ist-RPE je Mal.
// Gelesen wird nur der Schnappschuss (P-25).
import type { Entry, Load } from '../timer/model';
import type { HistoryEntry } from './history';
import { adjustKey, keyOf } from './review';
import { withUsed } from './used-load';

export interface ExerciseSet {
  readonly key: string;
  readonly load: Load;
  readonly rpe?: number;
}

export interface ExerciseTime {
  readonly entry: HistoryEntry;
  /** Verschiedene Lasten in der Reihenfolge des Workouts; leer, wenn es keine gab. */
  readonly sets: readonly ExerciseSet[];
}

interface DoneLoad {
  readonly entry: Entry;
  /** Last, die es wirklich war (E-213). */
  readonly used: Load | undefined;
}

/** Einträge der Übung in Modulen, die dran waren; nach vorzeitigem Ende fehlen die übrigen Module im Ergebnis. */
const entriesOf = (e: HistoryEntry, exerciseId: string): DoneLoad[] =>
  e.results.flatMap(({ moduleIndex: i }) =>
    (e.workout.modules[i]?.entries ?? [])
      .filter((x) => x.exerciseId === exerciseId)
      .map((x) => ({ entry: x, used: withUsed(x.load, e.review?.loads?.[adjustKey(i, x.id)]) })),
  );

const isBody = (load: Load | undefined) => load?.kind !== undefined && load.kind !== 'external';

/** Last zum Anzeigen; fehlte der Zusatz am Ort, war es nur BW (E-163), wie in „Danach“. */
function shownLoad(load: Load | undefined): Load | undefined {
  if (load?.kg !== undefined) return load;
  return isBody(load) ? { kind: 'bodyweight', ...(load?.range ? { range: load.range } : {}) } : undefined;
}

/** Ein und zwei Geräte sind verschiedene Lasten, teilen sich aber die RPE aus „Danach“ (B-100). */
const loadKey = (load: Load) => `${keyOf('', load)}|${load.count ?? 1}`;

/** Alle Male einer Übung in der Reihenfolge der Einträge. */
export function exerciseHistory(entries: readonly HistoryEntry[], exerciseId: string): ExerciseTime[] {
  const times = entries.flatMap((entry) => {
    const own = entriesOf(entry, exerciseId);
    return own.length ? [{ entry, own }] : [];
  });
  // „BW“ sagt nur neben Malen mit Zusatz etwas; beim Air Squat stünde es in jeder Zeile.
  const withBody = times.some((t) => t.own.some((x) => isBody(x.used)));
  return times.map(({ entry, own }) => {
    const sets = new Map<string, ExerciseSet>();
    for (const { entry: x, used } of own) {
      const bw: Load = { kind: 'bodyweight' };
      const rpeOf = (load: Load) => entry.review?.rpe[keyOf(exerciseId, load, x.rpe)];
      // Die RPE steht unter der geplanten Last (E-213); ohne Last zählt nur, was eine RPE bekam (Ziel-RPE, E-211).
      const planned = shownLoad(x.load) ?? [bw, {}].find((l) => rpeOf(l) !== undefined);
      const load = shownLoad(used) ?? (withBody ? bw : planned);
      if (!load) continue;
      const rpe = planned && rpeOf(planned);
      const key = `${loadKey(load)}|${rpe ?? ''}`;
      if (!sets.has(key)) sets.set(key, { key, load, ...(rpe === undefined ? {} : { rpe }) });
    }
    // Gleiche Last mit zwei Zielen, nur eine bewertet: Die ohne RPE sagt nichts Neues.
    const all = [...sets.values()];
    const rated = new Set(all.filter((s) => s.rpe !== undefined).map((s) => loadKey(s.load)));
    return { entry, sets: all.filter((s) => s.rpe !== undefined || !rated.has(loadKey(s.load))) };
  });
}
