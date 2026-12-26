import type { Cue } from '../core/timer/cues';

// Vibration im Timer (E-224): dieselben Ereignisse wie die Klänge, in Millisekunden an, aus, an …
// 3-2-1 und die Vorbereitung fehlen absichtlich: Jede Sekunde ein Impuls verdeckt, worauf es ankommt.
const PATTERNS: Partial<Record<Cue, readonly number[]>> & { readonly tap: readonly number[] } = {
  tap: [30],
  go: [300],
  lastRound: [300, 100, 300],
  rest: [150, 100, 150],
  holdStart: [200],
  holdEnd: [100, 80, 200],
  finalPush: [60, 60, 60, 60, 60],
  insertSoon: [80, 80, 400],
  done: [200, 100, 200, 100, 500],
};

/** PC-Browser kennen die Funktion auch, haben aber keinen Motor; Safari am iPhone kennt sie nicht. */
export const canVibrate = (): boolean => 'vibrate' in navigator && matchMedia('(pointer: coarse)').matches;

/** Ein neuer Aufruf bricht den laufenden ab: Ein Ereignis des Timers ersetzt so den Impuls des Tipps. */
export function vibrate(what: Cue | 'tap'): void {
  const pattern = PATTERNS[what];
  if (pattern && canVibrate()) navigator.vibrate([...pattern]);
}
