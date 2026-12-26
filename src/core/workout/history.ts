// Verlauf (Doku 15 „Verlauf“, E-141): Jede behaltene Durchführung wird gespeichert, mit dem Workout als
// Schnappschuss, damit spätere Änderungen am Workout alte Ergebnisse nicht verfälschen. Die Bewertung aus
// „Danach“ ist ein optionales Feld: alte Einträge bleiben gültig, deshalb bleibt v: 1.
import * as z from 'zod/mini';
import { type Exercise, PATTERNS, type Pattern } from '../library/exercise';
import { DaySchema, type Parsed, parseWith } from '../parse';
import { roundCount } from '../timer/dose';
import { capOwner, type ModuleResult, type TimerView } from '../timer/engine';
import type { Module, Workout } from '../timer/model';
import { brokenEntries, moduleSecAt, type Worked } from './balance';
import { adjustKey, type Review, ReviewSchema } from './review';
import { WorkoutSchema } from './schema';
import { comparedToPlan } from './used-load';

const ms = z.number().check(z.gte(0));

const ModuleResultSchema = z.object({
  moduleIndex: z.number().check(z.int(), z.gte(0)),
  startMs: ms,
  endMs: ms,
  splitsMs: z.array(ms).check(z.maxLength(1000)),
  roundStartsMs: z.exactOptional(z.array(ms).check(z.maxLength(1000))),
  rounds: z.number().check(z.int(), z.gte(0)),
  windowsDone: z.exactOptional(z.number().check(z.int(), z.gte(0))),
  capped: z.boolean(),
  skipped: z.boolean(),
});

const HistoryEntrySchema = z.object({
  id: z.string().check(z.minLength(1), z.maxLength(64)),
  workoutId: z.string().check(z.minLength(1), z.maxLength(64)),
  /** Aus einem geplanten Workout gestartet (E-142); der Plan gilt dann als gemacht. */
  planId: z.exactOptional(z.string().check(z.minLength(1), z.maxLength(64))),
  /** Tag in Ortszeit „JJJJ-MM-TT“, für Kalender und „zuletzt“. */
  date: DaySchema,
  endedAt: ms,
  /** Brutto-Zeit vom Start bis zum Ende, Pausen nicht mitgezählt. */
  grossMs: ms,
  results: z.array(ModuleResultSchema).check(z.maxLength(20)),
  workout: WorkoutSchema,
  /** Bewertung aus „Danach“ (E-085); fehlt bei Einträgen aus der Zeit davor. */
  review: z.exactOptional(ReviewSchema),
  /** Von Hand nachgetragen, ohne Timer (E-215): `results` kennt keine Zeiten, AMRAP-Runden sind geschätzt. */
  logged: z.exactOptional(z.literal(true)),
  /** Muster eines freien Trainings; es hat keine Module. */
  patterns: z.exactOptional(z.array(z.enum(PATTERNS))),
  v: z.literal(1),
});

export interface HistoryEntry {
  readonly id: string;
  readonly workoutId: string;
  readonly planId?: string;
  readonly date: string;
  readonly endedAt: number;
  readonly grossMs: number;
  readonly results: readonly ModuleResult[];
  readonly workout: Workout;
  readonly review?: Review;
  readonly logged?: true;
  readonly patterns?: readonly Pattern[];
  readonly v: 1;
}

export const parseHistoryEntry = (x: unknown): Parsed<HistoryEntry> => parseWith(HistoryEntrySchema, x);

/** Eintrag aus dem Ende des Timers; ohne ein einziges Ergebnis gibt es nichts zu behalten. */
export function recordOf(
  workout: Workout,
  view: TimerView,
  id: string,
  endedAt: number,
  date: string,
  planId?: string,
  review?: Review,
): HistoryEntry | undefined {
  if (view.status !== 'done' || view.results.length === 0) return undefined;
  const extra = { ...(planId ? { planId } : {}), ...(review ? { review } : {}) };
  return { id, workoutId: workout.id, ...extra, date, endedAt, grossMs: view.workoutMs, results: view.results, workout, v: 1 };
}

export interface Usage {
  readonly count: number;
  /** Letzter Tag „JJJJ-MM-TT“. */
  readonly last: string;
}

/** Wie oft und wann zuletzt je Workout (Liste, Briefing). */
export function usageByWorkout(records: readonly HistoryEntry[]): Map<string, Usage> {
  const out = new Map<string, Usage>();
  for (const r of records) {
    const u = out.get(r.workoutId);
    out.set(r.workoutId, { count: (u?.count ?? 0) + 1, last: u && u.last > r.date ? u.last : r.date });
  }
  return out;
}

/** Was ein Mal wert war (E-180): volle Runden + Wdh der angefangenen oder die Zeit eines For Time. */
export type Score =
  | { readonly kind: 'rounds'; readonly rounds: number; readonly reps: number }
  | { readonly kind: 'time'; readonly ms: number; readonly end: 'finished' | 'capped' | 'skipped' };

