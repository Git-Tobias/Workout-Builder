// Workout bauen (Doku 15): reine Funktionen, die ein Workout verändern und prüfen; die Bilanz steht in balance.ts.
import { type ExtraPick, extraGear, extraKind, roundExtra } from '../equipment/extra';
import { around, loadsOf, roundAt } from '../equipment/loads';
import { type Gaps, type Gear, gapsAt, gearFor, type Location } from '../equipment/location';
import {
  byId,
  type Exercise,
  extrasOf,
  followsBody,
  hasRanges,
  hasWeights,
  isUnilateral,
  MAX_KG,
  oneRmOf,
  standardMeasureOf,
  takesMaxReps,
} from '../library/exercise';
import { findExercise } from '../library/match';
import { MAX_REPS, percentFor, roundDown } from '../rules/nuzzo';
import { rangeForReps } from '../rules/ranges';
import {
  allowsInsert,
  entryIn,
  insertOf,
  MIN_WORK_SEC,
  resolveDose,
  roundCount,
  roundModule,
  splitEntries,
  takesTurns,
  turnOf,
} from '../timer/dose';
import type { DoseSpec, Entry, Format, Load, Measure, Module, RampStep, Transition, Workout, WorkRange } from '../timer/model';
import { bodyKg, loadFromTotal, totalOf } from './body';
import { MAX_ENTRIES, MAX_MODULES, MAX_ROUNDS, MAX_STEPS, type StoredWorkout } from './schema';
import { signedKg } from './used-load';

export { MAX_ENTRIES, MAX_MODULES };

/** Rollen eines Moduls zur Wahl (Doku 15, Tabelle Module). Der erste „Hauptteil“ steht für das Ergebnis (verlauf.md), „leichte“ zählen anders (`isEasy`). */
export const ROLES = ['Warm-up', 'Buy-in', 'Hauptteil', 'Finisher', 'Buy-out', 'Cool-down'] as const;
/** Warm-up und Cool-down (E-277): Sie zählen zu Dauer und Belastung, aber zu keinem Muster, und beschreiben das Workout nicht. */
export const isEasy = (m: Module): boolean => m.role === 'Warm-up' || m.role === 'Cool-down';
/** Die Module, die ein Workout ausmachen. */
export const mainModules = (w: Workout): readonly Module[] => w.modules.filter((m) => !isEasy(m));
/** Nur Warm-up und Cool-down, auch mit Pausen (E-338): macht man vor oder nach etwas anderem, zählt in keiner Statistik. */
export const onlyEasy = (w: Workout): boolean => w.modules.some(isEasy) && mainModules(w).every((m) => m.format.kind === 'rest');
/** Rolle, die genau der Timer „Pause“ hat (B-109). */
const REST_ROLE = 'Pause';

export const FORMAT_KINDS = ['forTime', 'amrap', 'everyX', 'intervals', 'rest', 'amrapUntilCap'] as const;
export type FormatKind = (typeof FORMAT_KINDS)[number];

/** Startwerte je Format: etablierte Standards (Tabata 20/10 × 8, EMOM 10, AMRAP 12, Pause 2 min). */
export function defaultFormat(kind: FormatKind): Format {
  switch (kind) {
    case 'forTime':
      return { kind, rounds: 3 };
    case 'amrap':
      return { kind, durationSec: 12 * 60 };
    case 'everyX':
      return { kind, intervalSec: 60, rounds: 10 };
    case 'intervals':
      return { kind, workSec: 20, restSec: 10, rounds: 8, skipLastRest: true };
    case 'rest':
      return { kind, durationSec: 120 };
    case 'amrapUntilCap':
      return { kind };
  }
}

export const DIRECT: Transition = { kind: 'direct' };

export function newModule(id: string, role: string = 'Hauptteil', kind: FormatKind = 'amrap'): Module {
  return { id, role: kind === 'rest' ? REST_ROLE : role, title: '', format: defaultFormat(kind), entries: [], transition: DIRECT };
}

export function newWorkout(id: string, moduleId: string, now: number): StoredWorkout {
  return { id, name: '', modules: [newModule(moduleId)], status: 'draft', updatedAt: now, v: 1 };
}

/** Schema gibt es bei For Time, AMRAP und EMOM; Intervalle geben die Zeit vor (Doku 15). */
export const allowsSchema = (kind: FormatKind): boolean => kind !== 'rest' && kind !== 'intervals';

/**
 * Format wechseln: Schema und Übungen bleiben, nur was das neue Format nicht kennt, fällt weg. In Intervallen wird aus
 * dem Schema Max, zurück aus Max wieder eine Menge (B-108).
 */
export function withFormat(m: Module, kind: FormatKind): Module {
  if (kind === 'rest') {
    const { schema: _, ...rest } = m;
    return { ...rest, role: REST_ROLE, format: defaultFormat(kind), entries: [] };
  }
  const role = m.format.kind === 'rest' && m.role === REST_ROLE ? 'Hauptteil' : m.role;
  const base = withSchemaRounds({ ...(allowsSchema(kind) ? m : withoutSchema(m)), role, format: defaultFormat(kind) });
  const entries = m.entries.map((e, i): Entry => {
    if (kind === 'intervals') return e.dose.mode === 'schema' || e.measure === 'seconds' ? { ...e, dose: { mode: 'max' } } : e;
    if (m.format.kind === 'intervals' && e.dose.mode === 'max') return { ...e, dose: defaultDose(e.measure, base) };
    return base.entries[i] ?? e;
  });
  return { ...base, entries };
}

