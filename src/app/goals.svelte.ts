// Wochenziele für die Oberfläche (E-144): live aus der Datenbank, je Woche (Montag) ein Eintrag.
import { loadGoals, renameWeeks, saveGoals } from '../adapters/db';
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

  /** Namen je Montag; zurück kommen die alten, für „Rückgängig“. */
  rename(names: ReadonlyMap<string, string | undefined>): Promise<Map<string, string | undefined>> {
    return renameWeeks(this.db, names);
  }
}

export const goals = new GoalStore();
