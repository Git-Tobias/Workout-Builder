// Wochenziele für die Oberfläche (E-144): live aus der Datenbank, je Woche (Montag) ein Eintrag.
import { loadGoals, saveGoals } from '../adapters/db';
import type { WeekGoals } from '../core/calendar/goals';
import { NOTICE } from '../i18n/de';
import { LiveStore } from './live-store.svelte';

class GoalStore extends LiveStore<readonly WeekGoals[]> {
  constructor() {
    super([], loadGoals, NOTICE.loadError.goals);
  }

  /** Ziele der Woche, die mit diesem Montag beginnt. */
  get(week: string): WeekGoals | undefined {
    return this.data.find((g) => g.week === week);
  }

  async save(g: WeekGoals): Promise<void> {
    await saveGoals(this.db, g);
  }
}

export const goals = new GoalStore();
