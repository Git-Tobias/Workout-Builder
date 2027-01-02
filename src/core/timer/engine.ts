import {
  entryHold,
  insertOf,
  insertSec,
  isTimeDriven,
  type Part,
  partsTotalMs,
  roundCount,
  roundModule,
  roundRest,
  roundSide,
  takesTurns,
  turnIndex,
  turnOf,
  workIn,
} from './dose';
import type { Module, Side, Workout } from './model';

// Timer-Engine als reine Funktion über ein Ereignisprotokoll (Doku 16, Architektur):
// Der Zustand wird aus Workout + Ereignissen + aktueller Zeit neu berechnet. So gibt es keine
// Abdrift (Zeit kommt immer von der Uhr, nie aus gezählten Ticks), und nach einem Neuladen
// stellt dasselbe Protokoll denselben Zustand wieder her (Autosave, FA-84).

/** Arten der Ereignisse; auch die Prüfung des gespeicherten Protokolls nutzt diese Liste. */
export const EVENT_TYPES = ['start', 'pause', 'resume', 'round', 'focus', 'jump', 'next', 'skip', 'finish', 'undo'] as const;

/** So lange lässt sich eine versehentlich getippte Runde oder ein versehentliches Ende zurücknehmen (E-123, E-345). */
export const UNDO_WINDOW_MS = 60_000;

/** Was sich zurücknehmen lässt: Runde, „Modul beenden“, „Workout beenden“. */
export type Undoable = 'round' | 'skip' | 'finish';

/** So lange zählt ein Runden-Tipp nach einer von selbst abgeschlossenen Runde nicht (Tipp aus Gewohnheit, E-127). */
const AUTO_ROUND_GRACE_MS = 3_000;

/** So kurz nach „Runde fertig“ übersprang „Weiter“ früher nichts (E-186); gespeicherte Protokolle müssen dasselbe ergeben (P-11). */
const OLD_DOUBLE_TAP_MS = 1_000;

/** Dauer eines Einschubs, wenn sie beim Start niemand geschätzt hat. */
const FALLBACK_INSERT_SEC = 30;

const isCycling = (m: Module) => m.format.kind === 'amrap' || m.format.kind === 'amrapUntilCap';

/** Runden mit fester Dauer, die von selbst enden. */
const hasWindows = (m: Module) => m.format.kind === 'everyX' || m.format.kind === 'intervals';

/** Zeitpunkte in ms der Wanduhr (Adapter `clock`). */
export type TimerEvent =
  | { readonly type: 'start'; readonly at: number }
  | { readonly type: 'pause'; readonly at: number }
  | { readonly type: 'resume'; readonly at: number }
  /** For Time: Runde fertig. AMRAP: Runde +1 (E-043). */
  | { readonly type: 'round'; readonly at: number }
  /**
   * Fokus auf die nächste Übung der Runde (E-055) oder auf die mit `index` (Antippen, E-127).
   * In zeitgesteuerten Modulen springt die Abfolge zu dieser Übung.
   */
  | { readonly type: 'focus'; readonly at: number; readonly index?: number }
  /** Timer ohne Übungen: zu einem Schritt des laufenden Moduls springen, auch zurück zum Anfang (E-127). */
  | { readonly type: 'jump'; readonly at: number; readonly index: number }
  /** Vorlauf, Pause oder Übergang überspringen, weiter zum nächsten Abschnitt (E-131). Arbeit bleibt unberührt. */
  | { readonly type: 'next'; readonly at: number }
  /** Aktuelles Modul vorzeitig beenden, weiter zum nächsten. */
  | { readonly type: 'skip'; readonly at: number }
  /** Ganzes Workout beenden, auch vorzeitig (E-043). */
  | { readonly type: 'finish'; readonly at: number }
  /** Nimmt die Runde oder das Ende mit dem Zeitpunkt `ref` zurück, als hätte man nie getippt (E-123, E-345). */
  | { readonly type: 'undo'; readonly at: number; readonly ref: number };

/** prep = Vorlauf, between = Übergang zwischen Modulen (Pause oder Countdown). */
export type SegmentKind = 'prep' | 'work' | 'rest' | 'between';

export interface Segment {
  readonly kind: SegmentKind;
  readonly moduleIndex: number;
  /** Runde im Modul, 1-basiert; 0 bei Vorlauf und Übergängen. */
  readonly round: number;
  /** Feste Dauer; fehlt bei selbstgesteuerten Runden (For Time) und Restzeit-AMRAP. */
  readonly durationMs?: number;
}

/** So viele Rundenzeiten behält ein Ergebnis je Modul. */
export const MAX_SPLITS = 1000;

export interface ModuleResult {
  readonly moduleIndex: number;
  readonly startMs: number;
  readonly endMs: number;
  /** Ende jeder abgeschlossenen For-Time-Runde und jeder getippten AMRAP-Runde, relativ zum Modulstart (FA-81, E-289); ältere AMRAPs haben keine. */
  readonly splitsMs: readonly number[];
  /** Beginn jeder For-Time-Runde wie `splitsMs`; nur mit Pause zwischen den Runden, sonst beginnt sie am Split davor (E-186). */
  readonly roundStartsMs?: readonly number[];
  /** Getippte AMRAP-Runden. */
  readonly rounds: number;
  /** Abgeschlossene Fenster (EMOM) oder Arbeitsabschnitte (Intervalle); fehlt sonst und bei älteren Einträgen (B-133). */
  readonly windowsDone?: number;
  /** Einschübe, die dran waren (E-264); fehlt ohne Einschub. */
  readonly inserts?: number;
  /** Nur bei Nachgetragenem: geschätzter Anteil eines Warm-ups oder Cool-downs an der Dauer, 0 bis 1 (E-280). */
  readonly share?: number;
  /** Durch Time Cap beendet. */
  readonly capped: boolean;
  /** Durch „Modul beenden“ oder „Finish“ vorzeitig beendet. */
  readonly skipped: boolean;
}

