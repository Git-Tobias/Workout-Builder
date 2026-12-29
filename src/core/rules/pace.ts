// Tempo in seiner Einheit (E-159, E-160, E-169): min/km, min/500 m, min/1000 m, cal/min, cal/h, sonst je 10 s.
// Gespeichert bleibt immer die Menge je 10 s.
import { type Exercise, hasTempo, kindOf, MAX_TEMPO, measureOfKind, type TempoMeasure } from '../library/exercise';
import type { Entry, Target, TempoKind } from '../timer/model';
import type { Range } from './ranges';
import { tempoAt } from './tempo';

/** Wie das Tempo angezeigt und eingegeben wird. */
export type PaceUnit = { kind: 'per10' } | { kind: 'perMin' } | { kind: 'perHour' } | { kind: 'split'; per: 500 | 1000; km: boolean };

export function paceUnit(k: TempoKind): PaceUnit {
  if (k === 'calories') return { kind: 'perMin' };
  if (k === 'calHour') return { kind: 'perHour' };
  if (k === 'pace') return { kind: 'split', per: 1000, km: true };
  if (k === 'split500') return { kind: 'split', per: 500, km: false };
  if (k === 'split1000') return { kind: 'split', per: 1000, km: false };
  return { kind: 'per10' };
}

/** Einheit für eine Messart der Übung; ohne gewähltes Tempo je 10 s (Meter) bzw. cal/min. */
export const paceUnitOf = (e: Pick<Exercise, 'tempi'>, m: TempoMeasure): PaceUnit => paceUnit(kindOf(e, m) ?? m);

/** Zähler im Steckbrief: Schritt, Grenzen in der Anzeige-Einheit; `whole` false: Kommazahlen trotz ganzer Schritte (E-318). */
export function paceStepper(u: PaceUnit, m: TempoMeasure): { step: number; min: number; max: number; whole?: boolean } {
  // Der schnellste Split darf nicht über dem speicherbaren Tempo liegen (B-064): 1.000 m ab 0:50, 500 m ab 0:30.
  if (u.kind === 'split') return { step: 5, min: Math.max(30, Math.ceil((u.per * 10) / MAX_TEMPO / 5) * 5), max: 1200 };
  if (u.kind === 'perMin') return { step: 1, min: 1, max: 120, whole: false };
  if (u.kind === 'perHour') return { step: 10, min: 10, max: 7200 };
  return { step: 0.5, min: 0.5, max: m === 'meters' ? 200 : 60 };
}

/** Menge je 10 s → Anzeige (Sekunden je Strecke, cal je Minute bzw. Stunde oder unverändert). */
export function toPace(u: PaceUnit, per10: number): number {
  if (u.kind === 'split') return Math.round((u.per * 10) / per10);
  if (u.kind === 'perMin') return Math.round(per10 * 6 * 10) / 10;
  if (u.kind === 'perHour') return Math.round(per10 * 360);
  return per10;
}

/** Anzeige → Menge je 10 s, so wie sie gespeichert wird; cal/min auf eine Stelle, wie `toPace` sie zeigt. */
export function fromPace(u: PaceUnit, shown: number): number {
  if (u.kind === 'split') return (u.per * 10) / shown;
  if (u.kind === 'perMin') return Math.round(shown * 10) / 60;
  if (u.kind === 'perHour') return shown / 360;
  return shown;
}

/** Geschätzte Sekunden für eine Menge in einer Messart mit Tempo je 10 s. */
export const secondsFor = (amount: number, per10: number): number => (amount / per10) * 10;

/**
 * Tempo eines Eintrags für Editor und Bilanz: das Ziel-Tempo, wenn es in der Einheit des Eintrags zählt, sonst das
 * Tempo aus dem Steckbrief. Nur bei Meter und Cal (bei Wdh rechnet die Bilanz wie bisher).
 */
export function entryPace(
  ex: Exercise | undefined,
  e: Pick<Entry, 'measure' | 'load' | 'target'>,
): { unit: PaceUnit; measure: TempoMeasure; per10: number } | undefined {
  if (!hasTempo(e.measure) || e.measure === 'reps') return undefined;
  const m = e.measure;
  if (e.target && measureOfKind(e.target.kind) === m) return { unit: paceUnit(e.target.kind), measure: m, per10: e.target.per10 };
  if (!ex) return undefined;
  const range = e.load?.range?.toLowerCase() as Range | undefined;
  return { unit: paceUnitOf(ex, m), measure: m, per10: tempoAt(ex, m, range) };
}

/** Ziel-Tempo für den Timer: Einheit und Wert (E-160). */
export const targetUnit = (t: Target): { unit: PaceUnit; measure: TempoMeasure } => ({
  unit: paceUnit(t.kind),
  measure: measureOfKind(t.kind),
});
