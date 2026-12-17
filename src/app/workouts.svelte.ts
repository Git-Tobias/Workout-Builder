// Eigene Workouts für die Oberfläche (M2.4): live aus der Datenbank wie Bibliothek und Ausstattung.
import { liveQuery, type Subscription } from 'dexie';
import { deleteWorkout, loadWorkouts, saveWorkout, type WorkoutDb } from '../adapters/db';
import { newId } from '../adapters/ids';
import type { Workout } from '../core/timer/model';
import { newWorkout } from '../core/workout/edit';
import type { StoredWorkout } from '../core/workout/schema';

class WorkoutStore {
  list = $state.raw<readonly StoredWorkout[]>([]);
  status = $state<'loading' | 'ready' | 'error'>('loading');
  #db: WorkoutDb | undefined;
  #sub: Subscription | undefined;

  init(db: WorkoutDb): void {
    this.#db = db;
    this.#sub?.unsubscribe();
    this.#sub = liveQuery(() => loadWorkouts(db)).subscribe({
      next: (l) => {
        this.list = l;
        this.status = 'ready';
      },
      error: (e: unknown) => {
        console.error('Workouts ließen sich nicht laden:', e);
        this.status = 'error';
      },
    });
  }

  get(id: string): StoredWorkout | undefined {
    return this.list.find((w) => w.id === id);
  }

  get #store(): WorkoutDb {
    if (!this.#db) throw new Error('Workouts nicht geladen');
    return this.#db;
  }

  async save(w: StoredWorkout): Promise<void> {
    await saveWorkout(this.#store, w);
  }

  /** Neues leeres Workout oder Kopie eines vorhandenen (z. B. eines Beispiels) als Entwurf. */
  async create(from?: Workout, name?: string): Promise<StoredWorkout> {
    const id = newId();
    const w: StoredWorkout = from
      ? { ...from, id, name: name ?? from.name, status: 'draft', updatedAt: Date.now(), v: 1 }
      : newWorkout(id, newId(), Date.now());
    await this.save(w);
    return w;
  }

  async remove(id: string): Promise<void> {
    await deleteWorkout(this.#store, id);
  }
}

export const workouts = new WorkoutStore();
