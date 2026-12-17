// Wochenziele für die Oberfläche (E-144): live aus der Datenbank, je Woche (Montag) ein Eintrag.
import { liveQuery, type Subscription } from 'dexie';
import { loadGoals, saveGoals, type WorkoutDb } from '../adapters/db';
import type { WeekGoals } from '../core/calendar/goals';

class GoalStore {
  list = $state.raw<readonly WeekGoals[]>([]);
  status = $state<'loading' | 'ready' | 'error'>('loading');
  #db: WorkoutDb | undefined;
  #sub: Subscription | undefined;

  init(db: WorkoutDb): void {
    this.#db = db;
    this.#sub?.unsubscribe();
    this.#sub = liveQuery(() => loadGoals(db)).subscribe({
      next: (l) => {
        this.list = l;
        this.status = 'ready';
      },
      error: (e: unknown) => {
        console.error('Wochenziele ließen sich nicht laden:', e);
        this.status = 'error';
      },
    });
  }

  /** Ziele der Woche, die mit diesem Montag beginnt. */
  get(week: string): WeekGoals | undefined {
    return this.list.find((g) => g.week === week);
  }

  async save(g: WeekGoals): Promise<void> {
    if (!this.#db) throw new Error('Wochenziele nicht geladen');
    await saveGoals(this.#db, g);
  }
}

export const goals = new GoalStore();
