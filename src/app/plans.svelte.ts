// Geplante Workouts für die Oberfläche (E-142): live aus der Datenbank wie Workouts und Verlauf.
import { liveQuery, type Subscription } from 'dexie';
import { deletePlan, loadPlans, savePlan, updatePlan, type WorkoutDb } from '../adapters/db';
import { newId } from '../adapters/ids';
import type { Workout } from '../core/timer/model';
import { adaptPlan, type PlannedWorkout, planWorkout } from '../core/workout/plan';

class PlanStore {
  list = $state.raw<readonly PlannedWorkout[]>([]);
  status = $state<'loading' | 'ready' | 'error'>('loading');
  #db: WorkoutDb | undefined;
  #sub: Subscription | undefined;

  init(db: WorkoutDb): void {
    this.#db = db;
    this.#sub?.unsubscribe();
    this.#sub = liveQuery(() => loadPlans(db)).subscribe({
      next: (l) => {
        this.list = l;
        this.status = 'ready';
      },
      error: (e: unknown) => {
        console.error('Geplante Workouts ließen sich nicht laden:', e);
        this.status = 'error';
      },
    });
  }

  get(id: string): PlannedWorkout | undefined {
    return this.list.find((p) => p.id === id);
  }

  get #store(): WorkoutDb {
    if (!this.#db) throw new Error('Plan nicht geladen');
    return this.#db;
  }

  /** Legt eine Kopie des Workouts auf den Tag (E-061). */
  async add(w: Workout, date: string): Promise<PlannedWorkout> {
    const p = planWorkout(w, date, newId(), Date.now());
    await savePlan(this.#store, p);
    return p;
  }

  async move(p: PlannedWorkout, date: string): Promise<void> {
    await updatePlan(this.#store, p.id, (x) => ({ ...x, date }));
  }

  /** Ändert das Workout nur für diesen Tag (E-183). */
  async adapt(id: string, w: Workout): Promise<void> {
    await updatePlan(this.#store, id, (p) => adaptPlan(p, w));
  }

  async remove(id: string): Promise<void> {
    await deletePlan(this.#store, id);
  }
}

export const plans = new PlanStore();
