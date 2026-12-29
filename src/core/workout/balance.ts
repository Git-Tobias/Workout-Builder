// Bilanz eines Workouts (Doku 15 „Bilanz im Editor“ und „Skizze“, E-099, E-103, E-125): Dauer, Runden,
// Wdh je Muster und Arbeitsgewicht-Bereich, was bereitliegen muss. Alles Schätzungen aus Format und Tempo.
import { cached } from '../cached';
import {
  countedFamilies,
  countedPatterns,
  type Exercise,
  familyOf,
  hasWeights,
  isEndurance,
  measureOfKind,
  type Pattern,
  type PatternFamily,
} from '../library/exercise';
import { type Region, regionsOf } from '../library/region';
import { type Range, rangeForReps } from '../rules/ranges';
import { FALLBACK_TEMPO, tempoAt } from '../rules/tempo';
import {
  entryIn,
  entrySide,
  type InsertEntry,
  insertOf,
  insertSec,
  insertsIn,
  isTimeDriven,
  resolveDose,
  roundCount,
  roundModule,
  roundRest,
  sourceId,
  splitEntries,
  stepOf,
  takesTurns,
  turnIndex,
  turnOf,
  workIn,
  workSteps,
} from '../timer/dose';
import type { Entry, Load, Module, Side, Workout } from '../timer/model';
import { DEFAULT_VALUE, isEasy, mainModules } from './edit';
import { type UsedLoad, withUsed } from './used-load';

/** Übungen nach Kennung und, womit sonst geschätzt wird. */
export interface Lib extends ReadonlyMap<string, Exercise> {
  /** Eigener Pausenanteil (E-266); fehlt = `REST_SHARE`. */
  readonly restShare?: number;
}
export const withRestShare = (lib: ReadonlyMap<string, Exercise>, restShare: number): Lib => Object.assign(new Map(lib), { restShare });

/** Anteil der Zeit, in dem man in AMRAP und For Time verschnauft (E-099), solange es keinen eigenen gibt. */
export const REST_SHARE = 0.4;

/** Weniger als das ist nur der Rechenfehler von Brüchen. */
const ROUNDING = 1e-6;

/** Schutz gegen Endlosschleifen bei winzigen Runden. */
const MAX_ROUNDS = 1000;

/** Beide Seiten in einem Einsatz? */
const bothSides = (e: Entry) => e.sides === 'sequential' || e.sides === 'alternating';
/** Sätze je Einsatz: beide Seiten brauchen doppelt so lang; Max im Intervall ist schon alles, was in die Zeit passt (B-104). */
const sidesOf = (e: Entry, m: Module) => (bothSides(e) && !(e.dose.mode === 'max' && m.format.kind === 'intervals') ? 2 : 1);
/** Eine Zeile für beide Seiten; „nacheinander“ hat im Timer zwei Zeilen (E-128). */
const sidesInRow = (e: Entry) => (e.sides ? 2 : 1);
/** Was für ein Muster zählt, ist die Menge je Seite: 10/10 sind 10 Wdh, nicht 20 (E-031, E-037, B-223). */
const perSide = (e: Entry, n: number) => (e.sides || e.side ? n / 2 : n);
/**
 * Zeit-Übungen dauern so lange, wie sie dauern, auch neben Wdh (B-244); läuft das Modul von selbst, gilt das auch für seinen
 * Einschub (B-103). Bei Laufen, Rudern, Rad und SkiErg gilt das Tempo für die ganze Strecke, nicht für einen Satz (E-243).
 */
function hasRest(e: Entry, m: Module, lib: Lib): boolean {
  const ex = e.exerciseId ? lib.get(e.exerciseId) : undefined;
  return !isTimeDriven(m) && e.measure !== 'seconds' && !(ex && isEndurance(ex));
}
const restShare = (e: Entry, m: Module, lib: Lib): number => (hasRest(e, m, lib) ? (lib.restShare ?? REST_SHARE) : 0);
const rangeOf = (e: Entry) => e.load?.range?.toLowerCase() as Range | undefined;

function tempoOf(e: Entry, lib: Lib): number {
  if (e.measure === 'seconds') return 1;
  // Ein Ziel-Tempo aus dem Editor gilt vor dem Steckbrief (E-160).
  if (e.target && measureOfKind(e.target.kind) === e.measure) return e.target.per10;
  const ex = e.exerciseId ? lib.get(e.exerciseId) : undefined;
  // Jede Messart hat ihr eigenes Tempo; Rudern in Metern ist nicht 3 Cal je 10 s (B-024, E-159).
  return ex ? tempoAt(ex, e.measure, rangeOf(e)) : FALLBACK_TEMPO[e.measure];
}

/** Das Modul mit den Zeilen des Timers; beide Seiten gehören zu ihrer Übung, also mit deren Kennung (B-140). Gefragt wird je Satz. */
const withRows = cached(
  (m: Module): Module => ({
    ...m,
    entries: m.entries.flatMap((e) => splitEntries({ ...m, entries: [e] }).map((s) => ({ ...s, id: e.id }))),
  }),
);