/** Wdh und Kalorien folgen einem Schema; Strecke und Zeit haben eine eigene Menge (200 m je Runde, B-108). */
const followsSchema = (measure: Measure): boolean => measure === 'reps' || measure === 'calories';

/** Dosis, mit der ein Eintrag in diesem Modul startet (Doku 15 „Vorbelegung“). */
export function defaultDose(measure: Measure, m: Module): DoseSpec {
  if (m.format.kind === 'intervals') return { mode: 'max' };
  return m.schema?.length && followsSchema(measure) ? { mode: 'schema', factor: 1 } : { mode: 'fixed', value: DEFAULT_VALUE[measure] };
}

/** Bei For Time gibt das Schema die Runden vor; `rounds` steht gleich, damit beide sich nie widersprechen (B-148). */
const withSchemaRounds = (m: Module): Module =>
  m.format.kind === 'forTime' && m.schema?.length ? { ...m, format: { ...m.format, rounds: m.schema.length } } : m;

function withoutSchema(m: Module): Module {
  const { schema, ...rest } = m;
  // Die Rundenzahl kam aus dem Schema und bleibt.
  const format = m.format.kind === 'forTime' && schema?.length ? { ...m.format, rounds: schema.length } : m.format;
  return { ...rest, format, entries: m.entries.map((e) => fitDose(e, m, rest)) };
}

/**
 * Schema des Moduls setzen oder entfernen (B-108): Ein neues gilt sofort für alle Übungen mit Wdh oder Kalorien und fester
 * Menge; beim Ändern bleiben eigene Mengen stehen. Ohne Schema bekommt jede Übung ihre mittlere Menge.
 */
export function withSchema(m: Module, schema: readonly number[] | undefined): Module {
  if (!schema?.length) return m.schema ? withoutSchema(m) : m;
  if (m.schema?.length) return withSchemaRounds({ ...m, schema });
  const entries = m.entries.map(
    (e): Entry => (e.dose.mode === 'fixed' && followsSchema(e.measure) && !e.insert ? { ...e, dose: { mode: 'schema', factor: 1 } } : e),
  );
  return withSchemaRounds({ ...m, schema, entries });
}

// —— Arbeit je Runde (E-265) ——

type Intervals = Extract<Format, { kind: 'intervals' }>;
export const MAX_WORK_SEC = 3600;
const WORK_STEP = 15;

/** Wie viele Sekunden die Arbeit in dieser Richtung noch länger bzw. kürzer werden kann. */
const workRoom = (workSec: number, by: number): number => (by < 0 ? workSec - MIN_WORK_SEC : MAX_WORK_SEC - workSec);
export const canStepWork = (f: Intervals, by: -1 | 1): boolean => workRoom(f.workSec, by) >= 5;

/** Grenzen, in denen jede Stufe eine gültige Zeit hat; jede gilt bei den aktuellen Werten der anderen. */
export function workLimits(f: Intervals, stepSec: number) {
  const n = f.rounds - 1;
  const room = workRoom(f.workSec, stepSec);
  const [less, more] = stepSec < 0 ? [-stepSec * n, 0] : [0, stepSec * n];
  return {
    minWork: MIN_WORK_SEC + less,
    maxWork: MAX_WORK_SEC - more,
    maxStep: Math.floor(room / Math.max(1, n)),
    maxStages: Math.min(MAX_STEPS, Math.floor(room / Math.abs(stepSec)) + 1),
  };
}

/** Arbeit je Stufe länger (1) oder kürzer (−1), 0 = gleich. Die Runden bleiben, soweit sie in ganzen Stufen aufgehen. */
export function withWorkStep(m: Module, f: Intervals, by: -1 | 0 | 1): Format {
  const { stepSec, ...same } = f;
  const rounds = roundCount(m) ?? f.rounds;
  if (!by) return { ...same, rounds: Math.min(MAX_ROUNDS, rounds) };
  const stages = stepSec ? f.rounds : Math.min(MAX_STEPS, Math.max(2, Math.round(rounds / Math.max(1, splitEntries(m).length))));
  const room = workRoom(f.workSec, by);
  const step = Math.min(WORK_STEP, Math.max(5, Math.floor(room / (stages - 1) / 5) * 5));
  return { ...same, stepSec: by * step, rounds: Math.min(stages, Math.floor(room / step) + 1) };
}

// —— Einschub (E-264) ——

/** Vorbelegung: so oft kommt ein neuer Einschub. */
export const INSERT_SEC = 240;

/** Macht aus einem Eintrag einen Einschub: immer mit fester Menge und einem Gewicht. */
export function asInsert(e: Entry, m: Module, everySec = INSERT_SEC): Entry {
  const { ramp: _, ...rest } = e;
  const fixed = fitDose(rest, m, { ...m, schema: [] });
  return {
    ...fixed,
    dose: fixed.dose.mode === 'fixed' ? fixed.dose : { mode: 'fixed', value: DEFAULT_VALUE[e.measure] },
    insert: { everySec },
  };
}

/**
 * Höchstens ein Einschub, und der steht am Ende. Jeder weitere und alle in einem Timer mit eigenen Fenstern sind normale Übungen.
 */
