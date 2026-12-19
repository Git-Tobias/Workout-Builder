// Tempo in der Einheit des Geräts (E-159, Tobi per Karte „Ja, Pace und Split“): Lauf als Pace /km, Rower und SkiErg als
// Split /500 m, BikeErg und Airbike /1000 m, Kalorien als Cal/min. Gespeichert bleibt immer die Menge je 10 s.
import { type Equipment, type Exercise, hasTempo, type TempoMeasure } from '../library/exercise';
import type { Entry } from '../timer/model';
import type { Range } from './ranges';
import { MAX_TEMPO, tempoAt } from './tempo';

/** Wie das Tempo angezeigt und eingegeben wird. */
export type PaceUnit = { kind: 'per10' } | { kind: 'perMin' } | { kind: 'split'; per: 500 | 1000; km: boolean };

const SPLIT: Partial<Record<Equipment, 500 | 1000>> = { run: 1000, rower: 500, skiErg: 500, bikeErg: 1000, airbike: 1000 };

export function paceUnit(equipment: Equipment | undefined, m: TempoMeasure): PaceUnit {
  if (m === 'calories') return { kind: 'perMin' };
  const per = m === 'meters' && equipment ? SPLIT[equipment] : undefined;
  return per ? { kind: 'split', per, km: equipment === 'run' } : { kind: 'per10' };
}

/** Zähler im Steckbrief: Schritt, Grenzen in der Anzeige-Einheit. */
export function paceStepper(u: PaceUnit, m: TempoMeasure): { step: number; min: number; max: number } {
  // Der schnellste Split darf nicht über dem speicherbaren Tempo liegen (B-064): 1.000 m ab 0:50, 500 m ab 0:30.
  if (u.kind === 'split') return { step: 5, min: Math.max(30, Math.ceil((u.per * 10) / MAX_TEMPO / 5) * 5), max: 1200 };
  if (u.kind === 'perMin') return { step: 1, min: 1, max: 120 };
  return { step: 0.5, min: 0.5, max: m === 'meters' ? 200 : 60 };
}

/** Menge je 10 s → Anzeige (Sekunden je Strecke, Cal je Minute oder unverändert). */
export function toPace(u: PaceUnit, per10: number): number {
  if (u.kind === 'split') return Math.round((u.per * 10) / per10);
  if (u.kind === 'perMin') return Math.round(per10 * 6 * 10) / 10;
  return per10;
}

/** Anzeige → Menge je 10 s, so wie sie gespeichert wird. */
export function fromPace(u: PaceUnit, shown: number): number {
  if (u.kind === 'split') return (u.per * 10) / shown;
  if (u.kind === 'perMin') return shown / 6;
  return shown;
}

/** Geschätzte Sekunden für eine Menge in einer Messart mit Tempo je 10 s. */
export const secondsFor = (amount: number, per10: number): number => (amount / per10) * 10;

/** Pace eines Eintrags für Editor und Timer, nur wo das Gerät eine eigene Einheit hat (Lauf, Ergometer, Cal). */
export function entryPace(
  ex: Exercise | undefined,
  e: Pick<Entry, 'measure' | 'load'>,
): { unit: PaceUnit; measure: TempoMeasure; per10: number } | undefined {
  if (!ex || !hasTempo(e.measure)) return undefined;
  const unit = paceUnit(ex.equipment, e.measure);
  if (unit.kind === 'per10') return undefined;
  const range = e.load?.range?.toLowerCase() as Range | undefined;
  return { unit, measure: e.measure, per10: tempoAt(ex, e.measure, range) };
}