/** Der wievielte Einsatz es in dieser Runde ist: Reihum zählt jede Übung ihre eigenen (E-255). */
const turnIn = (m: Module, round: number): number => (takesTurns(m) ? turnOf(withRows(m), round) : round);

/**
 * Reihum macht jede Runde eine Übung bzw. Seite, wie im Timer; sonst alle, ohne den Einschub. Jede mit dem Gewicht dieser Runde
 * (E-262).
 */
function entriesIn(m: Module, round: number): readonly Entry[] {
  if (!takesTurns(m)) return roundModule(m).entries.map((e) => entryIn(e, m, round));
  const rows = withRows(m);
  const e = rows.entries[turnIndex(rows, round) ?? 0];
  return e ? [entryIn(e, m, turnOf(rows, round))] : [];
}

/** Menge je Satz und Seite; Max im Intervall aus Tempo und Arbeitszeit, sonst der Standard der Messart. */
function perSet(e: Entry, m: Module, round: number, lib: Lib): number {
  const f = m.format;
  const turn = m.schema || f.kind === 'intervals' ? turnIn(m, round) : round;
  const v = resolveDose(e, m, turn).value;
  if (v !== undefined) return v;
  if (e.dose.mode === 'max' && f.kind === 'intervals') return (tempoOf(e, lib) * workIn(f, turn)) / 10;
  return DEFAULT_VALUE[e.measure];
}

/** Was bei Max je Satz nur geschätzt ist; wird mit der Bewertung gespeichert (B-136). */
export const guessPerSet = (e: Entry, m: Module, lib: Lib): number | undefined =>
  e.dose.mode === 'max' ? perSet(e, m, 1, lib) : undefined;

/** Menge je Satz mit der gespeicherten oder eingetragenen Schätzung; die gilt für die erste Stufe, die anderen im Verhältnis ihrer Zeit. */
function guessedSet(e: Entry, m: Module, round: number, lib: Lib, guess: Worked['guess']): number {
  const first = guess?.(e.id);
  if (first === undefined) return perSet(e, m, round, lib);
  const f = m.format;
  return f.kind === 'intervals' && f.stepSec ? (first * workIn(f, turnIn(m, round))) / workIn(f, 1) : first;
}

/** Dauer einer Runde in s aus Dosis, Tempo und Pausenanteil; Zeit-Übungen zählen mit ihrer Dauer. */
function roundSec(m: Module, round: number, lib: Lib): number {
  let sec = 0;
  for (const e of entriesIn(m, round)) sec += workSec(e, m, round, lib) / (1 - restShare(e, m, lib));
  return sec;
}

/** Reine Arbeit in s je Fenster eines EMOM: Mit Schema und im Wechsel ist jede Runde anders. */
export function windowWork(m: Module, lib: Lib): number[] {
  return Array.from({ length: roundCount(m) ?? 1 }, (_, i) => entriesIn(m, i + 1).reduce((sec, e) => sec + workSec(e, m, i + 1, lib), 0));
}

/** Reine Arbeitszeit eines Satzes in s, beide Seiten zusammen. */
function workSec(e: Entry, m: Module, round: number, lib: Lib): number {
  const v = perSet(e, m, round, lib) * sidesOf(e, m);
  return e.measure === 'seconds' ? v : (v / tempoOf(e, lib)) * 10;
}

/** Geschätzte Dauer jedes Einschubs, so lange steht im Timer „jetzt“ (E-264): ohne Pausenanteil, ein kurzer Satz geht am Stück. */
export const withInsertSec = (w: Workout, lib: Lib): Workout => ({
  ...w,
  modules: w.modules.map((m) => ({
    ...m,
    entries: m.entries.map((e) => (e.insert ? { ...e, insert: { ...e.insert, sec: insertSec(e.insert, workSec(e, m, 1, lib)) } } : e)),
  })),
});

/** Zeit, die ein Einschub der Runde nimmt, mit Pausenanteil wie jede Übung. */
const insertCost = (e: InsertEntry, m: Module, lib: Lib): number => insertSec(e.insert, workSec(e, m, 1, lib) / (1 - restShare(e, m, lib)));

/**
 * Dauer eines For Time ohne Cap: Ein Einschub hält die Runde auf, die feste Pause zwischen den Runden läuft weiter (B-242). Erst
 * was von ihm nach der Pause übrig ist, verschiebt die nächste Runde.
 */
export function forTimeSec(m: Module, lib: Lib): number {
  const rounds = roundCount(m) ?? 1;
  const e = insertOf(m);
  const cost = e ? insertCost(e, m, lib) : 0;
  let k = 1;
  const next = () => (e && k <= MAX_ROUNDS ? k * e.insert.everySec : Number.POSITIVE_INFINITY);
  let at = 0;
  for (let r = 1; r <= rounds; r++) {
    at += roundSec(m, r, lib);
    for (; next() < at; k++) at += cost;
    if (r === rounds) break;
    const start = at + roundRest(m);
    for (at = start; next() < start; k++) at = Math.max(start, next() + cost);
  }
  return at;
}