export function withInsertLast(m: Module): Module {
  const inserts = m.entries.filter((e) => e.insert);
  if (!inserts.length) return m;
  const kept = allowsInsert(m.format.kind) ? inserts[0] : undefined;
  if (kept && inserts.length === 1 && m.entries.at(-1) === kept) return m;
  const plain = m.entries.flatMap((e): Entry[] => {
    if (e === kept) return [];
    const { insert: _, ...rest } = e;
    return [rest];
  });
  return { ...m, entries: kept ? [...plain, kept] : plain };
}

/** „AMRAP in der Restzeit“ geht nur direkt nach einem For Time mit Cap (gemeinsame Uhr, E-102). */
export function canShareCap(w: Workout, index: number): boolean {
  const prev = w.modules[index - 1];
  return prev?.format.kind === 'forTime' && !!prev.format.capSec;
}

/** Schritt von − und + je Messart, beim Planen wie beim Anpassen des Ergebnisses. */
export const AMOUNT_STEP: Readonly<Record<Measure, number>> = { reps: 1, seconds: 5, calories: 1, meters: 10 };
/** Standarddosis je Messart, solange es kein „letztes Mal“ gibt (Doku 15 „Vorbelegung“). */
export const DEFAULT_VALUE: Record<Measure, number> = { reps: 10, seconds: 30, calories: 15, meters: 200 };

const WORK_RANGE: Record<ReturnType<typeof rangeForReps>, WorkRange> = {
  heavy: 'Heavy',
  moderate: 'Moderate',
  light: 'Light',
  volume: 'Volume',
};

/** Arbeitsgewicht-Bereich zu Wdh je Satz (E-071, E-126). */
const workRangeFor = (reps: number): WorkRange => WORK_RANGE[rangeForReps(reps)];

/** Wdh je Satz eines Eintrags: feste Dosis oder jeder Schemawert; Max Reps hat keine. */
export function repsOf(e: Entry, m: Module): number[] {
  if (e.measure !== 'reps' || e.dose.mode === 'max') return [];
  if (e.dose.mode === 'fixed') return [e.dose.value];
  const n = m.schema?.length ?? 0;
  const out: number[] = [];
  for (let r = 1; r <= n; r++) {
    const v = resolveDose(e, m, r).value;
    if (v !== undefined) out.push(v);
  }
  return out;
}

/** Größter Satz und Max-Wdh der Übung, daraus die RPE ausgeruht (E-267); undefined, wenn sich beides nicht vergleichen lässt. */
export function restedSet(e: Entry, m: Module, ex: Exercise | undefined): { readonly reps: number; readonly max: number } | undefined {
  if (!ex?.maxReps || !takesMaxReps(ex) || signedKg(e.load) || e.ramp) return undefined;
  const sets = repsOf(e, m);
  return sets.length ? { reps: Math.max(...sets), max: ex.maxReps.reps } : undefined;
}

/** Typische Wdh eines Eintrags für den Arbeitsgewicht-Bereich: bei Schemas der Durchschnitt (Doku 15 „Last bei Schemas“). */
export function typicalReps(e: Entry, m: Module): number | undefined {
  const reps = repsOf(e, m);
  return reps.length ? reps.reduce((a, b) => a + b, 0) / reps.length : undefined;
}

/** Hat die Übung eine Last je Bereich: Arbeitsgewichte oder BW-Gesamtlasten (E-157)? Dann bekommt ein neuer Eintrag eine. */
export const usesLoad = (ex: Exercise): boolean => hasRanges(ex) && (hasWeights(ex) || Object.keys(ex.bwTotals ?? {}).length > 0);

/**
 * Bereich, mit dem ein Eintrag startet: aus den Wdh je Satz. Körpergewicht nach Metern oder Zeit startet ohne, also nur
 * mit dem Körpergewicht (E-174).
 */
export function startRange(ex: Exercise, e: Entry, m: Module): WorkRange | undefined {
  if (!hasWeights(ex) && e.measure !== 'reps') return undefined;
  return workRangeFor(typicalReps(e, m) ?? DEFAULT_VALUE.reps);
}

/**
 * Bereich nach einer Änderung der Wdh (E-323): Passte er vorher zu ihnen, passt er auch danach. undefined, wenn er bleibt: weil er
 * passt, bewusst anders oder gerade gewählt ist, oder weil es keine Wdh gibt.
 */
export function followedRange(before: Entry, was: Module, e: Entry, m: Module): WorkRange | undefined {
  const range = e.load?.range;
  const reps = typicalReps(e, m);
  if (!range || range !== before.load?.range || reps === undefined) return undefined;
  const now = workRangeFor(reps);
  return now !== range && range === workRangeFor(typicalReps(before, was) ?? DEFAULT_VALUE.reps) ? now : undefined;
}

/**
 * Last aus Arbeitsgewicht des Bereichs, gerundet auf das, was am Ort da ist (E-070, E-136). Ohne Gewichte aus der
 * BW-Gesamtlast mit dem aktuellen Körpergewicht `bw` (E-158); ohne beides nur BW. `pick` ist der gewählte Zusatz. Die Last
 * folgt dem Steckbrief (`fromRange`, E-189).
 */
