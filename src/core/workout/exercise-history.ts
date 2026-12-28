// Verlauf einer Übung (E-181): in welchen gemachten Workouts sie dran war, mit Last und Ist-RPE je Mal.
// Gelesen wird nur der Schnappschuss (P-25).
import type { Entry, Load } from '../timer/model';
import { doneLoads, wasOn } from './balance';
import { isEasy } from './edit';
import { type HistoryEntry, workedIn } from './history';
import { keyOf } from './review';

export interface ExerciseSet {
  readonly key: string;
  readonly load: Load;
  /** Die Lasten der weiteren Runden, wenn das Gewicht je Runde steigt (E-262). */
  readonly also?: readonly Load[];
  readonly rpe?: number;
}

export interface ExerciseTime {
  readonly entry: HistoryEntry;
  /** Verschiedene Lasten in der Reihenfolge des Workouts; leer, wenn es keine gab. */
  readonly sets: readonly ExerciseSet[];
}

interface DoneTime {
  readonly entry: Entry;
  /** Aus Warm-up oder Cool-down: Die RPE dieser Last gilt den anderen Modulen (E-277). */
  readonly easy: boolean;
  /** Last, die es wirklich war (E-213). */
  readonly used: Load | undefined;
  readonly more: readonly Load[];
}

/** Einträge der Übung, die dran waren; nach vorzeitigem Ende fehlen die übrigen Module im Ergebnis. */
const entriesOf = (e: HistoryEntry, exerciseId: string): DoneTime[] =>
  e.results.flatMap(({ moduleIndex: i }) => {
    const m = e.workout.modules[i];
    if (!m) return [];
    const worked = workedIn(e, i);
    return m.entries
      .filter((x) => x.exerciseId === exerciseId && wasOn(x, worked))
      .map((entry) => {
        const [first, ...more] = doneLoads(m, entry, worked).map((l) => l.load);
        return { entry, easy: isEasy(m), used: first, more: more.flatMap((l) => shownLoad(l) ?? []) };
      });
  });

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
  const withBody = times.some((t) => t.own.some((x) => [x.used, ...x.more].some(isBody)));
  return times.map(({ entry, own }) => {
    const sets = new Map<string, ExerciseSet>();
    for (const { entry: x, easy, used, more } of own) {
      const bw: Load = { kind: 'bodyweight' };
      const rpeOf = (load: Load) => (easy ? undefined : entry.review?.rpe[keyOf(exerciseId, load, x.rpe)]);
      // Die RPE steht unter der geplanten Last (E-213); ohne Last zählt nur, was eine RPE bekam (Ziel-RPE, E-211).
      const planned = shownLoad(x.load) ?? [bw, {}].find((l) => rpeOf(l) !== undefined);
      const load = shownLoad(used) ?? (withBody ? bw : planned);
      if (!load) continue;
      const rpe = planned && rpeOf(planned);
      const also = more.some((l) => loadKey(l) !== loadKey(load)) ? more : [];
      const key = `${[load, ...also].map(loadKey).join()}|${rpe ?? ''}`;
      if (!sets.has(key)) sets.set(key, { key, load, ...(also.length ? { also } : {}), ...(rpe === undefined ? {} : { rpe }) });
    }
    // Gleiche Last mit zwei Zielen, nur eine bewertet: Die ohne RPE sagt nichts Neues.
    const all = [...sets.values()];
    const loads = (s: ExerciseSet) => [s.load, ...(s.also ?? [])].map(loadKey).join();
    const rated = new Set(all.filter((s) => s.rpe !== undefined).map(loads));
    return { entry, sets: all.filter((s) => s.rpe !== undefined || !rated.has(loads(s))) };
  });
}
