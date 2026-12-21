// Übungen für die Oberfläche: einmal laden, bei Änderungen in der Datenbank neu (Dexie liveQuery).
import { liveQuery, type Subscription } from 'dexie';
import { addMissingStandard, deleteExercise, loadExercises, saveExercise, updateExercise, WorkoutDb } from '../adapters/db';
import { withOwnWeights } from '../core/equipment/catalog';
import type { Exercise } from '../core/library/exercise';
import { equipment } from './equipment.svelte';

class Library {
  #raw = $state.raw<readonly Exercise[]>([]);
  /** Übungen mit eigenem Equipment als Gerät folgen dessen Schalter „Mit Gewichten“ (E-165). */
  readonly exercises = $derived(withOwnWeights(this.#raw, equipment.data.locations));
  status = $state<'loading' | 'ready' | 'error'>('loading');
  #db: WorkoutDb | undefined;
  #sub: Subscription | undefined;

  async init(db = new WorkoutDb()): Promise<void> {
    this.#db = db;
    try {
      await addMissingStandard(db);
      this.#sub?.unsubscribe();
      this.#sub = liveQuery(() => loadExercises(db)).subscribe({
        next: (list) => {
          this.#raw = list;
          this.status = 'ready';
        },
        error: (e: unknown) => this.#fail(e),
      });
    } catch (e) {
      this.#fail(e);
    }
  }

  get(id: string): Exercise | undefined {
    return this.exercises.find((e) => e.id === id);
  }

  /** Speichert und meldet Fehler an die Oberfläche weiter (nie still verschluckt). */
  async save(e: Exercise): Promise<void> {
    if (!this.#db) throw new Error('Bibliothek nicht geladen');
    await saveExercise(this.#db, e);
  }

  /** Ändert auf dem gespeicherten Stand statt auf der Anzeige (B-060). */
  async update(id: string, change: (e: Exercise) => Exercise): Promise<void> {
    if (!this.#db) throw new Error('Bibliothek nicht geladen');
    await updateExercise(this.#db, id, change);
  }

  async remove(id: string): Promise<void> {
    if (!this.#db) throw new Error('Bibliothek nicht geladen');
    await deleteExercise(this.#db, id);
  }

  async toggleMine(id: string): Promise<void> {
    const e = this.get(id);
    if (e) await this.save({ ...e, mine: !e.mine });
  }

  #fail(e: unknown): void {
    console.error('Bibliothek ließ sich nicht laden:', e);
    this.status = 'error';
  }
}

export const library = new Library();
