import type { TimerView } from './engine';

/**
 * Klangereignisse (Klangschema in Doku 06, E-050, E-051):
 * - tick: 3-2-1 in den letzten drei Sekunden eines zeitgesteuerten Abschnitts
 * - go: Arbeit beginnt (einmal je Runde bzw. Fenster)
 * - rest: Pause oder Übergang beginnt
 * - holdTick: Sekunden der kurzen Vorbereitung vor einer Zeit-Übung (E-123), leiser als tick
 * - holdStart / holdEnd: Haltezeit einer Zeit-Übung beginnt bzw. ist um (E-122)
 * - done: Workout fertig
 */
export type Cue = 'tick' | 'go' | 'rest' | 'holdTick' | 'holdStart' | 'holdEnd' | 'done';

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
  out.push(...holdCues(prev, next, changed));
  return out;
}

/**
 * Klänge der Haltezeiten. Nie zwei auf einmal: Beginnt ein Abschnitt, klingt nur er.
 * Geht der Timer selbst weiter (nächste Übung, zweite Seite, nächste Runde), klingt das Ende der alten;
 * beginnt die nächste ohne Vorbereitung, klingt gleich ihr Beginn.
 */
function holdCues(prev: TimerView, next: TimerView, segmentChanged: boolean): Cue[] {
  if (segmentChanged) return []; // Der Rundenstart klingt schon.
  const ended = next.autoSteps !== prev.autoSteps;
  const h = next.hold?.source === 'segment' ? undefined : next.hold;
  if (!h) return ended ? ['holdEnd'] : [];
  const p = prev.hold?.key === h.key ? prev.hold : undefined;
  if (!p) {
    if (ended || h.auto) return h.prepMs > 0 ? ['holdEnd'] : ['holdStart'];
    return h.elapsedMs < h.prepMs ? ['holdTick'] : ['holdStart'];
  }
  const end = h.prepMs + h.durationMs;
  if (h.elapsedMs < h.prepMs) {
    const left = (e: number) => Math.ceil((h.prepMs - e) / 1000);
    return left(h.elapsedMs) !== left(p.elapsedMs) ? ['holdTick'] : [];
  }
  if (p.elapsedMs < h.prepMs) return ['holdStart'];
  if (p.elapsedMs < end && h.elapsedMs >= end) return ['holdEnd'];
  return [];
}
