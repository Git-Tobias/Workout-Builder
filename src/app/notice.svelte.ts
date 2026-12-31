// Meldungen, die eine Seite überleben müssen (P-19): Fehler beim Speichern nach dem Workout oder beim
// Verlassen des Editors. App zeigt sie oben auf jeder Seite, bis sie geschlossen oder überholt werden.
import type { DataTable } from '../adapters/db';
import { NOTICE } from '../i18n/de';
import { problem, remember } from './problems';

class Notice {
  text = $state('');
  readonly #unreadable = new Map<DataTable, number>();

  /** Meldet einen Fehler sichtbar und mit Ursache in der Konsole (ohne sensible Daten). */
  report(message: string, e: unknown): void {
    console.error(message, e);
    this.text = problem(message, e);
  }

  /** Unlesbare Zeilen (B-158). Die Listen lesen nach jeder Änderung neu: Geschlossen bleibt die Meldung zu, solange nichts dazukommt. */
  unreadable(table: DataTable, count: number): void {
    if (this.#unreadable.get(table) === count) return;
    this.#unreadable.set(table, count);
    this.text = NOTICE.unreadable([...this.#unreadable]);
    remember(this.text);
  }

  clear(): void {
    this.text = '';
  }

  /** Letztes Netz: Fehler, mit denen keine Stelle rechnet, stünden sonst nur in der Konsole (P-19). Abgebrochenes ist keiner. */
  watch(): () => void {
    const thrown = (e: ErrorEvent) => e.error && this.report(NOTICE.unexpected, e.error);
    const rejected = ({ reason }: PromiseRejectionEvent) => reason?.name !== 'AbortError' && this.report(NOTICE.unexpected, reason);
    window.addEventListener('error', thrown);
    window.addEventListener('unhandledrejection', rejected);
    return () => {
      window.removeEventListener('error', thrown);
      window.removeEventListener('unhandledrejection', rejected);
    };
  }
}

export const notice = new Notice();
