import { entryDurationMs, isTimeDriven, roundCount } from './dose';
import type { Module, Workout } from './model';

// Timer-Engine als reine Funktion über ein Ereignisprotokoll (Doku 16, Architektur):
// Der Zustand wird aus Workout + Ereignissen + aktueller Zeit neu berechnet. So gibt es keine
// Abdrift (Zeit kommt immer von der Uhr, nie aus gezählten Ticks), und nach einem Neuladen
// stellt dasselbe Protokoll denselben Zustand wieder her (Autosave, FA-84).

/** Arten der Ereignisse; auch die Prüfung des gespeicherten Protokolls nutzt diese Liste. */
export const EVENT_TYPES = ['start', 'pause', 'resume', 'round', 'focus', 'skip', 'finish'] as const;

/** Zeitpunkte in ms der Wanduhr (Adapter `clock`). */
export type TimerEvent =
  | { readonly type: 'start'; readonly at: number }
  | { readonly type: 'pause'; readonly at: number }
  | { readonly type: 'resume'; readonly at: number }
  /** For Time: Runde fertig. AMRAP: Runde +1 (E-043). */
  | { readonly type: 'round'; readonly at: number }
  /** Fokus auf die nächste Übung der Runde (E-055). */
  | { readonly type: 'focus'; readonly at: number }
  /** Aktuelles Modul vorzeitig beenden, weiter zum nächsten. */
  | { readonly type: 'skip'; readonly at: number }
  /** Ganzes Workout beenden, auch vorzeitig (E-043). */
  | { readonly type: 'finish'; readonly at: number };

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

export interface ModuleResult {
  readonly moduleIndex: number;
  readonly startMs: number;
  readonly endMs: number;
  /** Ende jeder abgeschlossenen For-Time-Runde, relativ zum Modulstart (Splits, FA-81). */
  readonly splitsMs: readonly number[];
  /** Getippte AMRAP-Runden. */
  readonly rounds: number;
  /** Durch Time Cap beendet. */
  readonly capped: boolean;
  /** Durch „Modul beenden“ oder „Finish“ vorzeitig beendet. */
  readonly skipped: boolean;
}

export type Status = 'idle' | 'running' | 'paused' | 'done';

/** Aktiv oder passiv, für Farbe und Klang (Tobis Test 16.12.: von Weitem erkennbar). */
export type Phase = 'work' | 'rest';

/** Laufende Zeit der Übung im Fokus (Haltezeit oder Intervall), für Ladebalken und Signaltöne. */
export interface Hold {
  /** Gleich, solange es dieselbe Haltezeit ist. */
  readonly key: string;
  readonly durationMs: number;
  /** Nicht begrenzt: ab `durationMs` ist die Zeit um. */
  readonly elapsedMs: number;
  /** segment = die Haltezeit ist der Abschnitt selbst (Intervalle); Klänge kommen dann vom Abschnitt. */
  readonly source: 'entry' | 'segment';
}

export interface TimerView {
  readonly status: Status;
  readonly segment?: Segment | undefined;
  readonly segmentIndex: number;
  /** Aktive Zeit seit Start ohne Pausen (E-043: Pausen zählen nicht als Arbeitszeit). */
  readonly activeMs: number;
  /** Anzuzeigende Uhr in ms. */
  readonly clockMs: number;
  readonly countsDown: boolean;
  /** Restzeit des aktuellen zeitgesteuerten Abschnitts (für 3-2-1, E-050). */
  readonly segmentRemainingMs?: number | undefined;
  /** Restzeit bis zum Time Cap des Moduls bzw. der gemeinsamen Uhr. */
  readonly capRemainingMs?: number | undefined;
  readonly totalRounds?: number | undefined;
  readonly amrapRounds: number;
  readonly focusIndex: number;
  readonly phase: Phase;
  readonly hold?: Hold | undefined;
  readonly results: readonly ModuleResult[];
}

export const DEFAULT_PREP_MS = 10_000;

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
      for (let r = 1; r <= n; r++) out.push({ kind: 'work', moduleIndex: i, round: r });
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
        out.push({ kind: 'work', moduleIndex: i, round: r, durationMs: f.workSec * 1000 });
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