/** Dauer jeder abgeschlossenen Runde mit Zeit, ohne die Pausen dazwischen. */
export const lapsOf = (r: ModuleResult): number[] => r.splitsMs.map((s, i) => s - (r.roundStartsMs?.[i] ?? r.splitsMs[i - 1] ?? 0));

export type Status = 'idle' | 'running' | 'paused' | 'done';

/** Aktiv oder passiv, für Farbe und Klang (Tobis Test 16.12.: von Weitem erkennbar). */
export type Phase = 'work' | 'rest';

/** Laufende Zeit der Übung im Fokus (Haltezeit oder Intervall), für Ladebalken und Signaltöne. */
export interface Hold {
  /** Gleich, solange es dieselbe Haltezeit ist. */
  readonly key: string;
  /** Kurze Vorbereitung vor der Haltezeit (E-123), 0 = keine. */
  readonly prepMs: number;
  readonly durationMs: number;
  /** Seit Beginn der Vorbereitung, nicht begrenzt: ab `prepMs + durationMs` ist die Zeit um. */
  readonly elapsedMs: number;
  /**
   * entry = selbst gewählte Zeit-Übung; sequence = vom Timer nacheinander gewählt;
   * segment = die Haltezeit ist der Abschnitt selbst (Intervalle), Klänge kommen dann vom Abschnitt.
   */
  readonly source: 'entry' | 'sequence' | 'segment';
  /** Begann von selbst, weil die Haltezeit davor in der Abfolge um war. */
  readonly auto: boolean;
  /** Seite bei einseitigen Übungen (E-028). */
  readonly side?: Side | undefined;
}

/** Stand des Einschubs im laufenden Modul (E-264). */
export interface InsertView {
  /** Der wievielte gerade dran ist oder als Nächstes kommt. */
  readonly no: number;
  readonly now: boolean;
  /** Zeit bis zum nächsten; fehlt, wenn vor dem Ende des Moduls keiner mehr kommt. */
  readonly dueInMs?: number;
}

export interface TimerView {
  readonly status: Status;
  readonly segment?: Segment | undefined;
  readonly segmentIndex: number;
  /** Aktive Zeit seit Start ohne Pausen (E-043: Pausen zählen nicht als Arbeitszeit). */
  readonly activeMs: number;
  /** Aktive Zeit seit Beginn des ersten Moduls: der Vorlauf ist kein Training (Brutto-Zeit, Gesamtzeit). */
  readonly workoutMs: number;
  /** Aktive Zeit seit Beginn des laufenden Abschnitts. */
  readonly segmentMs: number;
  /** Anzuzeigende Uhr in ms. */
  readonly clockMs: number;
  readonly countsDown: boolean;
  /** Restzeit des aktuellen zeitgesteuerten Abschnitts (für 3-2-1, E-050). */
  readonly segmentRemainingMs?: number | undefined;
  /** Restzeit bis zum Time Cap des Moduls bzw. der gemeinsamen Uhr. */
  readonly capRemainingMs?: number | undefined;
  /** So lang ist die laufende Arbeit, wenn die Uhr sie beendet: der Abschnitt, sonst Modulbeginn bis Cap (E-201). */
  readonly workMs?: number | undefined;
  readonly totalRounds?: number | undefined;
  readonly amrapRounds: number;
  readonly focusIndex: number;
  readonly phase: Phase;
  readonly hold?: Hold | undefined;
  readonly insert?: InsertView | undefined;
  /** Zuletzt getippte Runde oder letztes Ende, solange es sich noch zurücknehmen lässt (Zeitpunkt für das undo-Ereignis). */
  readonly undoRef?: number | undefined;
  readonly undoKind?: Undoable | undefined;
  /** Zählt, wie oft eine selbst gewählte Zeit-Übung um war und der Timer von allein weiterging (für den Klang). */
  readonly autoSteps: number;
  readonly results: readonly ModuleResult[];
  /** Uhrzeit, zu der das Workout endete, auch wenn man später nachsieht (E-206). */
  readonly endedAt?: number | undefined;
}

const DEFAULT_PREP_MS = 10_000;

/** Geplante Gesamtdauer, wenn jeder Abschnitt eine feste Dauer hat; sonst undefined (For Time, Restzeit-AMRAP). */
export function plannedTotalMs(plan: readonly Segment[]): number | undefined {
  let sum = 0;
  for (const s of plan) {
    if (s.durationMs === undefined) return undefined;
    sum += s.durationMs;
  }
  return sum;
}

/** Ablaufplan aus den Modulen: Vorlauf, Runden, Pausen, Übergänge. */
export function buildPlan(workout: Workout, prepMs = DEFAULT_PREP_MS): Segment[] {
  workout.modules.forEach((m, i) => {
    // Ohne Uhr davor wäre die Restzeit null: lieber laut scheitern als still überspringen.
    if (m.format.kind === 'amrapUntilCap' && capOwner(workout, i) === undefined) {
      throw new Error(`Modul „${m.title}“: AMRAP in der Restzeit braucht davor ein For-Time-Modul mit Cap.`);
    }
  });
  const segments: Segment[] = [];
  if (prepMs > 0) segments.push({ kind: 'prep', moduleIndex: 0, round: 0, durationMs: prepMs });
  workout.modules.forEach((m, i) => {
    segments.push(...moduleSegments(m, i));
    const t = m.transition;
    const isLast = i === workout.modules.length - 1;
    if (!isLast && t.kind !== 'direct' && t.sec > 0) {
      segments.push({ kind: 'between', moduleIndex: i + 1, round: 0, durationMs: t.sec * 1000 });
    }
  });
  return segments;
}