export function entryLoad(ex: Exercise, range: WorkRange, loc: Location | undefined, bw?: number, pick?: ExtraPick): Load {
  const from = { range, fromRange: true } as const;
  const key = range.toLowerCase() as keyof NonNullable<Exercise['weights']>;
  if (!hasWeights(ex)) {
    const total = ex.bwTotals?.[key];
    // Ohne Steckbrief-Wert nur BW; das bleibt so, auch wenn sich das Körpergewicht ändert (B-089).
    if (total === undefined) return { ...from, kind: 'bodyweight' };
    return { ...from, ...(bw === undefined ? { kind: 'bodyweight', total } : loadFromTotal(ex, total, bw, loc, pick)) };
  }
  const target = ex.weights?.[key];
  const base: Load = { ...from, ...(ex.equipmentCount > 1 ? { count: ex.equipmentCount } : {}) };
  if (target === undefined) return base;
  return withTarget(base, target, loc ? roundAt(loc, ex, ex.equipmentCount, target) : undefined);
}

/** Gewicht bzw. Gesamtlast nach Ziel-RPE (E-211), für einen ausgeruhten Satz; undefined ohne 1RM, Ziel-RPE oder feste Wdh, die am Stück gehen. */
export function rpeKg(ex: Exercise, e: Entry, m: Module): number | undefined {
  const oneRm = oneRmOf(ex)?.kg;
  const reps = typicalReps(e, m);
  if (oneRm === undefined || reps === undefined || e.rpe === undefined) return undefined;
  const rir = 10 - e.rpe;
  return reps + rir > MAX_REPS ? undefined : (oneRm * percentFor(reps, rir)) / 100;
}

/** Last „Nach RPE“ (E-211): auf 2,5 kg abgerundet, bei Körpergewicht der Zusatz (E-175), dann am Ort gerundet. */
export function rpeLoad(ex: Exercise, e: Entry, m: Module, loc: Location | undefined, bw?: number): Load {
  const kg = rpeKg(ex, e, m);
  const open: Load = { byRpe: true };
  if (kg === undefined) return open;
  if (hasWeights(ex)) {
    const target = roundDown(kg);
    const base: Load = { ...open, ...(ex.equipmentCount > 1 ? { count: ex.equipmentCount } : {}) };
    return target > 0 ? withTarget(base, target, loc && roundAt(loc, ex, ex.equipmentCount, target)) : open;
  }
  if (bw === undefined) return open;
  const total = totalOf(ex, roundDown(kg - bodyKg(ex, bw)), bw);
  const load = total === undefined ? open : loadFromTotal(ex, total, bw, loc, e.load);
  // Ohne passenden Zusatz bliebe nur BW, und das ist nicht das gerechnete Gewicht.
  return load.kind === 'bodyweight' && total !== bodyKg(ex, bw) ? open : { ...open, ...load };
}

/** „Nach RPE“, aber gerade nichts zu rechnen: gilt wie „Ohne“, bis es wieder geht. */
export const isOpenRpe = (load: Load | undefined): boolean => !!load?.byRpe && targetKg(load) === undefined && load.kind === undefined;

/**
 * Ziel-RPE setzen oder entfernen (E-211); eine gewählte löst das Ziel-Tempo ab. Hat der Eintrag noch kein Gewicht, kommt es mit der
 * ersten Wahl aus dem 1RM. Ein vorhandenes bleibt, ebenso „BW“ und ein „Ohne“ nach der Wahl.
 */
export function withRpe(
  e: Entry,
  rpe: number | undefined,
  ex: Exercise | undefined,
  m: Module,
  loc: Location | undefined,
  bw?: number,
): Entry {
  const { target, rpe: before, load, ...rest } = e;
  if (rpe === undefined) return { ...rest, ...(target ? { target } : {}), ...(load && !load.byRpe ? { load } : {}) };
  const next: Entry = { ...rest, rpe, ...(load ? { load } : {}) };
  if (!ex) return next;
  const open = before === undefined && hasWeights(ex) && targetKg(load) === undefined && (!load || rpeKg(ex, next, m) !== undefined);
  return load?.byRpe || open ? { ...next, load: rpeLoad(ex, next, m, loc, bw) } : next;
}

/** Sagt die Ziel-RPE, wann Schluss ist? Bei Max, außer der Timer beendet den Satz (E-211). */
export const stopsAtRpe = (e: Entry, m: Module): boolean => e.dose.mode === 'max' && m.format.kind !== 'intervals';

/** Ziel-Gewicht einer Last (E-162): das gespeicherte Ziel, sonst das genutzte Gewicht. */
export const targetKg = (load: Load | undefined): number | undefined => load?.want ?? load?.kg;

/**
 * Last mit Ziel `target` und am Ort gerundetem `rounded` (E-162): genutzt wird das gerundete, das Ziel bleibt, wenn es
 * abweicht; ohne Rundung (kein Ort, kein Equipment) gilt das Ziel.
 */
export function withTarget(load: Load, target: number, rounded: number | undefined): Load {
  const { want: _, ...rest } = load;
  const same = rounded === undefined || Math.abs(rounded - target) < 1e-6;
  return same ? { ...rest, kg: target } : { ...rest, kg: rounded, want: target };
}

/** Woher eine gerundete Last kommt (E-162). */
export interface Rounding {
  readonly gear: Gear;
  readonly target: number;
  readonly used: number;
  /** Vorhandene Lasten direkt unter und über dem Ziel. */
  readonly below?: number;
  readonly above?: number;
}

/** Equipment am Ort und vorhandene Lasten um das Ziel, wenn die Last gerundet ist; sonst undefined. */
export function roundingAt(ex: Exercise, loc: Location | undefined, load: Load | undefined): Rounding | undefined {
  const target = load?.want;
  const used = load?.kg;
  if (!loc || target === undefined || used === undefined) return undefined;
  const extra = extraOf(load);
  const count = load?.count ?? ex.equipmentCount;
  const gear = extra ? extraGear(loc, extra, load, ex.extras ?? [])?.gear : gearFor(loc, ex, count);
  if (!gear) return undefined;
  const loads = extra ? loadsOf(gear, loc) : loadsOf(gear, loc, count);
  return { gear, target, used, ...around(loads, target) };
}

