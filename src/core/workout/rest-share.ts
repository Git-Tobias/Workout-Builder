// Pausenanteil aus Ergebnissen lernen (E-099, E-266): nur aus Zeit oder Runden am Ende, nie aus dem Mittippen.
import { byId, type Exercise } from '../library/exercise';
import { MAX_REST_PERCENT } from '../settings';
import { roundCount, roundRest } from '../timer/dose';
import { workedSec } from './balance';
import { linkExercises } from './edit';
import { type HistoryEntry, mainResult, scoreOf, workedIn } from './history';
import { measuredMs } from './worked';

/** Ab so vielen Ergebnissen gilt der eigene Wert, und so viele zählen höchstens. */
export const MIN_RESULTS = 3;
const MAX_RESULTS = 10;

export interface RestResult {
  readonly entry: HistoryEntry;
  /** Anteil in ganzen Prozent. */
  readonly percent: number;
}

/** Pausenanteil eines Workouts aus dem Ergebnis des Moduls, das für es steht; undefined, wenn es nichts darüber sagt. */
export function restOf(entry: HistoryEntry, exercises: readonly Exercise[]): RestResult | undefined {
  const r = mainResult(entry);
  const m = r && linkExercises(entry.workout, exercises).modules[r.moduleIndex];
  const s = m && scoreOf(entry, r);
  if (!s || m.entries.some((e) => e.dose.mode === 'max')) return undefined;
  if (s.kind === 'time' ? s.end !== 'finished' : r.skipped || s.rounds + s.reps === 0) return undefined;
  const total = s.kind === 'time' ? s.ms / 1000 : m.format.kind === 'amrap' ? m.format.durationSec : measuredMs(r) / 1000;
  const { rested, steady } = workedSec(m, byId(exercises), workedIn(entry, r.moduleIndex));
  const sec = total - steady - roundRest(m) * ((roundCount(m) ?? 1) - 1);
  if (rested <= 0 || sec <= 0) return undefined;
  const percent = Math.max(0, Math.round((1 - rested / sec) * 100));
  return percent > MAX_REST_PERCENT ? undefined : { entry, percent };
}

/** Die letzten Ergebnisse, die zählen, neueste zuerst. */
export function restResults(history: readonly HistoryEntry[], exercises: readonly Exercise[]): RestResult[] {
  const out: RestResult[] = [];
  for (const e of history.toSorted((a, b) => b.endedAt - a.endedAt)) {
    const r = restOf(e, exercises);
    if (r) out.push(r);
    if (out.length === MAX_RESULTS) break;
  }
  return out;
}

/** Mittlerer Wert in ganzen Prozent; undefined, solange es zu wenige sind. */
export function learnedRest(results: readonly RestResult[]): number | undefined {
  if (results.length < MIN_RESULTS) return undefined;
  const all = results.map((r) => r.percent).sort((a, b) => a - b);
  const [low = 0, high = 0] = [all[Math.floor((all.length - 1) / 2)], all[Math.floor(all.length / 2)]];
  return Math.round((low + high) / 2);
}