function moduleSegments(m: Module, i: number): Segment[] {
  const f = m.format;
  const n = roundCount(m) ?? 1;
  const out: Segment[] = [];
  switch (f.kind) {
    case 'forTime':
      for (let r = 1; r <= n; r++) {
        out.push({ kind: 'work', moduleIndex: i, round: r });
        if (r < n && roundRest(m) > 0) out.push({ kind: 'rest', moduleIndex: i, round: r, durationMs: roundRest(m) * 1000 });
      }
      break;
    case 'amrap':
      out.push({ kind: 'work', moduleIndex: i, round: 1, durationMs: f.durationSec * 1000 });
      break;
    case 'amrapUntilCap':
      out.push({ kind: 'work', moduleIndex: i, round: 1 });
      break;
    case 'everyX':
      for (let r = 1; r <= n; r++) out.push({ kind: 'work', moduleIndex: i, round: r, durationMs: f.intervalSec * 1000 });
      break;
    case 'intervals':
      for (let r = 1; r <= n; r++) {
        out.push({ kind: 'work', moduleIndex: i, round: r, durationMs: workIn(f, turnOf(m, r)) * 1000 });
        const last = r === n;
        if (f.restSec > 0 && !(last && f.skipLastRest)) {
          out.push({ kind: 'rest', moduleIndex: i, round: r, durationMs: f.restSec * 1000 });
        }
      }
      break;
    case 'rest':
      out.push({ kind: 'rest', moduleIndex: i, round: 0, durationMs: f.durationSec * 1000 });
      break;
  }
  return out;
}

/** Eine Haltezeit der Abfolge und zu welcher Übung sie gehört. */
interface Slot extends Part {
  readonly entry: number;
}

/** Stand der Übungsfolge in einem zeitgesteuerten Modul nach `elapsed` ms Abfolge-Zeit. */
interface SequenceState {
  readonly list: readonly Slot[];
  readonly index: number;
  /** Beginn der Vorbereitung dieser Haltezeit und des laufenden Durchgangs, in Abfolge-Zeit. */
  readonly startMs: number;
  readonly cycleStartMs: number;
  /** Abgeschlossene Durchgänge (AMRAP zählt so die Runden). */
  readonly cycles: number;
  /** Alle Übungen der Runde sind durch (nicht bei AMRAP, das beginnt von vorn). */
  readonly finished: boolean;
}

/** Ohne die erste Vorbereitung, wenn die Runde schon mit einem hörbaren 3-2-1 begann (E-123). */
function skipFirst<P extends Part>(list: readonly P[], skip: boolean): P[] {
  return list.map((p, i) => (i === 0 && skip ? { ...p, prepMs: 0 } : p));
}

/** Alle Haltezeiten der Runde nacheinander, reihum nur die eine. */
function slots(m: Module, round: number, skipFirstPrep: boolean): Slot[] {
  const turn = turnIndex(m, round);
  const all = m.entries.flatMap((e, entry) => {
    const h = turn === undefined || turn === entry ? entryHold(e, m, turnOf(m, round)) : undefined;
    return h ? [{ ...h, entry }] : [];
  });
  return skipFirst(all, skipFirstPrep);
}

/** Welche Haltezeit bei `t` läuft und wann ihre Vorbereitung begann; nach dem Ende bleibt die letzte stehen. */
function locate(list: readonly Part[], t: number): { index: number; startMs: number } {
  let start = 0;
  for (let i = 0; i < list.length; i++) {
    const x = list[i] as Part;
    const len = x.prepMs + x.durationMs;
    if (t < start + len || i === list.length - 1) return { index: i, startMs: start };
    start += len;
  }
  return { index: 0, startMs: 0 };
}

function sequenceTotal(m: Module, round: number, skipFirstPrep: boolean): number {
  return partsTotalMs(slots(m, round, skipFirstPrep));
}

function sequenceAt(m: Module, round: number, elapsed: number, skipFirstPrep: boolean): SequenceState {
  const first = slots(m, round, skipFirstPrep);
  const t0 = partsTotalMs(first);
  const cycling = isCycling(m);
  // Ab dem zweiten AMRAP-Durchgang hat auch die erste Übung ihre Vorbereitung.
  const again = cycling ? slots(m, round, false) : first;
  const tn = partsTotalMs(again);
  const cycles = cycling && elapsed >= t0 && tn > 0 ? 1 + Math.floor((elapsed - t0) / tn) : 0;
  const list = cycles > 0 ? again : first;
  const base = cycles > 0 ? t0 + (cycles - 1) * tn : 0;
  const finished = !cycling && elapsed >= t0;
  const at = locate(list, cycling ? elapsed - base : Math.min(elapsed, t0));
  return { list, index: at.index, startMs: base + at.startMs, cycleStartMs: base, cycles, finished };
}

/** Abfolge-Zeit, zu der die Übung `entry` im laufenden Durchgang beginnt (Antippen im zeitgesteuerten Modul). */
function sequenceStartOf(m: Module, round: number, elapsed: number, skipFirstPrep: boolean, entry: number): number {
  const q = sequenceAt(m, round, elapsed, skipFirstPrep);
  const k = q.list.findIndex((x) => x.entry === entry);
  return k < 0 ? elapsed : q.cycleStartMs + partsTotalMs(q.list.slice(0, k));
}

/** Haltezeit der selbst gewählten Übung im Fokus; ohne Vorbereitung direkt nach einem 3-2-1. */
function focusHold(m: Module, seg: Segment, c: Cursor): Part | undefined {
  const e = m.entries[c.focus];
  if (!e) return undefined;
  // Im AMRAP zählen die getippten Runden: Schema-Stufe und Seite je Runde.
  const round = isCycling(m) ? (c.rounds.get(seg.moduleIndex) ?? 0) + 1 : turnOf(m, seg.round);
  const h = entryHold(e, m, round);
  return h && c.focusAt === c.segStart && c.afterCountdown ? { ...h, prepMs: 0 } : h;
}