/** Zusatz fehlt am Ort (E-163): nur BW, das Ziel bleibt als `want`. */
function bodyOnly(load: Load, target: number): Load {
  const { kg: _, ...rest } = load;
  return { ...rest, want: target };
}

/**
 * Last mit dem Ziel `kg` an einem Ort: gerundet auf das Equipment dort, das Ziel bleibt. Zusatz ist optional: fehlt er
 * am Ort oder ist er viel zu schwer, gilt nur BW (E-162, E-163, B-090).
 */
export function loadAt(ex: Exercise, loc: Location | undefined, load: Load, kg: number): Load {
  const extra = extraOf(load);
  if (!loc) return withTarget(load, kg, undefined);
  if (!extra) return withTarget(load, kg, roundAt(loc, ex, load.count ?? ex.equipmentCount, kg));
  const r = roundExtra(loc, extra, load, kg, ex.extras ?? []);
  return r === undefined ? bodyOnly(load, kg) : withTarget(load, kg, r);
}

/** Geräte-Beschriftung eines Eintrags an einem Ort samt Zusatz (i18n liefert sie); undefined = ohne Gerät. */
export type EquipLabel = (ex: Exercise, loc: Location | undefined, load?: Load) => string | undefined;

/** Zusatz bei Körpergewichtsübungen (E-156): „added“ oder „assist“, sonst undefined. */
export const extraOf = (load: Load | undefined) => (load?.kind === 'added' || load?.kind === 'assist' ? load.kind : undefined);

// —— Gewicht je Runde (E-262) ——

/** Wie oft ein Eintrag drankommt; reihum zählt jede Übung ihre eigenen Einsätze. Fehlt ohne feste Rundenzahl (AMRAP). */
export function turnsFor(e: Entry, m: Module): number | undefined {
  const rounds = roundCount(m);
  if (rounds === undefined || !takesTurns(m)) return rounds;
  const rows = m.entries.flatMap((x) => splitEntries({ ...m, entries: [x] }).map((s) => ({ ...s, id: x.id })));
  const at = rows.findIndex((x) => x.id === e.id);
  return rounds <= at ? 0 : turnOf({ ...m, entries: rows }, rounds - at);
}

/** Wie viele Gewichte ein Eintrag haben kann: je Stufe des Schemas eins, sonst je Einsatz; undefined im AMRAP. */
export function rampSize(e: Entry, m: Module): number | undefined {
  const turns = turnsFor(e, m);
  const stages = m.schema?.length;
  return stages ? Math.min(stages, turns ?? stages) : turns;
}

/** Lasten eines Eintrags über alle Runden; im AMRAP die im Voraus bekannten. */
export function loadsOver(e: Entry, m: Module): Load[] {
  const n = rampSize(e, m) ?? (e.ramp?.steps.length ?? 0) + 1;
  return Array.from({ length: Math.max(1, n) }, (_, i) => entryIn(e, m, i + 1).load ?? { kind: 'bodyweight' });
}

/** Ziel mit Vorzeichen (Hilfe negativ, nur BW 0), von dem aus gesteigert wird; undefined ohne Gewicht. */
export function rampStart(load: Load | undefined, ex: Exercise | undefined): number | undefined {
  if (load?.kind === 'bodyweight' || (!load && ex && !hasWeights(ex) && extrasOf(ex).length)) return 0;
  const kg = targetKg(load);
  return kg !== undefined && load?.kind === 'assist' ? -kg : kg;
}

/**
 * Der Bereich wandert mit: der, dessen Arbeitsgewicht der Last am nächsten liegt, bei Gleichstand der nähere am ersten; `by` > 0
 * nie in einen leichteren, sonst nie in einen schwereren.
 */
function rangeNear(ex: Exercise, load: Load, start: WorkRange, by: number, bw: number | undefined): WorkRange {
  const known = hasWeights(ex) ? ex.weights : ex.bwTotals;
  const own = hasWeights(ex) ? undefined : bw === undefined ? undefined : bodyKg(ex, bw);
  const now = hasWeights(ex) ? load.kg : own === undefined ? undefined : own + (rampStart({ ...load, want: load.kg ?? 0 }, ex) ?? 0);
  if (now === undefined || !Object.keys(known ?? {}).length) return start;
  const ranges = Object.values(WORK_RANGE);
  const from = ranges.indexOf(start);
  return ranges
    .flatMap((range, i) => {
      const kg = known?.[range.toLowerCase() as keyof typeof known] ?? own;
      return kg === undefined || (by > 0 ? i > from : i < from) ? [] : [{ range, off: Math.abs(kg - now), away: Math.abs(i - from) }];
    })
    .reduce((a, b) => (b.off < a.off - 1e-6 || (b.off < a.off + 1e-6 && b.away < a.away) ? b : a), {
      range: start,
      off: Number.POSITIVE_INFINITY,
      away: 0,
    }).range;
}