/** Stand der Übungsfolge in einem zeitgesteuerten Modul nach `elapsed` ms seit Rundenbeginn. */
interface SequenceState {
  readonly index: number;
  readonly startOffset: number;
  readonly durationMs: number;
  /** Abgeschlossene Durchgänge (AMRAP zählt so die Runden). */
  readonly cycles: number;
  /** Alle Übungen der Runde sind durch (nicht bei AMRAP, das beginnt von vorn). */
  readonly finished: boolean;
}

function durations(m: Module, round: number): number[] {
  return m.entries.map((e) => entryDurationMs(e, m, round) ?? 0);
}

function sequenceTotal(m: Module, round: number): number {
  return durations(m, round).reduce((a, b) => a + b, 0);
}

function sequenceAt(m: Module, round: number, elapsed: number): SequenceState {
  const ds = durations(m, round);
  const total = ds.reduce((a, b) => a + b, 0);
  const cycling = m.format.kind === 'amrap' || m.format.kind === 'amrapUntilCap';
  const cycles = cycling && total > 0 ? Math.floor(elapsed / total) : 0;
  const finished = !cycling && elapsed >= total;
  let t = cycling ? elapsed - cycles * total : Math.min(elapsed, total);
  let start = 0;
  for (let i = 0; i < ds.length; i++) {
    const d = ds[i] ?? 0;
    if (t < d || i === ds.length - 1) return { index: i, startOffset: start, durationMs: d, cycles, finished };
    t -= d;
    start += d;
  }
  return { index: 0, startOffset: 0, durationMs: 0, cycles, finished };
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
  rounds: Map<number, number>;
  ended: Map<number, { end: number; capped: boolean; skipped: boolean }>;
  focus: number;
  /** Aktive Zeit, seit der die Übung im Fokus steht (Start der Haltezeit). */
  focusAt: number;
  /** EMOM/EXMOM: Runde im Fenster fertig getippt, der Rest ist Pause (E-039). */
  windowDone: boolean;
}