/** Index des Moduls, dessen Uhr ein Restzeit-AMRAP teilt (das For-Time-Modul davor mit Cap). */
export function capOwner(workout: Workout, moduleIndex: number): number | undefined {
  const m = workout.modules[moduleIndex];
  if (m?.format.kind !== 'amrapUntilCap') return undefined;
  const prev = workout.modules[moduleIndex - 1];
  return prev?.format.kind === 'forTime' && prev.format.capSec ? moduleIndex - 1 : undefined;
}

/** Ende der Cap-Uhr, die für ein Modul gilt (eigene bei For Time, geteilte bei Restzeit-AMRAP). */
function capEndMs(workout: Workout, moduleStart: ReadonlyMap<number, number>, moduleIndex: number): number | undefined {
  const m = workout.modules[moduleIndex];
  if (!m) return undefined;
  const owner = m.format.kind === 'forTime' ? moduleIndex : capOwner(workout, moduleIndex);
  if (owner === undefined) return undefined;
  const f = workout.modules[owner]?.format;
  const start = moduleStart.get(owner);
  if (f?.kind !== 'forTime' || !f.capSec || start === undefined) return undefined;
  return start + f.capSec * 1000;
}

interface Cursor {
  index: number;
  segStart: number;
  moduleStart: Map<number, number>;
  splits: Map<number, number[]>;
  /** Beginn der Runden, nur bei Pausen dazwischen (`roundStartsMs`). */
  roundStarts: Map<number, number[]>;
  rounds: Map<number, number>;
  /** Abgeschlossene Runden mit fester Dauer (`windowsDone`). */
  windows: Map<number, Set<number>>;
  ended: Map<number, { end: number; capped: boolean; skipped: boolean }>;
  focus: number;
  /** Aktive Zeit, seit der die Übung im Fokus steht (Start der Haltezeit). */
  focusAt: number;
  /** So lange stand die Haltezeit im Fokus wegen eines Einschubs still. */
  focusHeld: number;
  /** EMOM/EXMOM: Runde im Fenster fertig getippt, der Rest ist Pause (E-039). */
  windowDone: boolean;
  /** Letzte wirksam getippte Runde oder letztes Ende: Zeitpunkt, Abschnitt und ob sie nur ein EMOM-Fenster beendet hat. */
  lastStep?: { at: number; kind: Undoable; index: number; windowOnly: boolean };
  /** Tipp, der das Workout beendet hat (nur dann bietet die Ergebnis-Seite das Zurücknehmen an). */
  doneBy?: number;
  /** Begann der Abschnitt von selbst nach einem hörbaren 3-2-1? Dann braucht die erste Übung keine Vorbereitung. */
  afterCountdown: boolean;
  /** Verschiebung der Abfolge in zeitgesteuerten Modulen, wenn man eine Übung antippt (E-127). */
  seqShift: number;
  /** Wie oft der Timer nach einer selbst gewählten Zeit-Übung von allein weiterging. */
  autoSteps: number;
  /** Wann der Timer zuletzt selbst eine Runde abgeschlossen hat (aktive Zeit). */
  autoRoundAt?: number;
  /** Wann man in der Abfolge eine Übung angetippt hat; diese Haltezeit beginnt nicht „von selbst“. */
  jumpAt?: number | undefined;
  /** Einschübe je Modul, die schon dran waren (E-264). */
  inserts: Map<number, number>;
  /** Beginn des Einschubs, der gerade dran ist (aktive Zeit). */
  insertAt?: number | undefined;
}

/** Während eines Einschubs steht der Ablauf der Runde still: So spät ist es für ihn. */
const roundTime = (c: Cursor, at: number): number => (c.insertAt === undefined ? at : Math.max(c.insertAt, c.segStart));

/** Festes Ende des laufenden Moduls, soweit bekannt: Cap oder Dauer des AMRAP. */
function moduleEndMs(workout: Workout, seg: Segment, c: Cursor): number | undefined {
  const cap = capEndMs(workout, c.moduleStart, seg.moduleIndex);
  return cap ?? (workout.modules[seg.moduleIndex]?.format.kind === 'amrap' ? c.segStart + (seg.durationMs ?? 0) : undefined);
}

/** Von selbst laufendes Ende eines For Time nur über Zeit (B-239); `m` ohne den Einschub. */
function sequenceEndMs(m: Module, plan: readonly Segment[], c: Cursor): number | undefined {
  if (m.format.kind !== 'forTime' || !isTimeDriven(m)) return undefined;
  const moduleIndex = plan[c.index]?.moduleIndex;
  let end = c.segStart - c.seqShift;
  for (let i = c.index; plan[i]?.moduleIndex === moduleIndex && inModule(plan[i]); i++) {
    const s = plan[i] as Segment;
    const skipFirstPrep = i === c.index ? c.afterCountdown : plan[i - 1]?.durationMs !== undefined;
    end += s.durationMs ?? sequenceTotal(m, s.round, skipFirstPrep);
  }
  return end;
}

/** Wann der nächste Einschub kommt; nie genau am Ende des Moduls oder danach. */
function nextInsertMs(workout: Workout, plan: readonly Segment[], c: Cursor): number | undefined {
  const seg = plan[c.index];
  if (!inModule(seg)) return undefined;
  const m = workout.modules[seg.moduleIndex];
  const start = c.moduleStart.get(seg.moduleIndex);
  const e = m && insertOf(m);
  if (!e || start === undefined) return undefined;
  const at = start + ((c.inserts.get(seg.moduleIndex) ?? 0) + 1) * e.insert.everySec * 1000;
  const ends = [moduleEndMs(workout, seg, c), sequenceEndMs(roundModule(m), plan, c)];
  return ends.every((end) => end === undefined || at < end) ? at : undefined;
}