/** Geschätzte Dauer eines Moduls für sich in s; bei For Time aus Tempo und Rundenpausen, gedeckelt durch das Cap. */
export function moduleSec(m: Module, lib: Lib): number | undefined {
  const f = m.format;
  switch (f.kind) {
    case 'amrap':
    case 'rest':
      return f.durationSec;
    case 'everyX':
      return f.intervalSec * f.rounds;
    case 'intervals': {
      const rounds = roundCount(m) ?? 1;
      const work = workSteps(f).reduce((sum, sec) => sum + sec, 0) * (rounds / (f.stepSec ? f.rounds : 1));
      return work + f.restSec * (rounds - (f.skipLastRest ? 1 : 0));
    }
    case 'amrapUntilCap':
      return undefined;
    case 'forTime': {
      const total = forTimeSec(m, lib);
      return f.capSec ? Math.min(total, f.capSec) : total;
    }
  }
}

/**
 * Dauer des Moduls an Stelle i; „AMRAP in der Restzeit“ bekommt, was vom Cap des For Time davor übrig ist (E-102). Die Uhr
 * läuft im Übergang weiter, er geht also davon ab (B-105).
 */
export function moduleSecAt(w: Workout, i: number, lib: Lib): number | undefined {
  const m = w.modules[i];
  if (!m) return undefined;
  if (m.format.kind !== 'amrapUntilCap') return moduleSec(m, lib);
  const prev = w.modules[i - 1];
  if (prev?.format.kind !== 'forTime' || !prev.format.capSec) return undefined;
  const between = prev.transition.kind === 'direct' ? 0 : prev.transition.sec;
  return Math.max(0, prev.format.capSec - (moduleSec(prev, lib) ?? 0) - between);
}

/** Gesamtdauer in s mit Übergängen. */
export function workoutSec(w: Workout, lib: Lib): number {
  let sum = 0;
  w.modules.forEach((m, i) => {
    sum += moduleSecAt(w, i, lib) ?? 0;
    if (i < w.modules.length - 1 && m.transition.kind !== 'direct') sum += m.transition.sec;
  });
  return Math.round(sum);
}

/** Warm-up und Cool-down mit ihrer geschätzten Dauer in s (E-280). */
export const easySecs = (w: Workout, lib: Lib): { readonly module: Module; readonly sec: number }[] =>
  w.modules.flatMap((module, i) => (isEasy(module) ? [{ module, sec: moduleSecAt(w, i, lib) ?? 0 }] : []));

/**
 * Runden des Moduls an Stelle i: fest aus Format oder Schema; AMRAP und Restzeit-AMRAP geschätzt aus
 * Zeit und Tempo (mit Pausenanteil), deshalb auch Bruchteile. Mit Schema dauert jede Runde anders lang (B-103).
 * Ohne Übungen oder Zeit unbekannt.
 */
export function estimatedRounds(w: Workout, i: number, lib: Lib): number | undefined {
  const m = w.modules[i];
  if (!m || m.format.kind === 'rest') return undefined;
  const fixed = roundCount(m);
  if (fixed !== undefined) return fixed;
  const avail = moduleSecAt(w, i, lib);
  if (avail === undefined || !roundModule(m).entries.length) return undefined;
  const insert = insertOf(m);
  let left = avail - (insert ? insertsIn(insert, avail) * insertCost(insert, m, lib) : 0);
  for (let r = 1; r <= MAX_ROUNDS; r++) {
    const one = roundSec(m, r, lib);
    if (one >= left) return r - 1 + left / one;
    left -= one;
  }
  return MAX_ROUNDS;
}

/** Einschübe des Moduls an Stelle i, geschätzt wie seine Dauer (E-264). */
export function estimatedInserts(w: Workout, i: number, lib: Lib): number {
  const m = w.modules[i];
  const insert = m && insertOf(m);
  return insert ? insertsIn(insert, moduleSecAt(w, i, lib) ?? 0) : 0;
}

export interface PatternTotal {
  readonly family: PatternFamily;
  /** Wdh, Meter und Zeit, mindestens eins davon (E-250). */
  readonly amount: Amount;
  /** Die Wdh je Arbeitsgewicht-Bereich (E-125, E-126). */
  readonly byRange: Readonly<Partial<Record<Range, number>>>;
}

/** Wie weit ein Modul lief: Runden (geschätzt auch mit Bruchteil) und Wdh der angefangenen Runde. */
export interface Worked {
  readonly rounds: number;
  readonly extraReps?: number;
  /** Einschübe, die dran waren (E-264). */
  readonly inserts?: number;
  /** Abweichung je Eintrag über das ganze Modul, z. B. −6 (E-205). */
  readonly adjust?: (entryId: string) => number | undefined;
  /** Max: die Schätzung je Satz von damals; ohne sie gilt das heutige Tempo (B-136). */
  readonly guess?: (entryId: string) => number | undefined;
  /** Genutzte Last je Eintrag, wenn sie nicht wie geplant war (E-213); mit `step`, wenn das Gewicht je Runde steigt. */
  readonly load?: (entryId: string, step?: number) => UsedLoad | undefined;
}

type WorkedIn = (i: number) => Worked;

interface WorkedSet {
  readonly entry: Entry;
  /** Geplante Menge je Satz und Seite, sagt den Bereich. */
  readonly perSet: number;
  /** Gemacht, beide Seiten zusammen. */
  readonly n: number;
  /** Schritt des Gewichts (E-262). */
  readonly step: number;
  /** Welche Seite dran war; fehlt bei beiden zusammen und ohne Seiten. */
  readonly side: Side | undefined;
}

