// Wochenziele für die Oberfläche (E-144): live aus der Datenbank, je Woche (Montag) ein Eintrag.
import { loadGoals, renameWeeks, saveGoals } from '../adapters/db';
import { emptyGoals, type WeekGoals } from '../core/calendar/goals';
import { NOTICE } from '../i18n/de';
import { LiveStore } from './live-store.svelte';

class GoalStore extends LiveStore<readonly WeekGoals[]> {
  constructor() {
    super([], loadGoals, NOTICE.loadError.goals);
  }

  readonly #byWeek = $derived(new Map(this.data.map((g) => [g.week, g])));

  /** Ziele der Woche, die mit diesem Montag beginnt. */
  get(week: string): WeekGoals | undefined {
    return this.#byWeek.get(week);
  }

  /** Mehrere Wochen auf einmal; zurück kommt ihr Stand davor, für „Rückgängig“. */
  async save(weeks: readonly WeekGoals[]): Promise<WeekGoals[]> {
    const before = weeks.map(({ week }) => this.get(week) ?? emptyGoals(week));
    await saveGoals(this.db, weeks);
    return before;
  }

  /** Namen je Montag; zurück kommen die alten, für „Rückgängig“. */
  rename(names: ReadonlyMap<string, string | undefined>): Promise<Map<string, string | undefined>> {
    return renameWeeks(this.db, names);
  }
}

export const goals = new GoalStore();
