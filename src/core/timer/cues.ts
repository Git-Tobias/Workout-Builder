import type { TimerView } from './engine';

/**
 * Klangereignisse (Klangschema in Doku 06, E-050, E-051):
 * - tick: 3-2-1 in den letzten drei Sekunden eines zeitgesteuerten Abschnitts
 * - go: Arbeit beginnt (einmal je Runde bzw. Fenster, im AMRAP mit jeder gezählten Runde, E-341)
 * - lastRound: statt go, wenn die letzte von mehreren Runden beginnt (E-260)
 * - rest: Pause oder Übergang beginnt, auch nach „Runde fertig“ im EMOM
 * - holdTick: Sekunden der kurzen Vorbereitung vor einer Zeit-Übung (E-123), leiser als tick
 * - holdStart / holdEnd: Haltezeit einer Zeit-Übung beginnt bzw. ist um (E-122)
 * - finalPush: Endspurt, 10 Sekunden Arbeit übrig (E-201)
 * - insertSoon: gleich ist ein Einschub dran (E-264)
 * - done: Workout fertig
 */
export type Cue = 'tick' | 'go' | 'lastRound' | 'rest' | 'holdTick' | 'holdStart' | 'holdEnd' | 'finalPush' | 'insertSoon' | 'done';

const FINAL_PUSH_SEC = 10;
const INSERT_SOON_SEC = 5;
/** Bei kürzerer Arbeit käme der Endspurt schon zur Halbzeit (Tabata). */
const FINAL_PUSH_MIN_WORK_MS = 30_000;

const secondsLeft = (ms: number | undefined) => (ms === undefined ? undefined : Math.ceil(ms / 1000));

/** Klänge zwischen zwei Zuständen. Werden Bilder übersprungen, klingt nur der neueste Zustand. */
export function cuesBetween(prev: TimerView, next: TimerView): Cue[] {
  if (next.status === 'done') return prev.status === 'done' ? [] : ['done'];
  if (next.status !== 'running') return [];
  if (startsSoon(prev, next)) return ['insertSoon'];
  const out: Cue[] = [];
  const changed = prev.segmentIndex !== next.segmentIndex || prev.status === 'idle';
  // Der ganze AMRAP ist ein Abschnitt: Seine Runden beginnen mit dem Zähler. Allein, damit man hört, dass der Tipp zählt (E-341).
  if (!changed && next.amrapRounds > prev.amrapRounds) return ['go'];
  const holds = holdCues(prev, next, changed);
  // „Runde fertig“ im EMOM: Der Rest des Fensters ist Pause. Endet es mit einer Haltezeit, klingt deren Ende.
  if (!changed && !holds.length && prev.phase === 'work' && next.phase === 'rest') return ['rest'];
  if (changed && next.segment) {
    if (next.segment.kind === 'work') out.push(startsLastRound(next) ? 'lastRound' : 'go');
    else if (next.segment.kind === 'rest' || next.segment.kind === 'between') out.push('rest');
  }
  const before = changed ? undefined : secondsLeft(prev.segmentRemainingMs);
  const now = secondsLeft(next.segmentRemainingMs);
  if (now !== undefined && now >= 1 && now <= 3 && now !== before) out.push('tick');
  out.push(...holds);
  if (!out.length && startsFinalPush(prev, next)) out.push('finalPush');
  return out;
}

/** Der Einschub kommt überraschend, alles andere sieht man kommen: Fällt etwas zusammen, klingt nur er. */
function startsSoon(prev: TimerView, next: TimerView): boolean {
  const due = (v: TimerView) => secondsLeft(v.insert?.dueInMs) ?? Number.POSITIVE_INFINITY;
  const left = due(next);
  return left >= 1 && left <= INSERT_SOON_SEC && due(prev) > INSERT_SOON_SEC;
}

/** Wie „Runde 5 von 5“ in der Statuszeile; ein AMRAP kennt keine letzte Runde, und eine einzige ist keine „letzte“. */
const startsLastRound = ({ totalRounds, segment }: TimerView): boolean =>
  totalRounds !== undefined && totalRounds > 1 && segment?.round === totalRounds;

/** Restzeit der laufenden Arbeit, wenn der Endspurt für sie gilt: bis der Abschnitt endet, bei For Time bis zum Cap. */
function workLeft(v: TimerView): number | undefined {
  if (v.workMs === undefined || v.workMs < FINAL_PUSH_MIN_WORK_MS || v.phase !== 'work') return undefined;
  // Führt der Timer selbst durch Haltezeiten, geben deren Klänge den Takt.
  if (v.hold?.source === 'sequence') return undefined;
  return secondsLeft(v.segmentRemainingMs ?? v.capRemainingMs);
}

const startsFinalPush = (prev: TimerView, next: TimerView): boolean =>
  workLeft(next) === FINAL_PUSH_SEC && workLeft(prev) !== FINAL_PUSH_SEC;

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
    // Nach einem Einschub läuft sie dort weiter, wo sie stand.
    if (prev.insert?.now) return h.elapsedMs < h.prepMs ? ['holdTick'] : h.elapsedMs < h.prepMs + h.durationMs ? ['holdStart'] : [];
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