const repsIn = (m: Module, round: number) => entriesIn(m, round).filter((e) => e.measure === 'reps');

/** Ganze Wdh einer Runde, beide Seiten zusammen: so viele passen höchstens in „+ Wdh“ (E-205); Schätzungen sind Brüche (B-139). */
export const roundReps = (m: Module, round: number, lib: Lib, guess?: Worked['guess']): number =>
  Math.floor(repsIn(m, round).reduce((sum, e) => sum + guessedSet(e, m, round, lib, guess) * sidesOf(e, m), 0));

/** Ein ganzer Satz; `turn` ist der wievielte Einsatz der Übung. */
function fullSet(entry: Entry, m: Module, round: number, turn: number, lib: Lib, guess: Worked['guess']): WorkedSet {
  const size = guessedSet(entry, m, round, lib, guess);
  return { entry, perSet: size, n: size * sidesOf(entry, m), step: stepOf(entry, m, turn), side: entrySide(entry, turn) };
}

/** Alle Sätze einer ganzen Runde, ohne den Einschub. */
function roundSets(m: Module, round: number, lib: Lib, guess: Worked['guess']): WorkedSet[] {
  const turn = turnIn(m, round);
  return entriesIn(m, round).map((e) => fullSet(e, m, round, turn, lib, guess));
}

/** Der `k`-te Einschub, immer mit derselben Menge. */
const insertSet = (e: Entry, m: Module, k: number, lib: Lib, guess: Worked['guess']): WorkedSet => ({
  ...fullSet(e, m, 1, 1, lib, guess),
  side: entrySide(e, k),
});

/** Jeder Satz eines Moduls mit seiner Menge; angebrochene Runden zählen anteilig, `extraReps` in der Reihenfolge der Übungen. */
function setsIn(m: Module, lib: Lib, { rounds, extraReps = 0, inserts = 0, adjust, guess }: Worked): WorkedSet[] {
  const out: WorkedSet[] = [];
  for (let r = 1; r <= Math.ceil(rounds); r++) {
    const share = Math.min(1, rounds - (r - 1));
    for (const s of roundSets(m, r, lib, guess)) out.push(share < 1 ? { ...s, n: s.n * share } : s);
  }
  const insert = insertOf(m);
  if (insert) for (let k = 1; k <= inserts; k++) out.push(insertSet(insert, m, k, lib, guess));
  let left = extraReps;
  for (let r = rounds + 1; left > 0 && r <= rounds + MAX_ROUNDS; r++) {
    const sets = roundSets(m, r, lib, guess).filter((s) => s.entry.measure === 'reps');
    if (!sets.length) break;
    for (const s of sets) {
      const n = Math.min(left, s.n);
      out.push({ ...s, n });
      left -= n;
    }
  }
  return adjust ? m.entries.reduce((sets, e) => adjusted(sets, adjust(e.id) ?? 0, fullSet(e, m, 1, 1, lib, guess)), out) : out;
}

/** Fehlendes geht vom Ende ab, denn dort lassen die Kräfte nach; Zusätzliches kommt als eigener Satz wie der erste dazu. */
function adjusted(sets: WorkedSet[], change: number, first: WorkedSet): WorkedSet[] {
  if (change === 0) return sets;
  const { entry } = first;
  // Eine Schätzung ist ein Bruch, eingetragen wird gegen die gerundete Zahl: Danach steht genau die eingetragene da (B-141).
  const total = sets.reduce((n, s) => (s.entry.id === entry.id ? n + s.n : n), 0);
  const by = change + Math.round(total) - total;
  if (by > 0) return [...sets, { ...(sets.find((s) => s.entry.id === entry.id) ?? first), n: by }];
  let missing = -by;
  const out = [...sets];
  for (let i = out.length - 1; i >= 0 && missing > ROUNDING; i--) {
    const s = out[i];
    if (!s || s.entry.id !== entry.id) continue;
    // Beim Abziehen von Brüchen bliebe sonst ein Hauch übrig, und der Satz zählte als gemacht (B-320).
    const n = s.n - missing > ROUNDING ? s.n - missing : 0;
    missing -= s.n - n;
    out[i] = { ...s, n };
  }
  return out;
}

/** Reine Arbeit in s, die gemacht wurde: `rested` mit Pausen dazwischen, `steady` ohne (Ausdauer, Zeit-Übungen). */
export function workedSec(m: Module, lib: Lib, worked: Worked): { readonly rested: number; readonly steady: number } {
  let [rested, steady] = [0, 0];
  for (const { entry, n } of setsIn(m, lib, worked)) {
    const sec = entry.measure === 'seconds' ? n : (n / tempoOf(entry, lib)) * 10;
    if (hasRest(entry, m, lib)) rested += sec;
    else steady += sec;
  }
  return { rested, steady };
}

/** Geplante und genutzte Last eines Eintrags; steigt das Gewicht je Runde, je Schritt eine (E-262). */
export interface DoneLoad {
  /** Fehlt, wenn das Gewicht in allen Runden gleich ist. */
  readonly step?: number;
  readonly plan?: Load;
  readonly load?: Load;
}

