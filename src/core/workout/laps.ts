// Rundenzeiten auswerten (FA-81, E-289): schnellste, langsamste und ob man zum Ende langsamer wurde. Verglichen wird nur, was
// vergleichbar ist: Runden mit gleicher Arbeit, bei einem Schema im Verhältnis zur Menge der Stufe.
import { insertOf, isTimeDriven, resolveDose, roundModule } from '../timer/dose';
import { lapsOf, type ModuleResult } from '../timer/engine';
import type { Module } from '../timer/model';

/** Darunter ist es gleichmäßig: So viel schwankt auch, wann man auf „Runde fertig“ tippt. */
const EVEN = 0.05;
/** Kürzer als dieser Teil der mittleren Runde ist keine Runde, sondern ein nachgeholter Tipp. */
const SLIP = 1 / 3;
/** Bei zwei Runden stehen beide Zeiten schon über ihren Balken; erst ab drei sagt „zum Ende“ etwas. */
const MIN_LAPS = 3;

export interface Lap {
  readonly ms: number;
  /** Stufe des Schemas, z. B. 21. */
  readonly step?: number;
}

export interface Pacing {
  /** Stellen in der Liste; fehlen, wenn die Runden verschieden groß sind oder alle gleich lang. */
  readonly fastest?: number;
  readonly slowest?: number;
  readonly trend: 'even' | 'slower' | 'faster';
  /** Zweite Hälfte gegen erste, je Runde; bei einem Schema fehlt es, dort zählt der Anteil. */
  readonly byMs?: number;
  readonly byShare: number;
}

export interface Laps {
  readonly laps: readonly Lap[];
  /** Fehlt, wenn sich die Runden nicht vergleichen lassen oder nicht sauber getippt sind. */
  readonly pacing?: Pacing;
}

/** Arbeit je Runde im Vergleich, `undefined`, wenn die Runden verschiedene Aufgaben sind. */
function workOf(m: Module, r: ModuleResult, count: number): number[] | undefined {
  // Läuft die Uhr von selbst weiter, sind alle Runden gleich lang; steigt das Gewicht, sollen sie länger werden.
  if (isTimeDriven(m) || (insertOf(m) && r.inserts) || m.entries.some((e) => e.ramp)) return undefined;
  const { entries } = roundModule(m);
  if (entries.some((e) => e.dose.mode === 'max')) return undefined;
  const steps = m.schema ?? [];
  if (!entries.some((e) => e.dose.mode === 'schema') || new Set(steps).size < 2) return Array.from({ length: count }, () => 1);
  // Kommt neben der Stufe etwas Festes dazu, wächst die Runde nicht mit ihr.
  if (!entries.every((e) => e.dose.mode === 'schema')) return undefined;
  // Anteil jeder Runde an der Menge der Übung, gerundet wie im Timer (B-266): 21-15-9 × 0,5 sind 11, 8 und 5.
  const shares = entries.map((e) => {
    const amounts = Array.from({ length: count }, (_, i) => resolveDose(e, m, i + 1).value ?? 0);
    const all = sum(amounts);
    return amounts.map((x) => x / all);
  });
  const work = Array.from({ length: count }, (_, i) => sum(shares.map((s) => s[i] ?? 0)) / shares.length);
  // Rundet eine Übung merklich anders als die übrigen, hinge das Urteil davon ab, welche länger dauert.
  return shares.every((s) => s.every((x, i) => Math.abs(x / (work[i] ?? 1) - 1) <= EVEN / 2)) ? work : undefined;
}

const sum = (list: readonly number[]) => list.reduce((a, b) => a + b, 0);
const median = (list: readonly number[]) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)] ?? 0;

function pacingOf(ms: readonly number[], work: readonly number[]): Pacing | undefined {
  if (ms.length < MIN_LAPS) return undefined;
  const pace = ms.map((x, i) => x / (work[i] ?? 1));
  if (Math.min(...pace) < median(pace) * SLIP) return undefined;
  const half = Math.floor(ms.length / 2);
  const early = sum(ms.slice(0, half)) / sum(work.slice(0, half));
  const late = sum(ms.slice(-half)) / sum(work.slice(-half));
  const byShare = late / early - 1;
  const trend = Math.abs(byShare) < EVEN ? 'even' : byShare > 0 ? 'slower' : 'faster';
  if (new Set(work).size > 1) return { trend, byShare };
  // Verglichen wird, was man sieht: ganze Sekunden.
  const shown = ms.map((x) => Math.floor(x / 1000));
  const [min, max] = [Math.min(...shown), Math.max(...shown)];
  return { trend, byShare, byMs: late - early, ...(min < max ? { fastest: shown.indexOf(min), slowest: shown.indexOf(max) } : {}) };
}

/** Zeiten der getippten Runden eines Moduls; `rounds` sind die, die es am Ende waren (E-205). Eine einzelne Runde ist keine Liste. */
export function lapsIn(m: Module, r: ModuleResult, rounds: number): Laps | undefined {
  const ms = lapsOf(r);
  if (ms.length < 2) return undefined;
  const steps = m.entries.some((e) => e.dose.mode === 'schema') ? m.schema : undefined;
  const laps = ms.map((x, i): Lap => {
    const step = steps?.[i % steps.length];
    return { ms: x, ...(step === undefined ? {} : { step }) };
  });
  // Wer die Runden korrigiert, hat einmal zu viel oder zu wenig getippt: Dann steckt in einer Zeit mehr als eine Runde.
  const work = rounds === ms.length ? workOf(m, r, ms.length) : undefined;
  const pacing = work && pacingOf(ms, work);
  return { laps, ...(pacing ? { pacing } : {}) };
}
