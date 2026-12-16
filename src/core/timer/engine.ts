import { roundCount } from './dose';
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
}

/** Berechnet den Zustand zum Zeitpunkt `now` aus dem Protokoll. */
export function replay(workout: Workout, plan: readonly Segment[], events: readonly TimerEvent[], now: number): TimerView {
  const c: Cursor = { index: 0, segStart: 0, moduleStart: new Map(), splits: new Map(), rounds: new Map(), ended: new Map(), focus: 0 };
  let status: Status = 'idle';
  let activeBase = 0;
  let runningSince = 0;
  let doneAt = 0;
  const active = (t: number) => (status === 'running' ? activeBase + Math.max(0, t - runningSince) : activeBase);

  const capEnd = (moduleIndex: number) => capEndMs(workout, c.moduleStart, moduleIndex);

  const endModule = (moduleIndex: number, at: number, capped: boolean, skipped: boolean) => {
    if (!c.ended.has(moduleIndex)) c.ended.set(moduleIndex, { end: at, capped, skipped });
  };

  const inModule = (s: Segment | undefined): s is Segment => s !== undefined && (s.kind === 'work' || s.kind === 'rest');

  const enter = (index: number, at: number) => {
    const prev = plan[c.index];
    const seg = plan[index];
    c.index = index;
    c.segStart = at;
    c.focus = 0;
    if (inModule(prev) && (!inModule(seg) || seg.moduleIndex !== prev.moduleIndex)) endModule(prev.moduleIndex, at, false, false);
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
    let fixed: number | undefined;
    if (seg.durationMs !== undefined) fixed = c.segStart + seg.durationMs;
    else if (workout.modules[seg.moduleIndex]?.format.kind === 'amrapUntilCap') fixed = cap ?? c.segStart;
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
        if (seg?.kind !== 'work') break;
        const kind = workout.modules[seg.moduleIndex]?.format.kind;
        if (kind === 'forTime') {
          const start = c.moduleStart.get(seg.moduleIndex) ?? a;
          const list = c.splits.get(seg.moduleIndex) ?? [];
          list.push(a - start);
          c.splits.set(seg.moduleIndex, list);
          enter(c.index + 1, a);
          advanceTo(a);
        } else if (kind === 'amrap' || kind === 'amrapUntilCap') {
          c.rounds.set(seg.moduleIndex, (c.rounds.get(seg.moduleIndex) ?? 0) + 1);
          c.focus = 0;
        }
        break;
      }
      case 'focus': {
        const n = seg ? (workout.modules[seg.moduleIndex]?.entries.length ?? 0) : 0;
        if (n > 0) c.focus = (c.focus + 1) % n;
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
  const base = { status, segmentIndex: c.index, activeMs, focusIndex: c.focus, results };
  if (!seg) return { ...base, clockMs: activeMs, countsDown: false, amrapRounds: 0 };

  const module = workout.modules[seg.moduleIndex];
  const amrapRounds = c.rounds.get(seg.moduleIndex) ?? 0;
  const totalRounds = module ? roundCount(module) : undefined;
  const sinceSeg = activeMs - c.segStart;
  const capEnd = seg.kind === 'work' ? capEndMs(workout, c.moduleStart, seg.moduleIndex) : undefined;
  const capRemainingMs = capEnd === undefined ? undefined : Math.max(0, capEnd - activeMs);
  const common = { ...base, segment: seg, capRemainingMs, totalRounds, amrapRounds };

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
