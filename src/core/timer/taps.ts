import type { TimerEvent, TimerView } from './engine';

/** So lange zählt ein zweiter Tipp nicht, und so lange braucht man, um zu sehen, dass eine Taste jetzt etwas anderes tut. */
const STRAY_MS = 1_000;

type Kind = TimerEvent['type'];

/** Was der Haupttaste eine neue Wirkung gibt oder selbst mit ihr getippt wurde. */
const MAIN: readonly Kind[] = ['start', 'round', 'next', 'pause', 'resume'];
const TOGGLE: readonly Kind[] = ['pause', 'resume'];
const AFTER: Partial<Record<Kind, readonly Kind[]>> = { round: MAIN, next: MAIN, pause: TOGGLE, resume: TOGGLE, undo: ['undo'] };

/**
 * Versehentlicher Tipp (E-344): zweimal dieselbe Taste, oder die Haupttaste direkt nachdem ein Abschnitt begann,
 * denn dann galt der Tipp noch dem davor. `view` ist der Stand zum Zeitpunkt `at`.
 */
export function isStrayTap(type: Kind, at: number, events: readonly TimerEvent[], view: TimerView): boolean {
  const after = AFTER[type];
  if (!after) return false;
  if (after === MAIN && view.segmentMs < STRAY_MS) return true;
  return events.some((e) => {
    const age = at - e.at;
    // Eine zurückgenommene Runde sperrt die nächste nicht. Nach einer zurückgestellten Uhr sperrt nichts.
    return age >= 0 && age < STRAY_MS && after.includes(e.type) && !events.some((u) => u.type === 'undo' && u.ref === e.at);
  });
}