/** Berechnet den Zustand zum Zeitpunkt `now` aus dem Protokoll. */
export function replay(workout: Workout, plan: readonly Segment[], events: readonly TimerEvent[], now: number): TimerView {
  const c: Cursor = {
    index: 0,
    segStart: 0,
    moduleStart: new Map(),
    splits: new Map(),
    rounds: new Map(),
    ended: new Map(),
    focus: 0,
    focusAt: 0,
    windowDone: false,
  };
  let status: Status = 'idle';
  let activeBase = 0;
  let runningSince = 0;
  let doneAt = 0;
  const active = (t: number) => (status === 'running' ? activeBase + Math.max(0, t - runningSince) : activeBase);

  const capEnd = (moduleIndex: number) => capEndMs(workout, c.moduleStart, moduleIndex);

  const endModule = (moduleIndex: number, at: number, capped: boolean, skipped: boolean) => {
    if (c.ended.has(moduleIndex)) return;
    c.ended.set(moduleIndex, { end: at, capped, skipped });
    // Zeitgesteuertes AMRAP zählt seine Runden selbst.
    const m = workout.modules[moduleIndex];
    const seg = plan[c.index];
    if (m && seg?.kind === 'work' && seg.moduleIndex === moduleIndex && isTimeDriven(m) && m.format.kind !== 'intervals') {
      const total = sequenceTotal(m, seg.round);
      if (m.format.kind === 'amrap' || m.format.kind === 'amrapUntilCap')
        c.rounds.set(moduleIndex, total > 0 ? Math.floor((at - c.segStart) / total) : 0);
    }
  };

  const addSplit = (moduleIndex: number, at: number) => {
    const list = c.splits.get(moduleIndex) ?? [];
    list.push(at - (c.moduleStart.get(moduleIndex) ?? at));
    c.splits.set(moduleIndex, list);
  };

  const inModule = (s: Segment | undefined): s is Segment => s !== undefined && (s.kind === 'work' || s.kind === 'rest');

  const enter = (index: number, at: number) => {
    const prev = plan[c.index];
    const seg = plan[index];
    if (inModule(prev) && (!inModule(seg) || seg.moduleIndex !== prev.moduleIndex)) endModule(prev.moduleIndex, at, false, false);
    c.index = index;
    c.segStart = at;
    c.focus = 0;
    c.focusAt = at;
    c.windowDone = false;
    if (inModule(seg) && !c.moduleStart.has(seg.moduleIndex)) c.moduleStart.set(seg.moduleIndex, at);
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
    const cap = seg.kind === 'work' ? capEnd(seg.moduleIndex) : undefined;
    const m = workout.modules[seg.moduleIndex];
    let fixed: number | undefined;
    if (seg.durationMs !== undefined) fixed = c.segStart + seg.durationMs;
    else if (m?.format.kind === 'amrapUntilCap') fixed = cap ?? c.segStart;
    // For Time nur über Zeit: die Runde endet, wenn die letzte Übung durch ist.
    else if (m?.format.kind === 'forTime' && seg.kind === 'work' && isTimeDriven(m)) fixed = c.segStart + sequenceTotal(m, seg.round);
    if (cap !== undefined && (fixed === undefined || cap <= fixed)) return { at: Math.max(cap, c.segStart), byCap: true };
    return fixed === undefined ? undefined : { at: fixed, byCap: false };
  };

  /** Läuft bis `t` weiter; true, wenn das Workout dabei endet. */
  const advanceTo = (t: number): boolean => {
    for (;;) {
      if (c.index >= plan.length) {
        status = 'done';
        doneAt = c.segStart;
        return true;
      }
      const e = segEnd();
      if (!e || e.at > t) return false;
      const seg = plan[c.index];
      if (seg && e.byCap) {
        endModule(seg.moduleIndex, e.at, true, false);
        enter(firstIndexAfterModule(seg.moduleIndex), e.at);
      } else {
        if (seg?.kind === 'work' && workout.modules[seg.moduleIndex]?.format.kind === 'forTime') addSplit(seg.moduleIndex, e.at);
        enter(c.index + 1, e.at);
      }
    }
  };

  for (const ev of events) {
    if (status === 'done') break;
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
    if (advanceTo(a)) break;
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
        const kind = m.format.kind;
        if (kind === 'forTime') {
          addSplit(seg.moduleIndex, a);
          enter(c.index + 1, a);
          advanceTo(a);
        } else if (kind === 'amrap' || kind === 'amrapUntilCap') {
          c.rounds.set(seg.moduleIndex, (c.rounds.get(seg.moduleIndex) ?? 0) + 1);
          c.focus = 0;
          c.focusAt = a;
        } else if (kind === 'everyX') {
          c.windowDone = true;
        }
        break;
      }
      case 'focus': {
        const m = seg ? workout.modules[seg.moduleIndex] : undefined;
        if (seg?.kind !== 'work' || !m || isTimeDriven(m) || m.entries.length === 0) break;
        c.focus = (c.focus + 1) % m.entries.length;
        c.focusAt = a;
        break;
      }
      case 'skip':
        if (inModule(seg)) {
          endModule(seg.moduleIndex, a, false, true);
          enter(firstIndexAfterModule(seg.moduleIndex), a);
        } else {
          enter(c.index + 1, a);
        }
        advanceTo(a);
        break;
      case 'finish':
        if (inModule(seg)) endModule(seg.moduleIndex, a, false, true);
        c.index = plan.length;
        status = 'done';
        doneAt = a;
        break;
    }
  }

  if (status === 'running') advanceTo(active(now));
  const activeMs = status === 'done' ? doneAt : active(now);
  return view(workout, plan, c, status, activeMs);
}

