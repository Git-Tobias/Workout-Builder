import { type ResolvedDose, roundSide } from '../core/timer/dose';
import type { Segment } from '../core/timer/engine';
import { formatClock } from '../core/timer/format';
import type { Entry, Format, Load, Module, Side } from '../core/timer/model';

// Alle Oberflächentexte zum Timer an einem Ort (Doku 16, Ordnerstruktur).

const UNIT: Record<ResolvedDose['measure'], string> = { reps: '', seconds: ' s', calories: ' Cal', meters: ' m' };

/** Zahl vor dem Übungsnamen, z. B. „21“, „200 m“, „Max Cal“. */
export function doseLabel(d: ResolvedDose): string {
  if (d.value === undefined) return d.measure === 'reps' ? 'Max' : `Max${UNIT[d.measure]}`;
  return `${d.value}${UNIT[d.measure]}`;
}

const min = (sec: number) => formatClock(sec * 1000, false);

/** Last kurz: „24 kg“, mit Weste „+10 kg“, mit Band „−10 kg“ (E-124), Double „2 × 16 kg“ (E-127). */
export function kgLabel(load: Load): string | undefined {
  if (load.kg === undefined) return undefined;
  const sign = load.kind === 'added' ? '+' : load.kind === 'assist' ? '−' : '';
  const count = load.count && load.count > 1 ? `${load.count} × ` : '';
  return `${count}${sign}${load.kg} kg`;
}

/** Gerät unter dem Namen (E-127); entfällt nur, wenn der Name schon das Gerät ist (Airbike). */
export function equipLabel(entry: Entry): string | undefined {
  const e = entry.equipment;
  return e && e.toLowerCase() !== entry.name.toLowerCase() ? e : undefined;
}

const SIDE: Record<Side, string> = { L: 'Links', R: 'Rechts' };

/**
 * Seite einseitiger Übungen (E-028, E-127): „je Seite“, „je Seite, abwechselnd“ oder die Seite der Runde.
 * Während einer Haltezeit die laufende Seite, bei zwei Seiten mit „1/2“.
 */
export function sideLabel(entry: Entry, round: number, now?: { side?: Side | undefined; part: number; parts: number }): string | undefined {
  if (!entry.sides) return undefined;
  if (now?.side) return now.parts > 1 ? `${SIDE[now.side]} · ${now.part + 1}/${now.parts}` : SIDE[now.side];
  switch (entry.sides) {
    case 'sequential':
      return 'je Seite';
    case 'alternating':
      return 'je Seite, abwechselnd';
    case 'perRound':
      return SIDE[roundSide(round)];
  }
}

/** Name eines Schritts für Timer ohne Übungen (E-124), z. B. „Work“, „Rest“, „Runde 3“. */
export function stepLabel(seg: Segment, m: Module | undefined): string {
  if (seg.kind === 'prep') return 'Vorbereitung';
  if (seg.kind === 'between') return 'Übergang';
  if (seg.kind === 'rest') return m?.format.kind === 'rest' ? 'Pause' : 'Rest';
  switch (m?.format.kind) {
    case 'intervals':
      return `Work ${seg.round}`;
    case 'amrap':
      return 'AMRAP';
    case 'amrapUntilCap':
      return 'AMRAP Restzeit';
    default:
      return `${T.round} ${seg.round}`;
  }
}

export function formatLabel(f: Format): string {
  switch (f.kind) {
    case 'forTime':
      return f.capSec ? `For Time · Cap ${min(f.capSec)}` : 'For Time';
    case 'amrap':
      return `AMRAP ${min(f.durationSec)}`;
    case 'amrapUntilCap':
      return 'AMRAP in der Restzeit';
    case 'everyX':
      return f.intervalSec === 60 ? `EMOM × ${f.rounds}` : `E${f.intervalSec / 60}MOM × ${f.rounds}`;
    case 'intervals':
      return `${f.rounds} × ${f.workSec}/${f.restSec}`;
    case 'rest':
      return `Pause ${min(f.durationSec)}`;
  }
}

export function moduleHeading(m: Module): string {
  return `${m.role} · ${m.title}`;
}

export const T = {
  start: 'Starten',
  resume: 'Fortsetzen',
  discard: 'Verwerfen',
  running: 'Workout läuft noch',
  prep: 'Gleich geht’s los',
  rest: 'Pause',
  next: 'Gleich',
  pause: 'Pause',
  continue: 'Weiter',
  roundDone: 'Runde fertig',
  roundPlus: 'Runde +1',
  auto: 'Läuft automatisch',
  endModule: 'Modul beenden',
  finish: 'Workout beenden',
  done: 'Geschafft',
  back: 'Zur Übersicht',
  paused: 'Pausiert',
  capLeft: 'Cap noch',
  total: 'Gesamt',
  totalLeft: 'Gesamt noch',
  self: 'selbst',
  steps: 'Schritte',
  toStart: 'Zum Anfang',
  round: 'Runde',
  of: 'von',
  capped: 'Cap erreicht',
  rounds: 'Runden',
  more: 'Mehr',
  undo: 'Runde zurück',
  inPrep: 'in',
  undoLast: 'Letzte Runde zurücknehmen',
  close: 'Schließen',
} as const;