/** War der Eintrag dran? Ein Einschub nur, wenn einer kam oder von Hand eingetragen ist (E-264, B-241). */
export const wasOn = (e: Entry, worked: Worked): boolean => !e.insert || !!worked.inserts || (worked.adjust?.(e.id) ?? 0) > 0;

/** Vergangenes kommt nur aus dem Schnappschuss (P-25): Mengen, die eine Bibliothek schätzt, zählen dann mit dem Standard. */
export const NO_LIB: Lib = new Map();

/** Lasten eines Eintrags in den Runden, die wirklich dran waren (P-34), mindestens die der ersten. Nur aus dem Schnappschuss. */
export function doneLoads(m: Module, entry: Entry, worked: Worked): DoneLoad[] {
  const of = (plan: Load | undefined, step?: number): DoneLoad => {
    const load = withUsed(plan, worked.load?.(entry.id, step));
    return { ...(step === undefined ? {} : { step }), ...(plan ? { plan } : {}), ...(load ? { load } : {}) };
  };
  if (!entry.ramp?.steps.length) return [of(entry.load)];
  const steps = setsIn(m, NO_LIB, worked).flatMap((s) => (s.entry.id === entry.id && s.n > 0 ? [s.step] : []));
  return (steps.length ? [...new Set(steps)] : [1]).map((step) => of(entryIn(entry, m, step).load, step));
}

/** Was von einem Eintrag über das ganze Modul gemacht ist (E-205), bei einseitigen Übungen je Seite (E-031). */
export interface DoneEntry {
  readonly entry: Entry;
  /** Nach Runden und „+ Wdh“, ohne Anpassung. */
  readonly full: number;
  /** Dasselbe in einzelnen Wdh, beide Seiten zusammen: Davon weicht `adjust` ab. */
  readonly single: number;
  readonly done: number;
  /** Max: Die App kennt nur ihre Schätzung. */
  readonly guessed: boolean;
  readonly loads: readonly DoneLoad[];
}

export function doneEntries(m: Module, lib: Lib, worked: Worked): DoneEntry[] {
  const { adjust: _, ...plain } = worked;
  const sum = (sets: readonly WorkedSet[], id: string) => sets.filter((s) => s.entry.id === id).reduce((n, s) => n + s.n, 0);
  const before = setsIn(m, lib, plain);
  const after = setsIn(m, lib, worked);
  return m.entries.map((entry) => {
    const all = sum(before, entry.id);
    const full = Math.round(all / sidesInRow(entry));
    const done = Math.round(sum(after, entry.id) / sidesInRow(entry));
    const guessed = entry.dose.mode === 'max' && full > 0 && worked.adjust?.(entry.id) === undefined;
    return { entry, full, single: Math.round(all), done, guessed, loads: doneLoads(m, entry, worked) };
  });
}

/**
 * Bester Satz eines Eintrags mit Max, je Seite (E-267): Bekannt ist nur die eingetragene Menge, mindestens ein Satz hatte dann
 * den Schnitt, aufgerundet. undefined, solange die Menge nur geschätzt ist.
 */
export function bestMax(
  m: Module,
  entry: Entry,
  lib: Lib,
  worked: Worked,
): { readonly reps: number; readonly total: number; readonly sets: number } | undefined {
  if (entry.dose.mode !== 'max' || entry.measure !== 'reps' || worked.adjust?.(entry.id) === undefined) return undefined;
  const mine = (w: Worked) => setsIn(m, lib, w).filter((s) => s.entry.id === entry.id && s.n > 0);
  const { adjust: _, ...plain } = worked;
  const before = mine(plain);
  // Der AMRAP endet mitten in einer Runde: Was davon schon gemacht war, steckt in der Menge.
  const open = roundCount(m) === undefined && !worked.extraReps && !entry.insert && before.length ? 1 : 0;
  const sets = Math.max(sidesInRow(entry), (before.length + open) * (before[0] && bothSides(before[0].entry) ? 2 : 1));
  const total = Math.round(mine(worked).reduce((n, s) => n + s.n, 0));
  return { reps: Math.ceil(total / sets), total, sets };
}

/**
 * Abweichung für `adjust`, in einzelnen Wdh wie „+ Wdh“, wenn auf der Karte `n` steht. Ohne Abweichung steht nichts da, nur bei
 * Max 0: Die gleiche Zahl bestätigt die Schätzung (B-246).
 */
export function adjustTo(d: DoneEntry, n: number): number | undefined {
  if (n !== d.full) return n * sidesInRow(d.entry) - d.single;
  return d.entry.dose.mode === 'max' ? 0 : undefined;
}

/** Ganze Sätze einer Übung in einem Bereich (E-321). */
export interface RangeSets {
  readonly exercise: Exercise;
  readonly range: Range;
  readonly sets: number;
}

/**
 * Gemachte Sätze mit Gewicht je Übung und Bereich, Regeln in der Spezifikation „Sätze mit Gewicht“ (E-321). Es zählen Sätze,
 * keine Wdh. Links und rechts sind zusammen einer, auch als zwei Zeilen im Verlauf (E-128) und bei „Seite je Runde“: Es gilt je
 * Bereich die Seite mit mehr Sätzen.
 */