/** Zeit eines Moduls, wie der Timer sie gemessen hat. */
export const measuredMs = (r: ModuleResult): number => r.endMs - r.startMs;

type Times = Pick<Review, 'times'>;

/** Die selbst eingetragene Zeit (E-257). Es gibt sie nur bei For Time: Dort steht fest, wie viele Runden dann geschafft sind. */
const ownMs = (m: Module | undefined, r: ModuleResult, c: Times | undefined): number | undefined =>
  m?.format.kind === 'forTime' ? c?.times?.[r.moduleIndex] : undefined;

/** Lässt sich die Zeit eintragen? Bei For Time, außer ein „AMRAP in der Restzeit“ danach hing von ihr ab (E-257). */
export const canSetTime = (w: Workout, index: number): boolean =>
  w.modules[index]?.format.kind === 'forTime' && capOwner(w, index + 1) !== index;

/** Brutto samt eingetragener Zeiten (E-257). Beim Nachtragen stehen die Minuten schon für das ganze Workout. */
export function grossOf(
  e: Pick<HistoryEntry, 'workout' | 'grossMs' | 'results' | 'logged'> & { readonly review?: Times | undefined },
): number {
  if (e.logged) return e.grossMs;
  const more = (r: ModuleResult) => (ownMs(e.workout.modules[r.moduleIndex], r, e.review) ?? measuredMs(r)) - measuredMs(r);
  return e.results.reduce((ms, r) => ms + more(r), e.grossMs);
}

const roundsKind = (m: Module) => m.format.kind === 'amrap' || m.format.kind === 'amrapUntilCap';

/** Hat jemand die Runden selbst eingetragen? Sonst sind sie bei Nachgetragenem nur geschätzt (E-215). */
export const ownRounds = (e: { readonly review?: Pick<Review, 'rounds'> }, index: number): boolean =>
  e.review?.rounds?.[index] !== undefined;

/** Ergebnis eines Moduls; EMOM und Intervalle haben keins, ihre Zeit steht fest. Nachgetragenes hat nur, was man selbst eingetragen hat (E-215, E-257). */
export function scoreOf(e: HistoryEntry, r: ModuleResult): Score | undefined {
  const m = e.workout.modules[r.moduleIndex];
  if (!m) return undefined;
  if (roundsKind(m)) {
    if (e.logged && !ownRounds(e, r.moduleIndex)) return undefined;
    const { rounds, extraReps = 0 } = workedIn(e, r.moduleIndex);
    return { kind: 'rounds', rounds, reps: extraReps };
  }
  if (m.format.kind !== 'forTime') return undefined;
  const own = ownMs(m, r, e.review);
  // Wer eine Zeit einträgt, ist fertig geworden, auch wenn der Timer bis zum Cap lief.
  if (own !== undefined) return { kind: 'time', ms: own, end: 'finished' };
  return e.logged ? undefined : { kind: 'time', ms: measuredMs(r), end: r.capped ? 'capped' : r.skipped ? 'skipped' : 'finished' };
}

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
  const finished = ownMs(m, r, c) !== undefined;
  const rounds = finished ? all : Math.min(all, c.rounds?.[r.moduleIndex] ?? timedRounds(m, r));
  return {
    rounds,
    // Ist keine Runde mehr offen, gibt es auch keine angefangene.
    ...(rounds < all ? { extraReps: c.extraReps?.[r.moduleIndex] ?? 0 } : {}),
    ...(c.adjust ? { adjust: (id: string) => c.adjust?.[adjustKey(r.moduleIndex, id)] ?? 0 } : {}),
    ...(c.loads ? { load: (id: string) => c.loads?.[adjustKey(r.moduleIndex, id)] } : {}),
    ...(c.guesses ? { guess: (id: string) => c.guesses?.[adjustKey(r.moduleIndex, id)] } : {}),
  };
}

/** Dasselbe für einen Eintrag im Verlauf; nicht erreichte Module: 0. */
export function workedIn(e: HistoryEntry, index: number): Worked {
  const m = e.workout.modules[index];
  const r = e.results.find((x) => x.moduleIndex === index);
  return m && r ? workedOf(m, r, e.review ?? {}) : { rounds: 0 };
}

/** Übungen, deren geplante Sätze nicht alle geschafft sind: Daraus gibt es kein e1RM (E-205, B-138). */
export function shortIds(
  w: Workout,
  results: readonly ModuleResult[],
  c: Corrections,
  lib: ReadonlyMap<string, Exercise>,
): ReadonlySet<string> {
  const broken = w.modules.flatMap((m, i) => {
    const r = results.find((x) => x.moduleIndex === i);
    const worked: Worked = r ? workedOf(m, r, c) : { rounds: 0 };
    // Ein AMRAP ohne getippte Runde sagt nichts über die Sätze, vergessen ist nicht gescheitert.
    const unknown = r && roundCount(m) === undefined && worked.rounds === 0 && c.rounds?.[i] === undefined && !worked.extraReps;
    return brokenEntries(m, lib, worked, unknown ? 0 : (roundCount(m) ?? m.schema?.length ?? 1));
  });
  return new Set(broken.flatMap((e) => e.exerciseId ?? []));
}

