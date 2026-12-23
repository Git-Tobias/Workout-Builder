// Verlauf für die Oberfläche (E-141): live aus der Datenbank; „wie oft, wann zuletzt“ je Workout.
import { liveQuery, type Subscription } from 'dexie';
import { now, todayIso } from '../adapters/clock';
import { deleteHistoryEntry, loadHistory, saveFinished, updateHistoryEntry, type WorkoutDb } from '../adapters/db';
import { newId } from '../adapters/ids';
import type { Exercise } from '../core/library/exercise';
import type { ModuleResult, TimerView } from '../core/timer/engine';
import type { Workout } from '../core/timer/model';
import { type HistoryEntry, recordOf, usageByWorkout } from '../core/workout/history';
import type { Review } from '../core/workout/review';

/** Was „Danach“ zum Speichern übergibt: Ergebnisse, Bewertung und Übungen mit bestätigten Gewichten und 1RM (E-145). */
export interface Finished {
  readonly results: readonly ModuleResult[];
  readonly review: Review;
  readonly exercises: readonly Exercise[];
}

class HistoryStore {
  list = $state.raw<readonly HistoryEntry[]>([]);
  /** Geladen: erst dann heißt „nicht da“ wirklich nicht da. */
  ready = $state(false);
  readonly usage = $derived(usageByWorkout(this.list));
  #db: WorkoutDb | undefined;
  #sub: Subscription | undefined;

  init(db: WorkoutDb): void {
    this.#db = db;
    this.#sub?.unsubscribe();
    this.#sub = liveQuery(() => loadHistory(db)).subscribe({
      next: (l) => {
        this.list = l;
        this.ready = true;
      },
      error: (e: unknown) => {
        console.error('Der Verlauf ließ sich nicht laden:', e);
      },
    });
  }

  get(id: string): HistoryEntry | undefined {
    return this.list.find((e) => e.id === id);
  }

  get #store(): WorkoutDb {
    if (!this.#db) throw new Error('Verlauf nicht geladen');
    return this.#db;
  }

  /** Ergebnis und Bewertung nachträglich ändern (E-180). */
  async update(id: string, change: (e: HistoryEntry) => HistoryEntry): Promise<void> {
    await updateHistoryEntry(this.#store, id, change);
  }

  async remove(id: string): Promise<void> {
    await deleteHistoryEntry(this.#store, id);
  }

  /** Behält eine Durchführung am Tag, an dem sie endete (E-206); ohne Ergebnis gibt es nichts zu speichern. Scheitert es, wirft es: „Danach“ bleibt offen (B-142). */
  async keep(workout: Workout, view: TimerView, planId: string | undefined, finished: Finished): Promise<void> {
    const endedAt = view.endedAt ?? now();
    const seen = { ...view, results: finished.results };
    const entry = recordOf(workout, seen, newId(), endedAt, todayIso(new Date(endedAt)), planId, finished.review);
    if (!entry) return;
    await saveFinished(this.#store, entry, finished.exercises);
  }
}

export const historyLog = new HistoryStore();
