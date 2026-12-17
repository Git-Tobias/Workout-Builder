// Verlauf für die Oberfläche (E-141): live aus der Datenbank; „wie oft, wann zuletzt“ je Workout.
import { liveQuery, type Subscription } from 'dexie';
import { todayIso } from '../adapters/clock';
import { loadHistory, saveHistoryEntry, type WorkoutDb } from '../adapters/db';
import { newId } from '../adapters/ids';
import type { ModuleResult, TimerView } from '../core/timer/engine';
import type { Workout } from '../core/timer/model';
import { type HistoryEntry, recordOf, usageByWorkout } from '../core/workout/history';
import type { Review } from '../core/workout/review';

/** Was „Danach“ zum Speichern übergibt: korrigierte Ergebnisse und die Bewertung (E-145). */
export interface Finished {
  readonly results: readonly ModuleResult[];
  readonly review: Review;
}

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
  async keep(workout: Workout, view: TimerView, endedAt: number, planId?: string, finished?: Finished): Promise<void> {
    const seen = finished ? { ...view, results: finished.results } : view;
    const entry = recordOf(workout, seen, newId(), endedAt, todayIso(new Date(endedAt)), planId, finished?.review);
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