/** Fehlt in einem Modul etwas vom Geplanten: Runden oder Wdh einer Übung (E-205)? */
function isShort(e: HistoryEntry, index: number): boolean {
  const m = e.workout.modules[index];
  const { rounds, adjust } = workedIn(e, index);
  return !m || rounds < (roundCount(m) ?? 0) || m.entries.some((x) => (adjust?.(x.id) ?? 0) < 0);
}

const NO_LIB: ReadonlyMap<string, Exercise> = new Map();

/** Das Modul, das für das Workout steht: der Hauptteil, sonst das längste ohne Pausen. */
export function mainResult(e: HistoryEntry): ModuleResult | undefined {
  const all = e.results.filter((r) => (e.workout.modules[r.moduleIndex]?.format.kind ?? 'rest') !== 'rest');
  const main = all.find((r) => e.workout.modules[r.moduleIndex]?.role === 'Hauptteil');
  // Nachgetragenes hat keine Zeiten: Dann zählt die Dauer aus dem Schnappschuss, ohne die Bibliothek von heute (P-25, B-169).
  const length = (r: ModuleResult) =>
    e.logged
      ? (moduleSecAt(e.workout, r.moduleIndex, NO_LIB) ?? 0)
      : (ownMs(e.workout.modules[r.moduleIndex], r, e.review) ?? measuredMs(r));
  return main ?? [...all].sort((a, b) => length(b) - length(a))[0];
}

/** Was in einem Modul zu tun ist: Timer, Schema, Übungen, Wdh und Seiten; Lasten (E-180) und Vorbereitung (E-200) bleiben außen vor. */
const taskOf = (m: Module) => [
  m.format,
  m.schema ?? null,
  m.entries.map((x) => [x.exerciseId ?? x.name, x.measure, x.dose, x.side ?? null, x.sides ?? null]),
];

/** War es leichter oder schwerer als geplant (E-213)? Ältere Einträge sagen es selbst; war etwas leichter, zählt das. */
function effortOf(e: HistoryEntry, indexes: readonly number[]): NonNullable<Review['scale']> {
  if (e.review?.scale) return e.review.scale;
  const all = indexes.flatMap((i) =>
    (e.workout.modules[i]?.entries ?? []).map((x) => comparedToPlan(x.load, e.review?.loads?.[adjustKey(i, x.id)])),
  );
  return all.includes(-1) ? 'scaled' : all.includes(1) ? 'rxplus' : 'rx';
}

/** Gleiche Aufgabe, gleich schwer im Vergleich zum Plan. Ein AMRAP in der Restzeit hängt auch am Modul, dessen Cap er teilt (B-098). */
function comparableKey(e: HistoryEntry, index: number): string {
  const owner = capOwner(e.workout, index);
  const indexes = [index, ...(owner === undefined ? [] : [owner])];
  const modules = indexes.flatMap((i) => e.workout.modules[i] ?? []);
  return JSON.stringify([e.workoutId, modules.map(taskOf), effortOf(e, indexes)]);
}

/** Kennungen der besten Male, je Gruppe vergleichbarer Male; ein einzelnes Mal ist kein Bestes. */
export function bestIds(entries: readonly HistoryEntry[]): Set<string> {
  const groups = new Map<string, { id: string; value: number }[]>();
  for (const e of entries) {
    const r = mainResult(e);
    const s = r && scoreOf(e, r);
    if (!s || (s.kind === 'time' && s.end !== 'finished') || isShort(e, r.moduleIndex)) continue;
    const key = comparableKey(e, r.moduleIndex);
    // Größer ist besser: Runden vor Wdh, kürzere Zeit vor längerer. Verglichen wird, was man sieht: ganze Sekunden.
    const value = s.kind === 'rounds' ? s.rounds * 10_000 + s.reps : -Math.floor(s.ms / 1000);
    groups.set(key, [...(groups.get(key) ?? []), { id: e.id, value }]);
  }
  const out = new Set<string>();
  for (const g of groups.values()) {
    if (g.length < 2) continue;
    const best = Math.max(...g.map((x) => x.value));
    for (const x of g) if (x.value === best) out.add(x.id);
  }
  return out;
}

export interface HistoryMonth {
  /** „JJJJ-MM“. */
  readonly month: string;
  readonly entries: readonly HistoryEntry[];
}

/** Alle Male nach Monat, neueste zuerst (Kalender „Verlauf“). */
export function byMonth(entries: readonly HistoryEntry[]): HistoryMonth[] {
  const out = new Map<string, HistoryEntry[]>();
  const sorted = [...entries].sort((a, b) => b.date.localeCompare(a.date) || b.endedAt - a.endedAt);
  for (const e of sorted) {
    const m = e.date.slice(0, 7);
    const list = out.get(m);
    if (list) list.push(e);
    else out.set(m, [e]);
  }
  return [...out].map(([month, list]) => ({ month, entries: list }));
}
