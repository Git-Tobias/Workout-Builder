// Verlauf für die Oberfläche (E-141): live aus der Datenbank; „wie oft, wann zuletzt“ je Workout.
import { liveQuery, type Subscription } from 'dexie';
import { todayIso } from '../adapters/clock';
import { loadHistory, saveHistoryEntry, type WorkoutDb } from '../adapters/db';
import { newId } from '../adapters/ids';
import type { TimerView } from '../core/timer/engine';
import type { Workout } from '../core/timer/model';
import { type HistoryEntry, recordOf, usageByWorkout } from '../core/workout/history';

class HistoryStore {
  list = $state.raw<readonly HistoryEntry[]>([]);
  /** Fehler beim Speichern bleiben sichtbar, statt still verloren zu gehen. */
  error = $state('');
  readonly usage = $derived(usageByWorkout(this.list));
  #db: WorkoutDb | undefined;
  #sub: Subscription | undefined;

  init(db: WorkoutDb): void {
    this.#db = db;
    this.#sub?.unsubscribe();
    this.#sub = liveQuery(() => loadHistory(db)).subscribe({
      next: (l) => {
        this.list = l;
      },
      error: (e: unknown) => {
        console.error('Der Verlauf ließ sich nicht laden:', e);
      },
    });
  }

  /** Behält eine Durchführung; ohne Ergebnis (sofort abgebrochen) gibt es nichts zu speichern. */
  async keep(workout: Workout, view: TimerView, endedAt: number, planId?: string): Promise<void> {
    const entry = recordOf(workout, view, newId(), endedAt, todayIso(new Date(endedAt)), planId);
    if (!entry) return;
    try {
      if (!this.#db) throw new Error('Verlauf nicht geladen');
      await saveHistoryEntry(this.#db, entry);
      this.error = '';
    } catch (e) {
      console.error('Verlaufseintrag ließ sich nicht speichern:', e);
      this.error = String(e);
    }
  }
}

export const historyLog = new HistoryStore();
