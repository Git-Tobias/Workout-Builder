// Übungen für die Oberfläche: einmal laden, bei Änderungen in der Datenbank neu (Dexie liveQuery).
import { liveQuery, type Subscription } from 'dexie';
import { addMissingStandard, loadExercises, WorkoutDb } from '../adapters/db';
import type { Exercise } from '../core/library/exercise';

class Library {
  exercises = $state.raw<readonly Exercise[]>([]);
  status = $state<'loading' | 'ready' | 'error'>('loading');
  #sub: Subscription | undefined;

  async init(db = new WorkoutDb()): Promise<void> {
    try {
      await addMissingStandard(db);
      this.#sub?.unsubscribe();
      this.#sub = liveQuery(() => loadExercises(db)).subscribe({
        next: (list) => {
          this.exercises = list;
          this.status = 'ready';
        },
        error: (e: unknown) => this.#fail(e),
      });
    } catch (e) {
      this.#fail(e);
    }
  }

  #fail(e: unknown): void {
    console.error('Bibliothek ließ sich nicht laden:', e);
    this.status = 'error';
  }
}

export const library = new Library();