const inModule = (s: Segment | undefined): s is Segment => s !== undefined && (s.kind === 'work' || s.kind === 'rest');

/** Berechnet den Zustand zum Zeitpunkt `now` aus dem Protokoll. */
export function replay(full: Workout, plan: readonly Segment[], events: readonly TimerEvent[], now: number): TimerView {
  // Alles rund um Runden rechnet ohne den Einschub (E-264).
  const workout: Workout = { ...full, modules: full.modules.map(roundModule) };
  const c: Cursor = {
    index: 0,
    segStart: 0,
    moduleStart: new Map(),
    splits: new Map(),
    roundStarts: new Map(),
    rounds: new Map(),
    windows: new Map(),
    ended: new Map(),
    focus: 0,
    focusAt: 0,
    focusHeld: 0,
    windowDone: false,
    afterCountdown: false,
    seqShift: 0,
    autoSteps: 0,
    inserts: new Map(),
  };
  let status: Status = 'idle';
  let activeBase = 0;
  let runningSince = 0;
  let doneAt = 0;
  /** Uhrzeit des letzten Ereignisses: So spät ist es, wenn man in der Pause beendet. */
  let lastAt = 0;
  const active = (t: number) => (status === 'running' ? activeBase + Math.max(0, t - runningSince) : activeBase);
  /** Umkehrung von `active`. */
  const clockAt = (a: number) => (status === 'running' ? runningSince + a - activeBase : lastAt);
  let endedAt: number | undefined;

  const capEnd = (moduleIndex: number) => capEndMs(workout, c.moduleStart, moduleIndex);

  const endModule = (moduleIndex: number, at: number, capped: boolean, skipped: boolean) => {
    if (c.ended.has(moduleIndex)) return;
    c.ended.set(moduleIndex, { end: at, capped, skipped });
    // Zeitgesteuertes AMRAP zählt seine Runden selbst.
    const m = workout.modules[moduleIndex];
    const seg = plan[c.index];
    const cycling = m !== undefined && isCycling(m);
    if (m && cycling && seg?.kind === 'work' && seg.moduleIndex === moduleIndex && isTimeDriven(m)) {
      c.rounds.set(moduleIndex, sequenceAt(m, seg.round, roundTime(c, at) - c.segStart + c.seqShift, c.afterCountdown).cycles);
    }
  };

  /** Merkt sich `at` relativ zum Modulstart. */
  const note = (times: Map<number, number[]>, moduleIndex: number, at: number) => {
    const list = times.get(moduleIndex) ?? [];
    // Ein AMRAP hat beliebig viele Runden, gespeichert werden höchstens so viele Zeiten.
    if (list.length < MAX_SPLITS) times.set(moduleIndex, [...list, at - (c.moduleStart.get(moduleIndex) ?? at)]);
  };
  const addSplit = (moduleIndex: number, at: number) => note(c.splits, moduleIndex, at);

  const addWindow = (seg: Segment) => {
    c.windows.set(seg.moduleIndex, (c.windows.get(seg.moduleIndex) ?? new Set<number>()).add(seg.round));
  };

  const setFocus = (index: number, at: number) => {
    c.focus = index;
    c.focusAt = at;
    c.focusHeld = 0;
  };

  const startInsert = (moduleIndex: number, at: number) => {
    c.inserts.set(moduleIndex, (c.inserts.get(moduleIndex) ?? 0) + 1);
    c.insertAt = at;
  };
  /** Es geht an derselben Stelle weiter: Die Zeit dazwischen gehört keiner Haltezeit. */
  const endInsert = (at: number) => {
    if (c.insertAt === undefined) return;
    c.seqShift -= at - roundTime(c, at);
    c.focusHeld += at - Math.max(c.insertAt, c.focusAt);
    c.insertAt = undefined;
  };
  /** Beginn des nächsten bzw. Ende des laufenden Einschubs. */
  const insertStep = (): number | undefined => {
    const seg = plan[c.index];
    if (!seg) return undefined;
    if (c.insertAt === undefined) return nextInsertMs(full, plan, c);
    const m = full.modules[seg.moduleIndex];
    const insert = m && insertOf(m)?.insert;
    return insert && c.insertAt + (insert.sec ?? insertSec(insert, FALLBACK_INSERT_SEC)) * 1000;
  };

  const enter = (index: number, at: number) => {
    const prev = plan[c.index];
    const seg = plan[index];
    if (inModule(prev) && (!inModule(seg) || seg.moduleIndex !== prev.moduleIndex)) {
      endModule(prev.moduleIndex, at, false, false);
      c.insertAt = undefined;
    }
    const m = seg?.kind === 'work' ? workout.modules[seg.moduleIndex] : undefined;
    c.index = index;
    c.segStart = at;
    setFocus((seg && m && turnIndex(m, seg.round)) ?? 0, at);
    c.windowDone = false;
    c.afterCountdown = false;
    c.seqShift = 0;
    c.jumpAt = undefined;
    if (inModule(seg) && !c.moduleStart.has(seg.moduleIndex)) c.moduleStart.set(seg.moduleIndex, at);
    if (seg && m && roundRest(m) > 0) note(c.roundStarts, seg.moduleIndex, at);
  };

  /** Erster Abschnitt nach dem Modul (Übergänge gehören schon zum nächsten). */
  const firstIndexAfterModule = (moduleIndex: number): number => {
    let i = c.index;
    while (i < plan.length && inModule(plan[i]) && plan[i]?.moduleIndex === moduleIndex) i++;
    return i;
  };

  const segEnd = (): { at: number; byCap: boolean } | undefined => {
    const seg = plan[c.index];
    if (!seg) return undefined;
    // Das Cap läuft in der Pause zwischen den Runden weiter (E-186).
    const cap = inModule(seg) ? capEnd(seg.moduleIndex) : undefined;
    const m = workout.modules[seg.moduleIndex];
    let fixed: number | undefined;
    if (seg.durationMs !== undefined) fixed = c.segStart + seg.durationMs;
    else if (m?.format.kind === 'amrapUntilCap') fixed = cap ?? c.segStart;
    // For Time nur über Zeit: die Runde endet, wenn die letzte Übung durch ist.
    else if (m?.format.kind === 'forTime' && seg.kind === 'work' && isTimeDriven(m) && c.insertAt === undefined)
      fixed = c.segStart - c.seqShift + sequenceTotal(m, seg.round, c.afterCountdown);
    if (cap !== undefined && (fixed === undefined || cap <= fixed)) return { at: Math.max(cap, c.segStart), byCap: true };
    return fixed === undefined ? undefined : { at: fixed, byCap: false };
  };

  /** Runde abschließen: getippt oder von selbst nach der letzten Zeit-Übung (E-127). */
  const completeRound = (seg: Segment, m: Module, at: number) => {
    switch (m.format.kind) {
      case 'forTime':
        addSplit(seg.moduleIndex, at);
        enter(c.index + 1, at);
        break;
      case 'amrap':
      case 'amrapUntilCap':
        c.rounds.set(seg.moduleIndex, (c.rounds.get(seg.moduleIndex) ?? 0) + 1);
        addSplit(seg.moduleIndex, at);
        setFocus(0, at);
        break;
      case 'everyX':
        c.windowDone = true; // Der Rest des Fensters ist Pause (E-039).
        addWindow(seg);
        break;
      default:
        break;
    }
  };

  /** Ende der selbst gewählten Zeit-Übung im Fokus; dann geht es von allein weiter (E-127). */
  const autoAt = (): number | undefined => {
    const seg = plan[c.index];
    const m = seg ? workout.modules[seg.moduleIndex] : undefined;
    if (seg?.kind !== 'work' || !m || isTimeDriven(m) || c.windowDone || c.insertAt !== undefined) return undefined;
    const h = focusHold(m, seg, c);
    return h ? c.focusAt + c.focusHeld + h.prepMs + h.durationMs : undefined;
  };

  /** Nächste Übung der Runde, nach der letzten die nächste Runde; reihum hat die Runde nur eine. */
  const autoStep = (at: number) => {
    const seg = plan[c.index];
    const m = seg ? workout.modules[seg.moduleIndex] : undefined;
    if (!seg || !m) return;
    c.autoSteps++;
    if (c.focus < m.entries.length - 1 && !takesTurns(m)) {
      setFocus(c.focus + 1, at);
    } else {
      completeRound(seg, m, at);
      c.autoRoundAt = at;
    }
  };

  /** Läuft bis `t` weiter; true, wenn das Workout dabei endet. Vor einem Tipp wartet ein Einschub, der genau dann fällig ist (B-234). */
  const advanceTo = (t: number, beforeTap = false): boolean => {
    for (;;) {
      if (c.index >= plan.length) {
        doneAt = c.segStart;
        endedAt = clockAt(doneAt);
        status = 'done';
        return true;
      }
      const e = segEnd();
      const auto = autoAt();
      // Fällt der Einschub mit dem Ende einer Runde zusammen, endet zuerst die Runde (E-264).
      const insert = insertStep();
      if (insert !== undefined && (beforeTap ? insert < t : insert <= t) && insert < Math.min(e?.at ?? Infinity, auto ?? Infinity)) {
        if (c.insertAt === undefined) startInsert(plan[c.index]?.moduleIndex ?? 0, insert);
        else endInsert(insert);
        continue;
      }
      // Endet die Zeit-Übung vor dem Abschnitt, geht es erst innerhalb der Runde weiter.
      if (auto !== undefined && auto <= t && (!e || auto < e.at)) {
        autoStep(auto);
        continue;
      }
      if (!e || e.at > t) return false;
      const seg = plan[c.index];
      // 3-2-1 klingt bei allem, was herunterzählt: feste Dauer oder Restzeit-AMRAP (siehe cues.ts).
      const counted =
        seg?.durationMs !== undefined || (seg !== undefined && workout.modules[seg.moduleIndex]?.format.kind === 'amrapUntilCap');
      if (seg && e.byCap) {
        endModule(seg.moduleIndex, e.at, true, false);
        enter(firstIndexAfterModule(seg.moduleIndex), e.at);
      } else {
        const m = seg?.kind === 'work' ? workout.modules[seg.moduleIndex] : undefined;
        if (seg && m?.format.kind === 'forTime') addSplit(seg.moduleIndex, e.at);
        if (seg && m && hasWindows(m)) addWindow(seg);
        enter(c.index + 1, e.at);
      }
      c.afterCountdown = counted;
    }
  };

  const undone = new Set(events.flatMap((e) => (e.type === 'undo' ? [e.ref] : [])));
  for (const ev of events) {
    if (status === 'done') break;
    if ((ev.type === 'round' || ev.type === 'skip' || ev.type === 'finish') && undone.has(ev.at)) continue;
    if (ev.type === 'start') {
      if (status !== 'idle') continue;
      status = 'running';
      runningSince = ev.at;
      enter(0, 0);
      advanceTo(0);
      continue;
    }
    if (status === 'idle') continue;
    const a = active(ev.at);
    lastAt = ev.at;
    if (advanceTo(a, true)) break;
    const seg = plan[c.index];
    switch (ev.type) {
      case 'pause':
        if (status === 'running') {
          activeBase = a;
          status = 'paused';
        }
        break;
      case 'resume':
        if (status === 'paused') {
          runningSince = ev.at;
          status = 'running';
        }
        break;
      case 'round': {
        const m = seg ? workout.modules[seg.moduleIndex] : undefined;
        // Zeitgesteuerte Module laufen von selbst.
        if (seg?.kind !== 'work' || !m || isTimeDriven(m)) break;
        // Gerade von selbst abgeschlossen: ein Tipp aus Gewohnheit überspringt sonst eine ganze Runde.
        if (c.autoRoundAt !== undefined && a - c.autoRoundAt < AUTO_ROUND_GRACE_MS) break;
        const kind = m.format.kind;
        if (kind === 'forTime' || kind === 'amrap' || kind === 'amrapUntilCap' || kind === 'everyX') {
          c.lastStep = { at: ev.at, kind: 'round', index: c.index, windowOnly: kind === 'everyX' };
        }
        endInsert(a);
        completeRound(seg, m, a);
        if (kind === 'forTime' && advanceTo(a)) c.doneBy = ev.at;
        break;
      }
      case 'focus': {
        // ↓ beendet einen Einschub überall, auch in der Pause zwischen den Runden (B-240): zurück zur Übung, bei der man war.
        if (c.insertAt !== undefined && ev.index === undefined) {
          endInsert(a);
          break;
        }
        const m = seg ? workout.modules[seg.moduleIndex] : undefined;
        const n = m?.entries.length ?? 0;
        if (seg?.kind !== 'work' || !m || n === 0 || takesTurns(m)) break;
        const target = ev.index ?? (c.focus + 1) % n;
        if (!Number.isInteger(target) || target < 0 || target >= n) break;
        if (c.insertAt !== undefined) {
          // Dieselbe Übung beendet ihn nur, eine andere wechselt.
          const current = isTimeDriven(m) ? focusState(m, plan, c, a).index : c.focus;
          endInsert(a);
          if (target === current) break;
        }
        if (isTimeDriven(m)) {
          // Die Abfolge springt zur gewählten Übung, die Uhr des Abschnitts läuft weiter.
          if (ev.index === undefined) break;
          const since = a - c.segStart;
          c.seqShift = sequenceStartOf(m, seg.round, since + c.seqShift, c.afterCountdown, target) - since;
          c.jumpAt = a;
          break;
        }
        setFocus(target, a);
        break;
      }
      case 'jump': {
        // Nur innerhalb des laufenden Moduls und nur zu Schritten mit fester Dauer (Timer ohne Übungen).
        const target = plan[ev.index];
        // For Time geht nur Runde für Runde weiter, seine Pausen sind keine Sprungziele.
        if (seg && workout.modules[seg.moduleIndex]?.format.kind === 'forTime') break;
        if (!inModule(seg) || !inModule(target) || target.moduleIndex !== seg.moduleIndex || target.durationMs === undefined) break;
        enter(ev.index, a);
        break;
      }
      case 'next':
        // Wie das natürliche Ende des Abschnitts, nur früher; die Pause beendet nie das Modul (E-131).
        if (!seg || seg.kind === 'work') break;
        // Protokolle von vor E-344 enthalten noch Doppeltipps auf „Runde fertig“; heute hält sie `isStrayTap` auf.
        if (c.lastStep?.kind === 'round' && ev.at - c.lastStep.at < OLD_DOUBLE_TAP_MS) break;
        enter(c.index + 1, a);
        advanceTo(a);
        break;
      case 'skip':
        c.lastStep = { at: ev.at, kind: 'skip', index: c.index, windowOnly: false };
        if (inModule(seg)) {
          endModule(seg.moduleIndex, a, false, true);
          enter(firstIndexAfterModule(seg.moduleIndex), a);
        } else {
          enter(c.index + 1, a);
        }
        if (advanceTo(a)) c.doneBy = ev.at;
        break;
      case 'undo':
        break;
      case 'finish':
        c.lastStep = { at: ev.at, kind: 'finish', index: c.index, windowOnly: false };
        c.doneBy = ev.at;
        if (inModule(seg)) endModule(seg.moduleIndex, a, false, true);
        c.index = plan.length;
        doneAt = a;
        endedAt = clockAt(a);
        status = 'done';
        break;
    }
  }

  if (status === 'running') advanceTo(active(now));
  const activeMs = status === 'done' ? doneAt : active(now);
  // Zurücknehmen nur kurz danach; im EMOM nur im selben Fenster, sonst hätte es keine Wirkung mehr.
  const r = c.lastStep;
  const stillFits = status === 'done' ? c.doneBy === r?.at : status !== 'idle' && (!r?.windowOnly || r.index === c.index);
  const undo = stillFits && r && now - r.at <= UNDO_WINDOW_MS ? r : undefined;
  return {
    ...view(workout, plan, c, status, activeMs),
    insert: insertView(full, plan, c, status, activeMs),
    undoRef: undo?.at,
    undoKind: undo?.kind,
    endedAt,
    autoSteps: c.autoSteps,
  };
}

