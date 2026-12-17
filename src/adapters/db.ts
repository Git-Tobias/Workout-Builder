// Lokale Datenbank (IndexedDB über Dexie, Doku 16, E-121). Lokal zuerst; der Sync übers Daten-Repo folgt in Meilenstein 3.
import Dexie, { type EntityTable } from 'dexie';
import { type Exercise, parseExercise } from '../core/library/exercise';
import { START_EXERCISES } from '../core/library/start-exercises';

export class WorkoutDb extends Dexie {
  exercises!: EntityTable<Exercise, 'id'>;

  constructor(name = 'workout-builder') {
    super(name);
    this.version(1).stores({ exercises: 'id, name' });
  }
}

/**
 * Ergänzt fehlende Standardübungen. Vorhandene bleiben unangetastet, damit eigene Änderungen
 * (Hinweis, Tempo, „Meine Übungen“ …) nie von einem Update überschrieben werden.
 */
export async function addMissingStandard(db: WorkoutDb, start: readonly Exercise[] = START_EXERCISES): Promise<number> {
  return db.transaction('rw', db.exercises, async () => {
    const have = new Set(await db.exercises.toCollection().primaryKeys());
    const missing = start.filter((e) => !have.has(e.id));
    if (missing.length) await db.exercises.bulkAdd(missing);
    return missing.length;
  });
}

/** Liest alle Übungen und prüft jede gegen das Schema; Ungültiges wird gemeldet und ausgelassen, nie still übernommen. */
export async function loadExercises(db: WorkoutDb): Promise<Exercise[]> {
  const rows: unknown[] = await db.exercises.toArray();
  const out: Exercise[] = [];
  for (const row of rows) {
    const r = parseExercise(row);
    if (r.ok) out.push(r.value);
    else console.warn('Übung in der Datenbank ist ungültig und wird ausgelassen:', r.error);
  }
  return out;
}

export async function saveExercise(db: WorkoutDb, e: Exercise): Promise<void> {
  const r = parseExercise(e);
  if (!r.ok) throw new Error(`Übung ungültig: ${r.error}`);
  await db.exercises.put(r.value);
}

export async function deleteExercise(db: WorkoutDb, id: string): Promise<void> {
  await db.exercises.delete(id);
}