export function weightSets(m: Module, lib: Lib, worked: Worked): RangeSets[] {
  if (isEasy(m)) return [];
  const { adjust: _, ...plain } = worked;
  const [before, after] = [setsIn(m, lib, plain), setsIn(m, lib, worked)];
  const rows = new Map<string, { readonly exercise: Exercise; readonly range: Range; both: number; L: number; R: number }>();
  for (const entry of m.entries) {
    const exercise = entry.exerciseId ? lib.get(entry.exerciseId) : undefined;
    if (!exercise) continue;
    const entered = worked.adjust?.(entry.id) !== undefined;
    for (const { set, reps } of countedSets(entry, m, before, after, entered, (n) => filledSets(entry, m, n, lib, worked.guess))) {
      const load = withUsed(set.entry.load, worked.load?.(entry.id, entry.ramp?.steps.length ? set.step : undefined));
      if (!hasWeights(exercise) && !(load?.kind === 'added' && load.kg)) continue;
      const range = rangeOfSet(set.entry, m, reps);
      if (!range) continue;
      const key = `${sourceId(entry)}|${range}`;
      const row = rows.get(key) ?? { exercise, range, both: 0, L: 0, R: 0 };
      rows.set(key, row);
      row[set.side ?? 'both']++;
    }
  }
  return [...rows.values()].map(({ exercise, range, both, L, R }) => ({ exercise, range, sets: both + Math.max(L, R) }));
}

/** So viele Sätze eines Eintrags, wie `total` füllt, Runde für Runde: Eingetragen ist nur die Menge, keine Runde. */
function filledSets(entry: Entry, m: Module, total: number, lib: Lib, guess: Worked['guess']): WorkedSet[] {
  const out: WorkedSet[] = [];
  let left = total;
  for (let r = 1; left > ROUNDING && r <= MAX_ROUNDS; r++)
    for (const s of entry.insert ? [insertSet(entry, m, r, lib, guess)] : roundSets(m, r, lib, guess))
      if (s.entry.id === entry.id) {
        out.push({ ...s, n: Math.min(left, s.n) });
        left -= s.n;
      }
  return out;
}

/**
 * Welche Sätze eines Eintrags zählen, mit ihren Wdh je Seite. Fehlendes streicht hinten ganze Sätze; Zusätzliches keinen neuen,
 * außer es gab noch keinen. Bei Max sagt die Menge nichts über die Zahl der Sätze, dafür der Schnitt etwas über ihre Wdh, sobald
 * sie eingetragen ist, auch als bestätigte Schätzung (B-246).
 */
function countedSets(
  entry: Entry,
  m: Module,
  before: readonly WorkedSet[],
  after: readonly WorkedSet[],
  entered: boolean,
  filled: (total: number) => readonly WorkedSet[],
) {
  const mine = (sets: readonly WorkedSet[]) => sets.filter((s) => s.entry.id === entry.id && s.n > 0);
  const total = (sets: readonly WorkedSet[]) => sets.reduce((n, s) => n + s.n, 0);
  const [was, done] = [mine(before), mine(after)];
  const [extra] = done;
  if (!extra) return [];
  const isMax = entry.dose.mode === 'max';
  const size = (s: WorkedSet) => s.perSet * sidesOf(s.entry, m);
  const sets = was.length ? (isMax || total(done) > total(was) ? was : done) : isMax ? [extra] : filled(extra.n);
  const average = isMax && entered ? Math.round(total(done)) / sets.length : undefined;
  return sets.map((set) => ({ set, reps: (average ?? size(set)) / (bothSides(set.entry) ? 2 : 1) }));
}

/**
 * Der gewählte Bereich, sonst der zu den Wdh; Meter, Zeit und Cal sagen keinen. Ändern sich mit dem Gewicht auch die Wdh, gehen
 * die Wdh vor: Der gewählte Bereich passt dann nur im Schnitt.
 */
function rangeOfSet(e: Entry, m: Module, reps: number): Range | undefined {
  const byReps = e.measure === 'reps' ? rangeForReps(reps) : undefined;
  const changing = e.ramp && e.dose.mode === 'schema' && new Set(m.schema).size > 1;
  return (changing ? byReps : undefined) ?? rangeOf(e) ?? byReps;
}

/**
 * Einträge, von denen nicht jede geplante Wdh-Zahl mindestens einmal als ganzer Satz geschafft ist: bei 21-15-9 fehlt die 9, bei
 * 5 Wdh waren es nur 3 (B-138). `rounds` sind die geplanten Runden.
 */
export function brokenEntries(m: Module, lib: Lib, worked: Worked, rounds: number): Entry[] {
  const { adjust, ...plain } = worked;
  const planned = setsIn(m, lib, { ...plain, rounds, extraReps: 0 });
  const whole = setsIn(m, lib, plain).filter((s) => s.n >= s.perSet * sidesOf(s.entry, m));
  return m.entries.filter(
    ({ id }) =>
      (adjust?.(id) ?? 0) < 0 || planned.some((p) => p.entry.id === id && !whole.some((s) => s.entry.id === id && s.perSet === p.perSet)),
  );
}