/** Welche Übung im Fokus steht, ob gerade Arbeit oder Pause ist und wie weit eine Haltezeit ist. */
function focusState(
  m: Module | undefined,
  seg: Segment,
  c: Cursor,
  activeMs: number,
): { index: number; phase: Phase; hold?: Hold; cycles?: number } {
  if (seg.kind !== 'work' || !m) return { index: 0, phase: 'rest' };
  const sinceSeg = activeMs - c.segStart;
  // Intervalle: je Runde eine Übung, die Haltezeit ist der Arbeitsabschnitt selbst.
  if (m.format.kind === 'intervals') {
    const index = m.entries.length ? (seg.round - 1) % m.entries.length : 0;
    const hold: Hold | undefined =
      seg.durationMs === undefined ? undefined : { key: `s${c.index}`, durationMs: seg.durationMs, elapsedMs: sinceSeg, source: 'segment' };
    return { index, phase: 'work', ...(hold ? { hold } : {}) };
  }
  if (isTimeDriven(m)) {
    const q = sequenceAt(m, seg.round, sinceSeg);
    const cycling = m.format.kind === 'amrap' || m.format.kind === 'amrapUntilCap';
    const hold: Hold = {
      key: `a${c.index}:${q.cycles}:${q.index}`,
      durationMs: q.durationMs,
      elapsedMs: sinceSeg - q.cycles * sequenceTotal(m, seg.round) - q.startOffset,
      source: 'entry',
    };
    return { index: q.index, phase: q.finished ? 'rest' : 'work', hold, ...(cycling ? { cycles: q.cycles } : {}) };
  }
  // Selbst gewählt: eine Zeit-Übung im Fokus startet ihre Haltezeit beim Auswählen.
  const phase: Phase = m.format.kind === 'everyX' && c.windowDone ? 'rest' : 'work';
  const entry = m.entries[c.focus];
  const d = entry ? entryDurationMs(entry, m, seg.round) : undefined;
  if (d === undefined || phase === 'rest') return { index: c.focus, phase };
  return {
    index: c.focus,
    phase,
    hold: { key: `m${c.index}:${c.focusAt}`, durationMs: d, elapsedMs: activeMs - c.focusAt, source: 'entry' },
  };
}

function view(workout: Workout, plan: readonly Segment[], c: Cursor, status: Status, activeMs: number): TimerView {
  const results: ModuleResult[] = [];
  for (const [moduleIndex, e] of [...c.ended.entries()].sort((x, y) => x[0] - y[0])) {
    results.push({
      moduleIndex,
      startMs: c.moduleStart.get(moduleIndex) ?? e.end,
      endMs: e.end,
      splitsMs: c.splits.get(moduleIndex) ?? [],
      rounds: c.rounds.get(moduleIndex) ?? 0,
      capped: e.capped,
      skipped: e.skipped,
    });
  }
  const seg = status === 'done' ? undefined : plan[c.index];
  const base = { status, segmentIndex: c.index, activeMs, results };
  if (!seg) return { ...base, clockMs: activeMs, countsDown: false, amrapRounds: 0, focusIndex: 0, phase: 'rest' };

  const module = workout.modules[seg.moduleIndex];
  const totalRounds = module ? roundCount(module) : undefined;
  const sinceSeg = activeMs - c.segStart;
  const f = focusState(module, seg, c, activeMs);
  const amrapRounds = f.cycles ?? c.rounds.get(seg.moduleIndex) ?? 0;
  const capEnd = seg.kind === 'work' ? capEndMs(workout, c.moduleStart, seg.moduleIndex) : undefined;
  const capRemainingMs = capEnd === undefined ? undefined : Math.max(0, capEnd - activeMs);
  const common = { ...base, segment: seg, capRemainingMs, totalRounds, amrapRounds, focusIndex: f.index, phase: f.phase, hold: f.hold };

  // Feste Dauer oder Restzeit-AMRAP zählen herunter, For Time zählt hoch ab Modulstart.
  const remaining =
    seg.durationMs !== undefined
      ? Math.max(0, seg.durationMs - sinceSeg)
      : module?.format.kind === 'amrapUntilCap'
        ? (capRemainingMs ?? 0)
        : undefined;
  if (remaining !== undefined) return { ...common, clockMs: remaining, countsDown: true, segmentRemainingMs: remaining };
  const moduleStart = c.moduleStart.get(seg.moduleIndex) ?? c.segStart;
  return { ...common, clockMs: activeMs - moduleStart, countsDown: false };
}