/** Welche Übung im Fokus steht, ob gerade Arbeit oder Pause ist und wie weit eine Haltezeit ist. */
function focusState(
  m: Module | undefined,
  plan: readonly Segment[],
  c: Cursor,
  activeMs: number,
): { index: number; phase: Phase; hold?: Hold; cycles?: number } {
  const seg = plan[c.index];
  if (seg?.kind !== 'work' || !m) return { index: 0, phase: 'rest' };
  if (c.insertAt !== undefined) {
    const { hold: _, ...still } = focusState(m, plan, { ...c, insertAt: undefined }, roundTime(c, activeMs));
    return still;
  }
  const sinceSeg = activeMs - c.segStart;
  // Intervalle: je Runde eine Übung, die Haltezeit ist der Arbeitsabschnitt selbst.
  if (m.format.kind === 'intervals') {
    const index = turnIndex(m, seg.round) ?? 0;
    const hold: Hold | undefined =
      seg.durationMs === undefined
        ? undefined
        : {
            key: `s${c.index}`,
            prepMs: 0,
            durationMs: seg.durationMs,
            elapsedMs: sinceSeg,
            source: 'segment',
            auto: false,
          };
    return { index, phase: 'work', ...(hold ? { hold } : {}) };
  }
  if (isTimeDriven(m)) {
    const elapsed = sinceSeg + c.seqShift;
    const q = sequenceAt(m, seg.round, elapsed, c.afterCountdown);
    const slot = q.list[q.index];
    const cycling = isCycling(m);
    const phase: Phase = q.finished ? 'rest' : 'work';
    if (!slot) return { index: 0, phase };
    // Im AMRAP wechselt „Seite je Runde“ mit jedem Durchgang; die Zeiten bleiben gleich.
    const perRound = cycling && m.entries[slot.entry]?.sides === 'perRound';
    const hold: Hold = {
      key: `a${c.index}:${c.seqShift}:${q.cycles}:${q.index}`,
      prepMs: slot.prepMs,
      durationMs: slot.durationMs,
      elapsedMs: elapsed - q.startMs,
      source: 'sequence',
      // Die angetippte Übung beginnt mit Vorbereitung, nicht mit dem Endton der vorigen.
      auto: c.segStart + q.startMs - c.seqShift !== c.jumpAt,
      side: perRound ? roundSide(q.cycles + 1) : slot.side,
    };
    return { index: slot.entry, phase, hold, ...(cycling ? { cycles: q.cycles } : {}) };
  }
  // Selbst gewählt: eine Zeit-Übung im Fokus startet ihre Vorbereitung und Haltezeit beim Auswählen.
  const phase: Phase = m.format.kind === 'everyX' && c.windowDone ? 'rest' : 'work';
  const h = phase === 'work' ? focusHold(m, seg, c) : undefined;
  if (!h) return { index: c.focus, phase };
  return {
    index: c.focus,
    phase,
    hold: { key: `m${c.index}:${c.focusAt}`, ...h, elapsedMs: activeMs - c.focusAt - c.focusHeld, source: 'entry', auto: false },
  };
}

