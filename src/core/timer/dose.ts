import type { Entry, Format, Insert, Measure, Module, Side, Workout } from './model';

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
      return Math.max(1, f.rounds);
    case 'intervals':
      // Eine Stufe hat jede Zeile des Timers einmal.
      return Math.max(1, f.stepSec ? f.rounds * Math.max(1, splitEntries(module).length) : f.rounds);
    default:
      return undefined;
  }
}

/** Pause zwischen den Runden eines For Time in s, 0 = keine; bei einer Runde gibt es kein Dazwischen (E-186). */
export function roundRest(module: Module): number {
  const f = module.format;
  return f.kind === 'forTime' && (roundCount(module) ?? 1) > 1 ? (f.roundRestSec ?? 0) : 0;
}

type Intervals = Extract<Format, { kind: 'intervals' }>;

/** Kürzer wird keine Arbeit und keine Zeit-Übung. */
export const MIN_WORK_SEC = 5;

/** Arbeit in s beim `turn`-ten Einsatz jeder Übung, also in dieser Stufe (E-265). */
export const workIn = (f: Intervals, turn: number): number => Math.max(MIN_WORK_SEC, f.workSec + (turn - 1) * (f.stepSec ?? 0));

/** Die Arbeit aller Stufen; ohne `stepSec` nur die eine. */
export const workSteps = (f: Intervals): number[] => Array.from({ length: f.stepSec ? f.rounds : 1 }, (_, i) => workIn(f, i + 1));

/** Schemawert einer Runde (1-basiert). Offene Folgen wiederholen sich (AMRAP mit fester Folge, E-102). */
function schemaValue(schema: readonly number[], round: number): number | undefined {
  if (schema.length === 0) return undefined;
  return schema[(round - 1) % schema.length];
}

// —— Einschub (E-264) ——

export type InsertEntry = Entry & { readonly insert: Insert };
const isInsert = (e: Entry): e is InsertEntry => e.insert !== undefined;

/** Einschübe gibt es, wo die Uhr durchläuft; EMOM und Intervalle haben eigene Fenster. */
export const allowsInsert = (kind: Format['kind']): boolean => kind === 'forTime' || kind === 'amrap' || kind === 'amrapUntilCap';

/** Der Einschub des Moduls. */
export const insertOf = (m: Module): InsertEntry | undefined => m.entries.find(isInsert);

/** Das Modul mit dem, was in jeder Runde drankommt, ohne den Einschub. Er steht am Ende, die Stellen der anderen bleiben also. */
export const roundModule = (m: Module): Module => (insertOf(m) ? { ...m, entries: m.entries.filter((e) => !isInsert(e)) } : m);

/** Einschübe in `sec` Sekunden: der erste nach einem Abstand, keiner genau am Ende. */
export const insertsIn = ({ insert }: InsertEntry, sec: number): number => Math.max(0, Math.ceil(sec / insert.everySec) - 1);

/** So lange steht im Timer „jetzt“: geschätzt, aber vor dem nächsten ist wieder Zeit für die Runde. */
export const insertSec = ({ everySec }: Insert, sec: number): number => Math.min(Math.max(5, Math.round(sec)), everySec - 5);

