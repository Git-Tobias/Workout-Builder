// Verlauf einer Übung (E-181): in welchen gemachten Workouts sie dran war, mit Last und Ist-RPE je Mal.
// Gelesen wird nur der Schnappschuss (P-25).
import type { Entry, Load } from '../timer/model';
import type { HistoryEntry } from './history';
import { keyOf } from './review';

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

/** Einträge der Übung in Modulen, die dran waren; nach vorzeitigem Ende fehlen die übrigen Module im Ergebnis. */
const entriesOf = (e: HistoryEntry, exerciseId: string): Entry[] =>
  e.results.flatMap((r) => e.workout.modules[r.moduleIndex]?.entries ?? []).filter((x) => x.exerciseId === exerciseId);

const isBody = (load: Load | undefined) => load?.kind !== undefined && load.kind !== 'external';

/** Genutzte Last; fehlte der Zusatz am Ort, war es nur BW (E-163), wie in „Danach“. */
function usedLoad(load: Load | undefined): Load | undefined {
  if (load?.kg !== undefined) return load;
  return isBody(load) ? { kind: 'bodyweight', ...(load?.range ? { range: load.range } : {}) } : undefined;
}

/** Alle Male einer Übung in der Reihenfolge der Einträge. */
export function exerciseHistory(entries: readonly HistoryEntry[], exerciseId: string): ExerciseTime[] {
  const times = entries.flatMap((entry) => {
    const own = entriesOf(entry, exerciseId);
    return own.length ? [{ entry, own }] : [];
  });
  // „BW“ sagt nur neben Malen mit Zusatz etwas; beim Air Squat stünde es in jeder Zeile.
  const withBody = times.some((t) => t.own.some((x) => isBody(x.load)));
  return times.map(({ entry, own }) => {
    const sets = new Map<string, ExerciseSet>();
    for (const x of own) {
      const bw: Load = { kind: 'bodyweight' };
      const rpeOf = (load: Load) => entry.review?.rpe[keyOf(exerciseId, load)];
      const load = usedLoad(x.load) ?? (withBody || rpeOf(bw) !== undefined ? bw : undefined);
      if (!load) continue;
      // Ein und zwei Geräte sind verschiedene Lasten, teilen sich aber die RPE aus „Danach“ (B-100).
      const key = `${keyOf(exerciseId, load)}|${load.count ?? 1}`;
      const rpe = rpeOf(load);
      if (!sets.has(key)) sets.set(key, { key, load, ...(rpe === undefined ? {} : { rpe }) });
    }
    return { entry, sets: [...sets.values()] };
  });
}