/** Last mit dem Ziel `kg` (mit Vorzeichen) nach dem Muster der ersten Runde; undefined, wenn es so etwas nicht gibt. */
function stepLoad(first: Load, kg: number, ex: Exercise | undefined, loc: Location | undefined): Load | undefined {
  if (Math.abs(kg) > MAX_KG) return undefined;
  const { count, via, gearId } = first;
  if (ex ? hasWeights(ex) : !first.kind || first.kind === 'external') {
    const base: Load = count === undefined ? {} : { count };
    return kg <= 0 ? undefined : ex ? loadAt(ex, loc, base, kg) : { ...base, kg };
  }
  const kind = kg > 0 ? 'added' : 'assist';
  if (kg === 0 || (ex && !extrasOf(ex).some((t) => extraKind(t) === kind))) return { kind: 'bodyweight' };
  const pick = via && extraKind(via) === kind ? { via, ...(gearId ? { gearId } : {}) } : {};
  return ex ? loadAt(ex, loc, { kind, ...pick }, Math.abs(kg)) : { kind, ...pick, kg: Math.abs(kg) };
}

/** Rechnet die Gewichte je Runde neu, vom Ziel der ersten Runde aus und am Ort gerundet. */
export function withSteps(e: Entry, m: Module, ex: Exercise | undefined, loc: Location | undefined, label: EquipLabel, bw?: number): Entry {
  if (!e.ramp) return e;
  const { by } = e.ramp;
  const first = e.load ?? { kind: 'bodyweight' };
  const start = rampStart(e.load, ex);
  const n = start === undefined ? 1 : Math.min(MAX_STEPS, rampSize(e, m) ?? MAX_STEPS);
  const steps: RampStep[] = [];
  for (let i = 1; i < n; i++) {
    const at = stepLoad(first, Math.round(((start ?? 0) + i * by) * 100) / 100, ex, loc);
    if (!at) break;
    const load = first.range ? { range: ex ? rangeNear(ex, at, first.range, by, bw) : first.range, ...at } : at;
    const equipment = ex ? label(ex, loc, load) : e.equipment;
    steps.push({ load, ...(equipment ? { equipment } : {}) });
  }
  return { ...e, ramp: { by, steps } };
}

/**
 * Workout an einem Ort (E-154): setzt den Ort, rundet jede eingetragene Last auf das, was das Equipment der Übung dort
 * hergibt, und beschriftet das Gerät so, wie es dort genutzt wird (Bereitlegen, B-049). Ohne Ort oder ohne passendes
 * Equipment bleibt die Last, wie sie ist; nichts wird gesperrt. Lasten aus einem Bereich kommen neu aus dem Steckbrief,
 * mit dem aktuellen Körpergewicht `bw` (E-158, E-189), Lasten „Nach RPE“ aus 1RM und Wdh (E-211).
 */
export function atPlace<W extends Workout>(
  w: W,
  lib: ReadonlyMap<string, Exercise>,
  loc: Location | undefined,
  label: EquipLabel,
  bw?: number,
): W {
  const modules = w.modules.map((m) => ({
    ...m,
    entries: m.entries.map((e) => {
      const ex = lib.get(e.exerciseId ?? '');
      if (!ex) return withSteps(e, m, undefined, loc, label);
      const { equipment: _, load: stored, ...rest } = e;
      // Ohne Körpergewicht im Profil bleibt der Zusatz, wie er ist.
      const follows = hasWeights(ex) || (followsBody(ex) && bw !== undefined);
      if (follows && (stored?.byRpe || (stored?.range && stored.fromRange))) {
        const load = stored.range ? entryLoad(ex, stored.range, loc, bw, stored) : rpeLoad(ex, e, m, loc, bw);
        const name = label(ex, loc, load);
        return withSteps({ ...rest, ...(name ? { equipment: name } : {}), load }, m, ex, loc, label, bw);
      }
      // Immer vom Ziel aus runden (E-162); ohne Ort gilt wieder das Ziel.
      const kg = targetKg(stored);
      const load = stored && kg !== undefined ? loadAt(ex, loc, stored, kg) : stored;
      const name = label(ex, loc, load);
      return withSteps({ ...rest, ...(name ? { equipment: name } : {}), ...(load ? { load } : {}) }, m, ex, loc, label, bw);
    }),
  }));
  const out: { -readonly [K in keyof W]: W[K] } = { ...w, modules };
  if (loc) out.place = loc.id;
  else delete out.place;
  return out;
}

/**
 * Nach einer Änderung im Editor folgen die Bereiche den Wdh und das Gewicht dem Steckbrief, außer es ist von Hand eingetragen
 * (E-323). Neue und kopierte Einträge haben kein Vorher und bleiben.
 */
export function withFollowedRanges<W extends Workout>(
  before: Workout,
  w: W,
  lib: ReadonlyMap<string, Exercise>,
  loc: Location | undefined,
  label: EquipLabel,
  bw?: number,
): W {
  const old = new Map(before.modules.flatMap((module) => module.entries.map((entry) => [entry.id, { entry, module }] as const)));
  const followed = (e: Entry, m: Module): Entry => {
    const was = old.get(e.id);
    const ex = lib.get(e.exerciseId ?? '');
    const range = was && ex && followedRange(was.entry, was.module, e, m);
    if (!range) return e;
    const load = e.load?.fromRange ? entryLoad(ex, range, loc, bw, e.load) : { ...e.load, range };
    const { equipment: _, ...rest } = e;
    const name = label(ex, loc, load);
    return withSteps({ ...rest, ...(name ? { equipment: name } : {}), load }, m, ex, loc, label, bw);
  };
  return { ...w, modules: w.modules.map((m) => ({ ...m, entries: m.entries.map((e) => followed(e, m)) })) };
}

