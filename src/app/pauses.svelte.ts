// Pausierte Übungen und Muster für die Oberfläche (E-286). Gespeichert wird in den Einstellungen dieses Geräts.
import { aimsOf, type WeekAims } from '../core/calendar/goals';
import type { Exercise, Pattern } from '../core/library/exercise';
import { news, type Pause, pause, pausedOn, pauseOf, restore, resume, sameTarget, settle, type Target } from '../core/library/pause';
import { PATTERN_LABEL } from '../i18n/de';
import { goals } from './goals.svelte';
import { library } from './library.svelte';
import { settings } from './settings.svelte';
import { currentDay } from './today.svelte';

class Pauses {
  /** Ohne Pausen gelöschter Übungen. */
  readonly #all = $derived(settings.data.pauses.filter((p) => p.kind === 'pattern' || library.get(p.id)));
  readonly active = $derived(pausedOn(currentDay.iso, this.#all));
  /** Eine Übung, deren Muster noch pausiert ist, meldet Heute erst, wenn auch das wieder aktiv ist (B-258). */
  readonly news = $derived.by(() => {
    const { ended, long } = news(this.#all, currentDay.iso);
    return { ended: ended.filter((p) => !this.over(p)), long };
  });

  find(target: Target): Pause | undefined {
    return this.active.find((p) => sameTarget(p, target));
  }
  /** Warum die Übung an diesem Tag pausiert ist. */
  of(e: Exercise, day = currentDay.iso): Pause | undefined {
    return pauseOf(e, day === currentDay.iso ? this.active : pausedOn(day, this.#all));
  }

  /** Das Muster, über das eine Übung auch ohne eigene Pause pausiert ist. */
  over(target: Target): Pattern | undefined {
    const e = target.kind === 'exercise' ? library.get(target.id) : undefined;
    const patterns = this.active.filter((p) => p.kind === 'pattern');
    return e && patterns.find((p) => p === pauseOf(e, patterns))?.id;
  }

  /** Beide geben zurück, was den Stand davor wiederherstellt. */
  start(target: Target, until: string | undefined): () => Promise<void> {
    return this.#change(target, pause(settings.data.pauses, target, until, currentDay.iso));
  }
  end(target: Target): () => Promise<void> {
    return this.#change(target, resume(settings.data.pauses, target, currentDay.iso));
  }
  settle(done: readonly Pause[]): void {
    settings.set('pauses', settle(settings.data.pauses, done));
  }

  #change(target: Target, next: readonly Pause[]): () => Promise<void> {
    const before = settings.data.pauses;
    settings.set('pauses', next);
    return async () => settings.set('pauses', restore(settings.data.pauses, target, before));
  }
}
export const pauses = new Pauses();

export const nameOf = (t: Target): string => (t.kind === 'pattern' ? PATTERN_LABEL[t.id] : (library.get(t.id)?.name ?? ''));

/** Wochenziele ohne das, was in dieser Woche pausiert ist; zum Bearbeiten gilt `goals.get`. */
export const aims = (week: string): WeekAims | undefined => aimsOf(week, goals.get(week), settings.data.pauses);
