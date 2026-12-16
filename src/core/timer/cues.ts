import type { TimerView } from './engine';

/**
 * Klangereignisse (Klangschema in Doku 06, E-050, E-051):
 * - tick: 3-2-1 in den letzten drei Sekunden eines zeitgesteuerten Abschnitts
 * - go: Arbeit beginnt (einmal je Runde bzw. Fenster)
 * - rest: Pause oder Übergang beginnt
 * - holdStart / holdEnd: Haltezeit einer Zeit-Übung beginnt bzw. ist um (Tobis Test 16.12.)
 * - done: Workout fertig
 */
export type Cue = 'tick' | 'go' | 'rest' | 'holdStart' | 'holdEnd' | 'done';

const secondsLeft = (ms: number | undefined) => (ms === undefined ? undefined : Math.ceil(ms / 1000));

/** Klänge zwischen zwei Zuständen. Werden Bilder übersprungen, klingt nur der neueste Zustand. */
export function cuesBetween(prev: TimerView, next: TimerView): Cue[] {
  if (next.status === 'done') return prev.status === 'done' ? [] : ['done'];
  if (next.status !== 'running') return [];
  const out: Cue[] = [];
  const changed = prev.segmentIndex !== next.segmentIndex || prev.status === 'idle';
  if (changed && next.segment) {
    if (next.segment.kind === 'work') out.push('go');
    else if (next.segment.kind === 'rest' || next.segment.kind === 'between') out.push('rest');
  }
  const before = changed ? undefined : secondsLeft(prev.segmentRemainingMs);
  const now = secondsLeft(next.segmentRemainingMs);
  if (now !== undefined && now >= 1 && now <= 3 && now !== before) out.push('tick');
  // Haltezeiten: Beginn nur, wenn nicht schon der Abschnittsbeginn klingt; Intervalle klingen über den Abschnitt.
  const h = next.hold;
  if (h?.source === 'entry') {
    const same = prev.hold?.key === h.key;
    if (!same && !changed) out.push('holdStart');
    else if (same && (prev.hold?.elapsedMs ?? 0) < h.durationMs && h.elapsedMs >= h.durationMs) out.push('holdEnd');
  }
  return out;
}