/** Jeder gemachte Satz, der für ein Muster zählt: Übung bekannt, nicht aus Warm-up oder Cool-down (E-277). */
function eachSet(w: Workout, lib: Lib, worked: WorkedIn, visit: (ex: Exercise, e: Entry, perSet: number, n: number) => void): void {
  w.modules.forEach((m, i) => {
    if (isEasy(m)) return;
    for (const { entry, perSet: v, n } of setsIn(m, lib, worked(i))) {
      const ex = entry.exerciseId ? lib.get(entry.exerciseId) : undefined;
      if (ex && n > 0) visit(ex, entry, v, n);
    }
  });
}

/** Gemachte Menge eines Musters. */
export interface Amount {
  readonly reps: number;
  readonly meters: number;
  readonly seconds: number;
}
export const NO_AMOUNT: Amount = { reps: 0, meters: 0, seconds: 0 };
/** Freies Training und Cal haben keine Menge, die ein Muster zählt. */
export const hasAmount = (a: Amount): boolean => a.reps + a.meters + a.seconds > 0;
export const addAmount = (a: Amount, b: Amount): Amount => ({
  reps: a.reps + b.reps,
  meters: a.meters + b.meters,
  seconds: a.seconds + b.seconds,
});

/** Vor dem Workout: so viele Runden, wie geschätzt gehen. */
const asPlanned =
  (w: Workout, lib: Lib): WorkedIn =>
  (i) => ({ rounds: estimatedRounds(w, i, lib) ?? 0, inserts: estimatedInserts(w, i, lib) });

/** Mengen je Muster mit Richtung (E-203), ohne `worked` geschätzt; Cal haben kein Muster, das sie zählt. */
export function amounts(w: Workout, lib: Lib, worked: WorkedIn = asPlanned(w, lib)): Map<Pattern, Amount> {
  const out = new Map<Pattern, Amount>();
  eachSet(w, lib, worked, (ex, e, _, n) => {
    if (e.measure === 'calories') return;
    for (const p of countedPatterns(ex)) out.set(p, addAmount(out.get(p) ?? NO_AMOUNT, { ...NO_AMOUNT, [e.measure]: perSide(e, n) }));
  });
  for (const [p, a] of out) out.set(p, { reps: Math.round(a.reps), meters: Math.round(a.meters), seconds: Math.round(a.seconds) });
  return out;
}

/** Arbeitszeit in s je Schlüssel einer Übung, Menge ÷ Tempo: macht Wdh, Meter und Zeit vergleichbar (E-218). */
function timeBy<K>(w: Workout, lib: Lib, worked: WorkedIn, keysOf: (ex: Exercise) => readonly K[]): Map<K, number> {
  const out = new Map<K, number>();
  eachSet(w, lib, worked, (ex, e, _, n) => {
    if (e.measure === 'calories') return;
    const sec = e.measure === 'seconds' ? n : (n / tempoOf(e, lib)) * 10;
    for (const k of keysOf(ex)) out.set(k, (out.get(k) ?? 0) + sec);
  });
  return out;
}

/** Arbeitszeit je Muster in s. */
export const workTime = (w: Workout, lib: Lib, worked: WorkedIn = asPlanned(w, lib)): Map<Pattern, number> =>
  timeBy(w, lib, worked, countedPatterns);

/** Arbeitszeit je Körperregion in s (E-291). */
export const regionTime = (w: Workout, lib: Lib, worked: WorkedIn): Map<Region, number> =>
  timeBy(w, lib, worked, (ex) => regionsOf(countedPatterns(ex)));

/**
 * Menge je Muster, Wdh auch je Bereich; welche Muster zählen, sagt `countedFamilies` (E-202). Der Bereich kommt aus dem
 * Arbeitsgewicht des Eintrags, sonst aus den Wdh je Satz (E-126). Kalorien zählen für kein Muster. Zuerst die Muster mit den
 * meisten Wdh, dann nach Metern, dann nach Zeit (E-250). Ohne `worked` ist es die Schätzung vor dem Workout; danach nennt
 * `worked` je Modul, was wirklich gemacht wurde (`workedIn`, B-131).
 */
export function balance(w: Workout, lib: Lib, worked: WorkedIn = asPlanned(w, lib)): PatternTotal[] {
  const sums = new Map<PatternFamily, { readonly byRange: Map<Range, number>; meters: number; seconds: number }>();
  eachSet(w, lib, worked, (ex, e, perSetReps, n) => {
    if (e.measure === 'calories') return;
    const range = rangeOf(e) ?? rangeForReps(perSetReps);
    for (const f of countedFamilies(ex)) {
      const sum = sums.get(f) ?? { byRange: new Map<Range, number>(), meters: 0, seconds: 0 };
      sums.set(f, sum);
      if (e.measure === 'reps') sum.byRange.set(range, (sum.byRange.get(range) ?? 0) + perSide(e, n));
      else sum[e.measure] += perSide(e, n);
    }
  });
  const out: PatternTotal[] = [];
  for (const [family, sum] of sums) {
    const byRange: Partial<Record<Range, number>> = {};
    let exact = 0;
    let reps = 0;
    for (const [r, n] of sum.byRange) {
      exact += n;
      // Gerundet wird die laufende Summe: So ergeben die Bereiche zusammen die Zahl, die auch der Fortschritt zeigt (B-223).
      const v = Math.round(exact) - reps;
      if (v === 0) continue;
      byRange[r] = v;
      reps += v;
    }
    const amount: Amount = { reps, meters: Math.round(sum.meters), seconds: Math.round(sum.seconds) };
    if (hasAmount(amount)) out.push({ family, amount, byRange });
  }
  return out.sort(({ amount: a }, { amount: b }) => b.reps - a.reps || b.meters - a.meters || b.seconds - a.seconds);
}

