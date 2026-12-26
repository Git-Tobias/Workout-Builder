// Wie weit ein Modul wirklich lief (B-131): Ergebnis des Timers plus alles, was in „Danach“ korrigiert ist. Steht vor Bewertung
// und Verlauf, die beide damit rechnen.
import { insertOf, insertsIn, roundCount } from '../timer/dose';
import type { ModuleResult } from '../timer/engine';
import type { Module } from '../timer/model';
import type { Worked } from './balance';
import type { Review } from './review';
import { adjustKey } from './used-load';

/** Zeit eines Moduls, wie der Timer sie gemessen hat. */
export const measuredMs = (r: ModuleResult): number => r.endMs - r.startMs;

export type Times = Pick<Review, 'times'>;

/** Die selbst eingetragene Zeit (E-257). Es gibt sie nur bei For Time: Dort steht fest, wie viele Runden dann geschafft sind. */
export const ownMs = (m: Module | undefined, r: ModuleResult, c: Times | undefined): number | undefined =>
  m?.format.kind === 'forTime' ? c?.times?.[r.moduleIndex] : undefined;

export const roundsKind = (m: Module) => m.format.kind === 'amrap' || m.format.kind === 'amrapUntilCap';

/** Korrekturen aus „Danach“ (E-205). */
export type Corrections = Partial<Pick<Review, 'rounds' | 'extraReps' | 'times' | 'adjust' | 'guesses' | 'loads'>>;

/** Runden nach dem Timer: bei AMRAP die getippten, sonst alle; nach Cap oder vorzeitigem Ende nur die abgeschlossenen. */
function timedRounds(m: Module, r: ModuleResult): number {
  if (roundsKind(m)) return r.rounds;
  const all = roundCount(m) ?? 0;
  if (!r.capped && !r.skipped) return all;
  if (r.windowsDone !== undefined) return r.windowsDone;
  // Ältere Einträge kennen nur die Zeit.
  const f = m.format;
  const sec = measuredMs(r) / 1000;
  if (f.kind === 'everyX') return Math.min(all, Math.floor(sec / f.intervalSec));
  // Die Pause nach der Arbeit gehört nicht mehr zur Runde.
  if (f.kind === 'intervals') return Math.min(all, Math.floor((sec + f.restSec) / (f.workSec + f.restSec)));
  return Math.min(all, r.splitsMs.length);
}

/**
 * Wie weit ein Modul wirklich lief (B-131): Runden aus dem Timer oder von Hand korrigiert, dazu Wdh der angefangenen Runde und
 * Abweichungen je Übung (E-205).
 */
export function workedOf(m: Module, r: ModuleResult, c: Corrections): Worked {
  const all = roundCount(m) ?? Number.POSITIVE_INFINITY;
  // Wer eine Zeit einträgt, ist fertig geworden; zum Abbruch eingetragene Runden zählen erst wieder ohne sie (E-257).
  const own = ownMs(m, r, c);
  const finished = own !== undefined;
  const insert = insertOf(m);
  const rounds = finished ? all : Math.min(all, c.rounds?.[r.moduleIndex] ?? timedRounds(m, r));
  return {
    rounds,
    ...(insert ? { inserts: finished ? insertsIn(insert, own / 1000) : (r.inserts ?? 0) } : {}),
    // Ist keine Runde mehr offen, gibt es auch keine angefangene.
    ...(rounds < all ? { extraReps: c.extraReps?.[r.moduleIndex] ?? 0 } : {}),
    ...(c.adjust ? { adjust: (id: string) => c.adjust?.[adjustKey(r.moduleIndex, id)] ?? 0 } : {}),
    ...(c.loads ? { load: (id: string, step?: number) => c.loads?.[adjustKey(r.moduleIndex, id, step)] } : {}),
    ...(c.guesses ? { guess: (id: string) => c.guesses?.[adjustKey(r.moduleIndex, id)] } : {}),
  };
}