/** Dauer einer Zeit-Übung (Haltezeit, z. B. Plank 30 s) in ms; undefined bei allen anderen. */
function entryDurationMs(entry: Entry, module: Module, round: number): number | undefined {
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

/** Laufen die Übungen reihum, je Runde eine? Intervalle immer, ein EMOM im Wechsel (E-255). */
export const takesTurns = ({ format: f }: Pick<Module, 'format'>): boolean => f.kind === 'intervals' || (f.kind === 'everyX' && !!f.turns);

/** Übung, die in dieser Runde dran ist; undefined, wenn die Runde alle Übungen hat. */
export const turnIndex = (module: Module, round: number): number | undefined =>
  takesTurns(module) && module.entries.length ? (round - 1) % module.entries.length : undefined;

/**
 * Wie oft eine Übung bis zu dieser Runde dran war; ohne Reihum ist es die Runde selbst. Für „Seite je Runde“ (B-106) und
 * die Stufe des Schemas, damit beide mit jedem Einsatz der Übung weitergehen.
 */
export const turnOf = (module: Module, round: number): number =>
  takesTurns(module) && module.entries.length ? Math.ceil(round / module.entries.length) : round;

/**
 * Reihum: der wievielte Einsatz als Nächstes für die Übung `index` kommt, von Runde `round` aus gesehen.
 * Kommt keiner mehr, bleibt es beim letzten.
 */
export function nextTurn(module: Module, round: number, index: number): number {
  const n = module.entries.length;
  const next = round + ((index - ((round - 1) % n) + n) % n);
  return Math.max(1, turnOf(module, next > (roundCount(module) ?? next) ? next - n : next));
}

/**
 * Der wievielte Schritt des Gewichts beim `turn`-ten Einsatz gilt (E-262), ab 1: mit Schema die Stufe, sonst der Einsatz;
 * nach dem letzten bleibt es dabei. Ohne Steigerung immer 1.
 */
export function stepOf(entry: Entry, module: Module, turn: number): number {
  if (!entry.ramp) return 1;
  const n = module.schema?.length;
  return Math.min(n ? ((turn - 1) % n) + 1 : turn, entry.ramp.steps.length + 1);
}

/** Der Eintrag mit Last und Gerät dieses Einsatzes; Runde und Einsatz wie bei `resolveDose`. */
export function entryIn(entry: Entry, module: Module, turn: number): Entry {
  const step = entry.ramp?.steps[stepOf(entry, module, turn) - 2];
  if (!step) return entry;
  const { equipment: _, ...rest } = entry;
  return { ...rest, ...step };
}

/** Seite einer Runde bei „Seite je Runde wechseln“: ungerade links, gerade rechts. */
export const roundSide = (round: number): Side => (round % 2 === 1 ? 'L' : 'R');

/** Feste Seite einer Zeile (aus „nacheinander“, E-128) oder die Seite der Runde bei „Seite je Runde“. */
export const entrySide = (entry: Entry, round: number): Side | undefined =>
  entry.side ?? (entry.sides === 'perRound' ? roundSide(round) : undefined);

/**
 * Haltezeit eines Eintrags in einer Runde (fehlt ohne feste Zeit). Die Dosis gilt je Seite, „abwechselnd“
 * dauert deshalb doppelt so lang. `sideRound` zählt die Runden für „Seite je Runde“; im AMRAP sind das
 * die gezählten Runden, nicht der Abschnitt. „Nacheinander“ ist schon in zwei Zeilen geteilt (`splitSides`).
 */
export function entryHold(entry: Entry, module: Module, round: number, sideRound = round): Part | undefined {
  const d = entryDurationMs(entry, module, round);
  if (d === undefined || d <= 0) return undefined;
  const prepMs = Math.max(0, entry.prepSec ?? 0) * 1000;
  if (entry.sides === 'alternating') return { prepMs, durationMs: 2 * d };
  const side = entrySide(entry, sideRound);
  return side ? { prepMs, durationMs: d, side } : { prepMs, durationMs: d };
}

/**
 * „Erst links, dann rechts“ wird zu zwei Zeilen mit fester Seite (E-128): Man sieht sofort, dass beide
 * Seiten drankommen, und Fokus, Antippen und das Weiter nach einer Zeit-Übung gelten je Seite.
 */
export const splitSides = (workout: Workout): Workout => ({
  ...workout,
  modules: workout.modules.map((m) => ({ ...m, entries: splitEntries(m) })),
});

/** Die Zeilen eines Moduls mit eigener Zeile je Seite bei „nacheinander“; ein Einschub bleibt eine Zeile. */
export const splitEntries = (m: Module): Entry[] =>
  m.entries.flatMap((e) => {
    if (e.sides !== 'sequential' || e.insert) return [e];
    const { sides: _, ...rest } = e;
    return (['L', 'R'] as const).map((side) => ({ ...rest, id: `${e.id}-${side}`, side }));
  });

/** Kennung der Übung im Workout; die Zeile einer Seite gehört zu ihr. */
export const sourceId = (e: Entry): string => (e.side ? e.id.slice(0, -`-${e.side}`.length) : e.id);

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

/** Gibt die Uhr die Dauer vor (AMRAP, EMOM, Intervalle, Pause)? Bei For Time und AMRAP in der Restzeit ist sie geschätzt. */
export const isFixedTime = (m: Pick<Module, 'format'>): boolean => m.format.kind !== 'forTime' && m.format.kind !== 'amrapUntilCap';

/**
 * Läuft das Modul nur über Zeit? Dann wählt der Timer die Übungen selbst nacheinander aus.
 * Intervalle sowieso; sonst, wenn jede Übung eine feste Zeit hat. Mit Wdh-Übungen wählt man selbst.
 */
export function isTimeDriven(module: Module): boolean {
  if (module.format.kind === 'intervals') return true;
  const { entries } = roundModule(module);
  if (module.format.kind === 'rest' || entries.length === 0) return false;
  return entries.every((e) => entryDurationMs(e, module, 1) !== undefined);
}

/** In Intervallen gibt der Timer die Zeit vor: Eine Zeit-Übung dauert so lange wie die Arbeit (B-107), egal was eingetragen ist. */
export const timerSets = (e: Entry, { format }: Module): boolean => e.measure === 'seconds' && format.kind === 'intervals';

export function resolveDose(entry: Entry, module: Module, round: number): ResolvedDose {
  const d = entry.dose;
  // Hier je Einsatz.
  if (module.format.kind === 'intervals' && timerSets(entry, module)) return { value: workIn(module.format, round), measure: 'seconds' };
  if (d.mode === 'max') return { measure: entry.measure };
  if (d.mode === 'fixed') return { value: d.value, measure: entry.measure };
  const base = module.schema ? schemaValue(module.schema, round) : undefined;
  if (base === undefined) return { measure: entry.measure };
  return { value: roundFor(entry.measure, base * d.factor), measure: entry.measure };
}