/**
 * Muster in der Reihenfolge der Bilanz, dahinter die ohne Menge (nur Kalorien): Sie zählen für Filter und Liste mit
 * (B-025).
 */
export function workoutFamilies(w: Workout, lib: Lib, totals: readonly PatternTotal[] = balance(w, lib)): PatternFamily[] {
  return [...new Set([...totals.map((t) => t.family), ...patternsIn(w, lib).map(familyOf)])];
}

/** Alle Muster des Workouts, die zählen, mit Richtung; auch die ohne Wdh. */
export const patternsIn = (w: Workout, lib: Lib): Pattern[] => [
  ...new Set(
    mainModules(w)
      .flatMap((m) => m.entries.flatMap((e) => lib.get(e.exerciseId ?? '') ?? []))
      .flatMap(countedPatterns),
  ),
];

/** Ein Teil, das ein Eintrag braucht: Gerät, weiteres Equipment oder Zusatz; `load` nur an dem Teil, das wiegt (B-091). */
export interface GearPart {
  readonly name: string;
  readonly load?: Load;
}

/** Was bereitliegen muss (Briefing „Bereitlegen“, E-103): je Teil die Lasten, oder eine Strecke ohne Gerät. */
export interface Need {
  /** Name des Teils („Kettlebell“, „Weight Vest“); fehlt bei der Strecke. */
  readonly equipment?: string;
  /** Verschiedene Lasten, erst einzelne, dann doppelte, je leichteste zuerst („24 · 2 × 16 kg“). */
  readonly loads: readonly Load[];
  /** Längste Strecke ohne Gerät in m (Bear Crawl). */
  readonly meters?: number;
  /** Übungen, die es brauchen. */
  readonly names: readonly string[];
  /** Modul des ersten Einsatzes, für „erst im Finisher“. */
  readonly from: number;
}

/** Alles, was in einer größeren Zahl gleicher Stücke schon enthalten ist, fällt weg: 24 kg neben 2 × 24 kg (B-189). */
const withoutIncluded = (loads: readonly Load[]): Load[] =>
  loads.filter((l) => !loads.some((x) => x.kind === l.kind && x.kg === l.kg && (x.count ?? 1) > (l.count ?? 1)));

/**
 * `partsOf` nennt die Teile eines Eintrags, am Ort mit den Namen von dort (i18n liefert sie). Steigt das Gewicht je Runde, liegt
 * jedes bereit, im AMRAP für die geschätzten Runden (E-262).
 */
export function needs(w: Workout, lib: Lib, partsOf: (e: Entry) => readonly GearPart[]): Need[] {
  type Acc = { equipment?: string; loads: Map<string, Load>; meters?: number; names: Set<string>; from: number };
  const byKey = new Map<string, Acc>();
  w.modules.forEach((m, i) => {
    const all = m.entries.flatMap((e) => {
      const known = (e.ramp?.steps.length ?? 0) + 1;
      const n = known > 1 && roundCount(m) === undefined ? Math.min(known, Math.ceil(estimatedRounds(w, i, lib) ?? known)) : known;
      return Array.from({ length: Math.max(1, n) }, (_, k) => entryIn(e, m, k + 1));
    });
    for (const e of all) {
      const parts = partsOf(e);
      const at = (key: string): Acc => {
        const need = byKey.get(key) ?? { ...(key ? { equipment: key } : {}), loads: new Map(), names: new Set(), from: i };
        need.names.add(e.name);
        byKey.set(key, need);
        return need;
      };
      for (const { name, load } of parts) {
        const need = at(name);
        if (load?.kg !== undefined) need.loads.set(`${load.count ?? 1}|${load.kind ?? ''}|${load.kg}`, load);
      }
      if (!parts.length && e.measure === 'meters') {
        const need = at('');
        const v =
          e.dose.mode === 'fixed' ? e.dose.value : Math.max(0, ...(m.schema ?? []).map((_, r) => resolveDose(e, m, r + 1).value ?? 0));
        need.meters = Math.max(need.meters ?? 0, v);
      }
    }
  });
  return [...byKey.values()].map((n) => ({
    ...(n.equipment ? { equipment: n.equipment } : {}),
    loads: withoutIncluded([...n.loads.values()]).sort((a, b) => (a.count ?? 1) - (b.count ?? 1) || (a.kg ?? 0) - (b.kg ?? 0)),
    ...(n.meters ? { meters: n.meters } : {}),
    names: [...n.names],
    from: n.from,
  }));
}