function insertView(full: Workout, plan: readonly Segment[], c: Cursor, status: Status, activeMs: number): InsertView | undefined {
  const seg = plan[c.index];
  const m = seg && full.modules[seg.moduleIndex];
  if (status === 'done' || !inModule(seg) || !m || !insertOf(m)) return undefined;
  const now = c.insertAt !== undefined;
  const next = nextInsertMs(full, plan, c);
  return {
    no: (c.inserts.get(seg.moduleIndex) ?? 0) + (now ? 0 : 1),
    now,
    ...(next === undefined ? {} : { dueInMs: Math.max(0, next - activeMs) }),
  };
}

function view(workout: Workout, plan: readonly Segment[], c: Cursor, status: Status, activeMs: number): Omit<TimerView, 'autoSteps'> {
  const results: ModuleResult[] = [];
  for (const [moduleIndex, e] of [...c.ended.entries()].sort((x, y) => x[0] - y[0])) {
    const roundStartsMs = c.roundStarts.get(moduleIndex);
    const m = workout.modules[moduleIndex];
    results.push({
      moduleIndex,
      startMs: c.moduleStart.get(moduleIndex) ?? e.end,
      endMs: e.end,
      splitsMs: c.splits.get(moduleIndex) ?? [],
      ...(roundStartsMs ? { roundStartsMs } : {}),
      rounds: c.rounds.get(moduleIndex) ?? 0,
      ...(c.inserts.has(moduleIndex) ? { inserts: c.inserts.get(moduleIndex) ?? 0 } : {}),
      ...(m && hasWindows(m) ? { windowsDone: c.windows.get(moduleIndex)?.size ?? 0 } : {}),
      capped: e.capped,
      skipped: e.skipped,
    });
  }
  const seg = status === 'done' ? undefined : plan[c.index];
  const first = c.moduleStart.get(0);
  const workoutMs = first === undefined ? 0 : Math.max(0, activeMs - first);
  const base = { status, segmentIndex: c.index, segmentMs: activeMs - c.segStart, activeMs, workoutMs, results };
  if (!seg) return { ...base, clockMs: activeMs, countsDown: false, amrapRounds: 0, focusIndex: 0, phase: 'rest' };

  const module = workout.modules[seg.moduleIndex];
  const totalRounds = module ? roundCount(module) : undefined;
  const sinceSeg = activeMs - c.segStart;
  const f = focusState(module, plan, c, activeMs);
  const amrapRounds = f.cycles ?? c.rounds.get(seg.moduleIndex) ?? 0;
  const capEnd = seg.kind === 'work' || seg.kind === 'rest' ? capEndMs(workout, c.moduleStart, seg.moduleIndex) : undefined;
  const capRemainingMs = capEnd === undefined ? undefined : Math.max(0, capEnd - activeMs);
  const moduleStart = c.moduleStart.get(seg.moduleIndex) ?? c.segStart;
  const workMs = seg.kind === 'work' ? (seg.durationMs ?? (capEnd === undefined ? undefined : capEnd - moduleStart)) : undefined;
  const common = {
    ...base,
    segment: seg,
    capRemainingMs,
    workMs,
    totalRounds,
    amrapRounds,
    focusIndex: f.index,
    phase: f.phase,
    hold: f.hold,
  };

  // Feste Dauer oder Restzeit-AMRAP zählen herunter, For Time zählt hoch ab Modulstart.
  const remaining =
    seg.durationMs !== undefined
      ? // Endet das Cap vor der Pause, zählt die Uhr bis dahin.
        Math.max(0, Math.min(seg.durationMs - sinceSeg, seg.kind === 'rest' ? (capRemainingMs ?? Infinity) : Infinity))
      : module?.format.kind === 'amrapUntilCap'
        ? (capRemainingMs ?? 0)
        : undefined;
  if (remaining !== undefined) return { ...common, clockMs: remaining, countsDown: true, segmentRemainingMs: remaining };
  return { ...common, clockMs: activeMs - moduleStart, countsDown: false };
}
