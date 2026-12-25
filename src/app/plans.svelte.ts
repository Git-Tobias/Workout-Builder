// Geplante Workouts für die Oberfläche (E-142): live aus der Datenbank wie Workouts und Verlauf.
import { deletePlan, loadPlans, savePlan, updatePlan } from '../adapters/db';
import { newId } from '../adapters/ids';
import type { Workout } from '../core/timer/model';
import { adaptPlan, type PlannedWorkout, planWorkout } from '../core/workout/plan';
import { NOTICE } from '../i18n/de';
import { LiveStore } from './live-store.svelte';

class PlanStore extends LiveStore<readonly PlannedWorkout[]> {
  constructor() {
    super([], loadPlans, NOTICE.loadError.plans);
  }

  get list(): readonly PlannedWorkout[] {
    return this.data;
  }

  get(id: string): PlannedWorkout | undefined {
    return this.list.find((p) => p.id === id);
  }

  /** Legt eine Kopie des Workouts auf den Tag (E-061). */
  async add(w: Workout, date: string): Promise<PlannedWorkout> {
    const p = planWorkout(w, date, newId(), Date.now());
    await savePlan(this.db, p);
    return p;
  }

  async move(p: PlannedWorkout, date: string): Promise<void> {
    await updatePlan(this.db, p.id, (x) => ({ ...x, date }));
  }

  /** Ändert das Workout nur für diesen Tag (E-183). */
  async adapt(id: string, w: Workout): Promise<void> {
    await updatePlan(this.db, id, (p) => adaptPlan(p, w));
  }

  async remove(id: string): Promise<void> {
    await deletePlan(this.db, id);
  }

  /** Legt einen entfernten Plan genau so wieder hin (E-225). */
  async restore(p: PlannedWorkout): Promise<void> {
    await savePlan(this.db, p);
  }
}

export const plans = new PlanStore();