/** Keine Gründe: ohne Ort oder alles machbar. */
const NO_GAPS: Gaps = { missing: [], rules: [] };

/**
 * Warum das Workout am Ort nicht geht („Am Ort fehlt: Barbell · 2 × Kettlebell“, „Nur eins gleichzeitig“; E-154, E-165,
 * E-166); nur ein Hinweis, Starten bleibt möglich.
 */
export function gapsOf(w: Workout, lib: ReadonlyMap<string, Exercise>, loc: Location | undefined): Gaps {
  return loc ? gapsAt(entryNeeds(w, lib), loc) : NO_GAPS;
}

/**
 * Was die Einträge eines Workouts am Ort brauchen: die Übung mit der Anzahl des Eintrags vor der des Steckbriefs
 * (Double aus „Als Text“, wie `atPlace`, B-051, B-077); gleiche Übung und Anzahl nur einmal.
 */
export function entryNeeds(w: Workout, lib: ReadonlyMap<string, Exercise>): Exercise[] {
  const out = new Map<string, Exercise>();
  for (const m of w.modules)
    for (const e of m.entries) {
      const ex = lib.get(e.exerciseId ?? '');
      if (!ex?.equipment && !ex?.second) continue;
      const n = e.load?.count ?? ex.equipmentCount;
      out.set(`${ex.id}:${n}`, n === ex.equipmentCount ? ex : { ...ex, equipmentCount: n });
    }
  return [...out.values()];
}

/** Neuer Eintrag aus einer Übung der Bibliothek, mit Dosis, Gerät, Seite und Last vorbelegt. */
export function entryFrom(
  ex: Exercise,
  id: string,
  m: Module,
  loc: Location | undefined,
  equipLabel: (load?: Load) => string | undefined,
  bw?: number,
): Entry {
  const measure = standardMeasureOf(ex);
  const base: Entry = {
    id,
    exerciseId: ex.id,
    name: ex.name,
    measure,
    dose: defaultDose(measure, m),
    ...(isUnilateral(ex) ? { sides: ex.sides ?? 'sequential' } : {}),
    ...(ex.cue ? { cue: ex.cue } : {}),
  };
  const range = usesLoad(ex) ? startRange(ex, base, m) : undefined;
  const load = range && entryLoad(ex, range, loc, bw);
  // Die Beschriftung kennt den Zusatz („Pull-up Bar + Dip Belt“, E-156).
  const label = equipLabel(load);
  return { ...base, ...(label ? { equipment: label } : {}), ...(load ? { load } : {}) };
}

// —— Verändern (alles unveränderlich) ——

export const mapModule = (w: StoredWorkout, id: string, f: (m: Module) => Module): StoredWorkout => ({
  ...w,
  modules: w.modules.map((m) => (m.id === id ? f(m) : m)),
});

export const mapEntry = (w: StoredWorkout, moduleId: string, entryId: string, f: (e: Entry) => Entry): StoredWorkout =>
  mapModule(w, moduleId, (m) => ({ ...m, entries: m.entries.map((e) => (e.id === entryId ? f(e) : e)) }));

/** Element um eine Stelle verschieben; am Rand bleibt alles, wie es ist. */
export function move<T>(list: readonly T[], index: number, by: -1 | 1): T[] {
  const to = index + by;
  if (index < 0 || to < 0 || to >= list.length) return [...list];
  const out = [...list];
  const [x] = out.splice(index, 1);
  out.splice(to, 0, x as T);
  return out;
}

/** Stelle im Workout: vor dem Eintrag mit diesem Index (gleich Länge = ans Ende). */
export interface Slot {
  readonly moduleId: string;
  readonly index: number;
}

/** Pausen nehmen keine Übungen an (Doku 15 „Klare Drop-Ziele“). */
export const acceptsEntries = (m: Module): boolean => m.format.kind !== 'rest';

/** Folgt der Eintrag einem Schema, das es im Ziel nicht gibt, wird daraus die Ø-Menge als feste Dosis, im Intervall Max. */
export function fitDose(e: Entry, from: Module, to: Module): Entry {
  if (e.dose.mode !== 'schema' || to.schema?.length) return e;
  if (to.format.kind === 'intervals') return { ...e, dose: { mode: 'max' } };
  const values = (from.schema ?? []).map((_, r) => resolveDose(e, from, r + 1).value ?? 0);
  const value = values.length ? Math.max(1, Math.round(values.reduce((a, b) => a + b, 0) / values.length)) : DEFAULT_VALUE[e.measure];
  return { ...e, dose: { mode: 'fixed', value } };
}

/** Passt noch eine Übung hinein? Mehr ließe sich nicht speichern (B-110). */
export const hasRoom = (m: Module): boolean => acceptsEntries(m) && m.entries.length < MAX_ENTRIES;

/** Eintrag an eine Stelle setzen (Einfügen aus der Bibliothek, Ziehen am PC). */
export function insertEntry(w: StoredWorkout, e: Entry, to: Slot): StoredWorkout {
  return mapModule(w, to.moduleId, (m) => {
    if (!hasRoom(m)) return m;
    const i = Math.max(0, Math.min(to.index, m.entries.length));
    return { ...m, entries: [...m.entries.slice(0, i), e, ...m.entries.slice(i)] };
  });
}

