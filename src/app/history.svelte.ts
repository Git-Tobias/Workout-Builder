// Verlauf für die Oberfläche (E-141): live aus der Datenbank; „wie oft, wann zuletzt“ je Workout.
import { now, todayIso } from '../adapters/clock';
import { deleteHistoryEntry, loadHistory, saveFinished, updateHistoryEntry } from '../adapters/db';
import { newId } from '../adapters/ids';
import { lastTimes } from '../core/calendar/fit';
import type { Exercise } from '../core/library/exercise';
import type { ModuleResult, TimerView } from '../core/timer/engine';
import type { Workout } from '../core/timer/model';
import { type HistoryEntry, recordOf, usageByWorkout } from '../core/workout/history';
import type { Step } from '../core/workout/next';
import type { Review } from '../core/workout/review';
import { NOTICE } from '../i18n/de';
import { LiveStore } from './live-store.svelte';

/** Was „Danach“ zum Speichern übergibt: Ergebnisse, Bewertung und Übungen mit bestätigten Gewichten und 1RM (E-145). */
export interface Finished {
  readonly results: readonly ModuleResult[];
  readonly review: Review;
  readonly exercises: readonly Exercise[];
  /** Gewählte Änderungen am Workout für das nächste Mal (E-288). */
  readonly steps: readonly Step[];
}

class HistoryStore extends LiveStore<readonly HistoryEntry[]> {
  constructor() {
    super([], loadHistory, NOTICE.loadError.history);
  }

  get list(): readonly HistoryEntry[] {
    return this.data;
  }

  readonly usage = $derived(usageByWorkout(this.list));
  /** Letzter Tag und letzte Sterne, je Workout. */
  readonly last = $derived(lastTimes(this.list));

  get(id: string): HistoryEntry | undefined {
    return this.list.find((e) => e.id === id);
  }

  /** Training ohne Timer nachtragen (E-215). */
  async add(entry: HistoryEntry): Promise<void> {
    await saveFinished(this.db, entry, []);
  }

  /** Ergebnis und Bewertung nachträglich ändern (E-180). */
  async update(id: string, change: (e: HistoryEntry) => HistoryEntry): Promise<void> {
    await updateHistoryEntry(this.db, id, change);
  }

  async remove(id: string): Promise<void> {
    await deleteHistoryEntry(this.db, id);
  }

  /** Behält eine Durchführung am Tag, an dem sie endete (E-206); ohne Ergebnis gibt es nichts zu speichern. Scheitert es, wirft es: „Danach“ bleibt offen (B-142). */
  async keep(workout: Workout, view: TimerView, planId: string | undefined, finished: Finished): Promise<void> {
    const endedAt = view.endedAt ?? now();
    const seen = { ...view, results: finished.results };
    const entry = recordOf(workout, seen, newId(), endedAt, todayIso(new Date(endedAt)), planId, finished.review);
    if (!entry) return;
    await saveFinished(this.db, entry, finished.exercises, finished.steps);
  }
}

export const historyLog = new HistoryStore();
