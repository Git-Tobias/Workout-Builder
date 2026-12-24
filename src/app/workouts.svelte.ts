// Eigene Workouts für die Oberfläche: live aus der Datenbank wie Bibliothek und Ausstattung.
import { deleteWorkout, loadWorkouts, saveWorkout } from '../adapters/db';
import { newId } from '../adapters/ids';
import type { Workout } from '../core/timer/model';
import { newWorkout } from '../core/workout/edit';
import type { StoredWorkout } from '../core/workout/schema';
import { NOTICE } from '../i18n/de';
import { LiveStore } from './live-store.svelte';

class WorkoutStore extends LiveStore<readonly StoredWorkout[]> {
  constructor() {
    super([], loadWorkouts, NOTICE.loadError.workouts);
  }

  get list(): readonly StoredWorkout[] {
    return this.data;
  }

  get(id: string): StoredWorkout | undefined {
    return this.list.find((w) => w.id === id);
  }

  async save(w: StoredWorkout): Promise<void> {
    await saveWorkout(this.db, w);
  }

  /** Neues leeres Workout als Entwurf, auf Wunsch gleich mit Ort (E-200). */
  async create(place?: string): Promise<StoredWorkout> {
    const w = { ...newWorkout(newId(), newId(), Date.now()), ...(place ? { place } : {}) };
    await this.save(w);
    return w;
  }

  /** Kopie eines Workouts (z. B. eines Beispiels) als Entwurf. */
  async copy(from: Workout, name: string): Promise<StoredWorkout> {
    const w: StoredWorkout = { ...from, id: newId(), name, status: 'draft', updatedAt: Date.now(), v: 1 };
    await this.save(w);
    return w;
  }

  async remove(id: string): Promise<void> {
    await deleteWorkout(this.db, id);
  }
}

export const workouts = new WorkoutStore();
