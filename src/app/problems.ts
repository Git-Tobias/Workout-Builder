// Was seit dem Öffnen schiefging, für den Fehlerbericht (E-331). Nur im Arbeitsspeicher: nichts wird gespeichert oder verschickt.
import { now } from '../adapters/clock';
import { failure } from '../i18n/de';

export interface Problem {
  /** Die Meldung, wie sie in der App stand. */
  readonly text: string;
  /** Adresse der Seite. */
  readonly page: string;
  /** Zuletzt aufgetreten, in ms. */
  readonly at: number;
  readonly times: number;
  /** Stellen im Code, die nächste zuerst. */
  readonly stack: readonly string[];
}

const MAX_PROBLEMS = 5;
const MAX_STACK = 4;
let list: readonly Problem[] = [];

/** Die letzten Fehler, der neueste zuletzt. */
export const problems = (): readonly Problem[] => list;

const stackOf = (e: unknown): string[] =>
  e instanceof Error
    ? (e.stack ?? '')
        .split('\n')
        .map((l) => l.trim().replace(location.origin, ''))
        // Chrome schreibt „at f (Datei:1:42)“, Firefox „f@Datei:1:42“; davor steht in Chrome noch die Meldung.
        .filter((l) => /:\d+:\d+\)?$/.test(l))
        .slice(0, MAX_STACK)
    : [];

/** Text der Meldung wie `failure`; dabei merkt sich die App den Fehler. */
export function problem(what: string, e: unknown): string {
  const text = failure(what, e);
  remember(text, e);
  return text;
}

/** Derselbe Fehler noch einmal zählt nur hoch und verdrängt keinen anderen. */
export function remember(text: string, e?: unknown): void {
  const page = location.hash;
  const same = list.find((p) => p.text === text && p.page === page);
  const latest: Problem = { text, page, at: now(), times: (same?.times ?? 0) + 1, stack: stackOf(e) };
  list = [...list.filter((p) => p !== same), latest].slice(-MAX_PROBLEMS);
}
