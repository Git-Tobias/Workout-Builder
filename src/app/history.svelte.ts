// Verlauf für die Oberfläche (E-141): live aus der Datenbank; „wie oft, wann zuletzt“ je Workout.
import { liveQuery, type Subscription } from 'dexie';
import { todayIso } from '../adapters/clock';
import { deleteHistoryEntry, loadHistory, saveHistoryEntry, updateHistoryEntry, type WorkoutDb } from '../adapters/db';
import { newId } from '../adapters/ids';
import type { ModuleResult, TimerView } from '../core/timer/engine';
import type { Workout } from '../core/timer/model';
import { type HistoryEntry, recordOf, usageByWorkout } from '../core/workout/history';
import type { Review } from '../core/workout/review';
import { WL } from '../i18n/de';
import { notice } from './notice.svelte';

/** Was „Danach“ zum Speichern übergibt: korrigierte Ergebnisse und die Bewertung (E-145). */
export interface Finished {
  readonly results: readonly ModuleResult[];
  readonly review: Review;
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

  /** Behält eine Durchführung; ohne Ergebnis (sofort abgebrochen) gibt es nichts zu speichern. */
  async keep(workout: Workout, view: TimerView, endedAt: number, planId?: string, finished?: Finished): Promise<void> {
    const seen = finished ? { ...view, results: finished.results } : view;
    const entry = recordOf(workout, seen, newId(), endedAt, todayIso(new Date(endedAt)), planId, finished?.review);
    if (!entry) return;
    try {
      await saveHistoryEntry(this.#store, entry);
    } catch (e) {
      // Fehler bleiben sichtbar, statt still verloren zu gehen.
      notice.report(WL.saveError, e);
    }
  }
}

export const historyLog = new HistoryStore();