/** Eintrag verschieben, auch in ein anderes Modul; die Stelle zählt im Ziel vor dem Herausnehmen. */
export function moveEntry(w: StoredWorkout, moduleId: string, entryId: string, to: Slot): StoredWorkout {
  const from = w.modules.find((m) => m.id === moduleId);
  const target = w.modules.find((m) => m.id === to.moduleId);
  const index = from?.entries.findIndex((e) => e.id === entryId) ?? -1;
  const e = from?.entries[index];
  if (!from || !target || !e || !acceptsEntries(target)) return w;
  const same = from.id === target.id;
  if (!same && !hasRoom(target)) return w;
  if (same && (to.index === index || to.index === index + 1)) return w;
  const without = mapModule(w, from.id, (m) => ({ ...m, entries: m.entries.filter((x) => x.id !== entryId) }));
  // Das Ziel behält seinen Einschub, der neue wird dort eine normale Übung (B-238).
  const { insert, ...plain } = fitDose(e, from, target);
  const moved = insert && (same || !insertOf(target)) ? { ...plain, insert } : plain;
  return insertEntry(without, moved, { ...to, index: same && to.index > index ? to.index - 1 : to.index });
}

/** Kopie eines Moduls mit neuen Kennungen. */
export const copyOf = (m: Module, newId: () => string): Module => ({
  ...m,
  id: newId(),
  entries: m.entries.map((e) => ({ ...e, id: newId() })),
});

/** Modul mit neuen Kennungen direkt dahinter einfügen, für abwechselnd wiederholte Teile (Doku 15, eine Ebene). */
export function copyModule(w: StoredWorkout, moduleId: string, newId: () => string): StoredWorkout {
  const i = w.modules.findIndex((m) => m.id === moduleId);
  const m = w.modules[i];
  if (!m || w.modules.length >= MAX_MODULES) return w;
  return { ...w, modules: [...w.modules.slice(0, i + 1), copyOf(m, newId), ...w.modules.slice(i + 1)] };
}

/**
 * Wie oft eine Übung mit „Seite je Runde“ drankommt; bei ungerader Zahl ist links einmal öfter dran (E-127).
 * Fehlt ohne feste Rundenzahl (AMRAP) und bei anderen Seitenabläufen.
 */
export function sideTurns(e: Entry, m: Module): number | undefined {
  return e.sides === 'perRound' && !e.insert ? turnsFor(e, m) : undefined;
}

// —— Prüfen (Vollständigkeits-Check, Doku 15) ——

export type Problem =
  | { readonly kind: 'noName' }
  | { readonly kind: 'noModules' }
  | { readonly kind: 'noEntries'; readonly moduleId: string }
  | { readonly kind: 'noCap'; readonly moduleId: string }
  | { readonly kind: 'schemaWithoutSchema'; readonly moduleId: string };

/** Was zum Starten fehlt. Speichern geht immer, auch mit Lücken (Entwurf). */
export function problems(w: Workout): Problem[] {
  const out: Problem[] = [];
  if (!w.name.trim()) out.push({ kind: 'noName' });
  if (!w.modules.length) out.push({ kind: 'noModules' });
  w.modules.forEach((m, i) => {
    // For Time wird per Tippen beendet und braucht deshalb Übungen; Zeit-Formate laufen auch als reiner Timer (E-124).
    if (m.format.kind === 'forTime' && !roundModule(m).entries.length) out.push({ kind: 'noEntries', moduleId: m.id });
    if (m.format.kind === 'amrapUntilCap' && !canShareCap(w, i)) out.push({ kind: 'noCap', moduleId: m.id });
    if (!m.schema?.length && m.entries.some((e) => e.dose.mode === 'schema')) out.push({ kind: 'schemaWithoutSchema', moduleId: m.id });
  });
  return out;
}

/** Übung über die Kennung, bei Beispielen und altem Text über den Namen. */
function linkEntry(e: Entry, m: Module, lib: ReadonlyMap<string, Exercise>, exercises: readonly Exercise[]): Entry {
  const ex = e.exerciseId ? lib.get(e.exerciseId) : findExercise(e.name, exercises);
  if (!ex) return e;
  const { cue: _, ...rest } = e;
  const now: Entry = { ...rest, exerciseId: ex.id, name: ex.name, ...(ex.cue ? { cue: ex.cue } : {}) };
  if (e.exerciseId) return now;
  // Die Übung kam erst nach dem Workout dazu: vorbelegen wie beim Einfügen.
  const range = !e.load && usesLoad(ex) ? startRange(ex, now, m) : undefined;
  return {
    ...now,
    ...(range ? { load: entryLoad(ex, range, undefined) } : {}),
    ...(isUnilateral(ex) && !e.sides ? { sides: ex.sides ?? 'sequential' } : {}),
  };
}

/** Verknüpft Einträge mit der Bibliothek; Name und Hinweis kommen aus dem Steckbrief (E-189). */
export function linkExercises<W extends Workout>(w: W, exercises: readonly Exercise[]): W {
  const lib = byId(exercises);
  return { ...w, modules: w.modules.map((m) => ({ ...m, entries: m.entries.map((e) => linkEntry(e, m, lib, exercises)) })) };
}

/** Workout zum Ansehen und Bearbeiten, mit dem heutigen Stand von Steckbrief, Ort und Körpergewicht (E-188, E-189). */
export const withLibrary = <W extends Workout>(
  w: W,
  exercises: readonly Exercise[],
  loc: Location | undefined,
  label: EquipLabel,
  bw?: number,
): W => atPlace(linkExercises(w, exercises), byId(exercises), loc, label, bw);
