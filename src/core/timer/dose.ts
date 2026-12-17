import type { Entry, Measure, Module, Side, Workout } from './model';

/** Aufgelöste Dosis eines Eintrags in einer Runde. `value` fehlt bei Max Reps. */
export interface ResolvedDose {
  readonly value?: number;
  readonly measure: Measure;
}

// Sekunden werden auf 5 s gerundet, alles andere auf ganze Zahlen (E-102).
function roundFor(measure: Measure, value: number): number {
  if (measure === 'seconds') return Math.max(5, Math.round(value / 5) * 5);
  return Math.max(1, Math.round(value));
}

/** Rundenzahl eines Moduls: bei For Time mit Schema aus dem Schema, sonst aus dem Format. */
export function roundCount(module: Module): number | undefined {
  const f = module.format;
  switch (f.kind) {
    case 'forTime':
      return Math.max(1, module.schema?.length || f.rounds);
    case 'everyX':
    case 'intervals':
      return Math.max(1, f.rounds);
    default:
      return undefined;
  }
}

/** Schemawert einer Runde (1-basiert). Offene Folgen wiederholen sich (AMRAP mit fester Folge, E-102). */
export function schemaValue(schema: readonly number[], round: number): number | undefined {
  if (schema.length === 0) return undefined;
  return schema[(round - 1) % schema.length];
}

/** Dauer einer Zeit-Übung (Haltezeit, z. B. Plank 30 s) in ms; undefined bei allen anderen. */
export function entryDurationMs(entry: Entry, module: Module, round: number): number | undefined {
  if (entry.measure !== 'seconds') return undefined;
  const v = resolveDose(entry, module, round).value;
  return v === undefined ? undefined : v * 1000;
}

/** Eine Haltezeit mit Vorbereitung davor (E-123); bei einseitigen Übungen mit Seite. */
export interface Part {
  readonly prepMs: number;
  readonly durationMs: number;
  readonly side?: Side;
}

/** Seite einer Runde bei „Seite je Runde wechseln“: ungerade links, gerade rechts. */
export const roundSide = (round: number): Side => (round % 2 === 1 ? 'L' : 'R');

/**
 * Haltezeiten eines Eintrags in einer Runde (leer ohne feste Zeit). Die Dosis gilt je Seite:
 * „nacheinander“ gibt zwei Haltezeiten mit Vorbereitung als Seitenwechsel, „abwechselnd“ eine doppelt so lange.
 * `sideRound` zählt die Runden für „Seite je Runde“; im AMRAP sind das die gezählten Runden, nicht der Abschnitt.
 */
export function entryParts(entry: Entry, module: Module, round: number, sideRound = round): Part[] {
  const d = entryDurationMs(entry, module, round);
  if (d === undefined || d <= 0) return [];
  const prepMs = Math.max(0, entry.prepSec ?? 0) * 1000;
  switch (entry.sides) {
    case 'sequential':
      return [
        { prepMs, durationMs: d, side: 'L' },
        { prepMs, durationMs: d, side: 'R' },
      ];
    case 'perRound':
      return [{ prepMs, durationMs: d, side: roundSide(sideRound) }];
    case 'alternating':
      return [{ prepMs, durationMs: 2 * d }];
    default:
      return [{ prepMs, durationMs: d }];
  }
}

/** Gesamtzeit der Haltezeiten mit Vorbereitung. */
export function partsTotalMs(parts: readonly Part[]): number {
  return parts.reduce((a, p) => a + p.prepMs + p.durationMs, 0);
}

/** Setzt die Standard-Vorbereitung aus den Einstellungen bei allen Zeit-Übungen ohne eigenen Wert (E-123). */
export function withHoldPrep(workout: Workout, prepSec: number): Workout {
  return {
    ...workout,
    modules: workout.modules.map((m) => ({
      ...m,
      entries: m.entries.map((e) => (e.measure === 'seconds' && e.prepSec === undefined ? { ...e, prepSec } : e)),
    })),
  };
}

/**
 * Läuft das Modul nur über Zeit? Dann wählt der Timer die Übungen selbst nacheinander aus.
 * Intervalle sowieso; sonst, wenn jede Übung eine feste Zeit hat. Mit Wdh-Übungen wählt man selbst.
 */
export function isTimeDriven(module: Module): boolean {
  if (module.format.kind === 'intervals') return true;
  if (module.format.kind === 'rest' || module.entries.length === 0) return false;
  return module.entries.every((e) => entryDurationMs(e, module, 1) !== undefined);
}

export function resolveDose(entry: Entry, module: Module, round: number): ResolvedDose {
  const d = entry.dose;
  if (d.mode === 'max') return { measure: entry.measure };
  if (d.mode === 'fixed') return { value: d.value, measure: entry.measure };
  const base = module.schema ? schemaValue(module.schema, round) : undefined;
  if (base === undefined) return { measure: entry.measure };
  return { value: roundFor(entry.measure, base * d.factor), measure: entry.measure };
}
