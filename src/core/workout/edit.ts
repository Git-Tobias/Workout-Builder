// Workout bauen (Editor M2.4, Doku 15): reine Funktionen, die ein Workout verändern, prüfen und abschätzen.
import { loadsOf, roundTo } from '../equipment/loads';
import { gearFor, type Location } from '../equipment/location';
import { type Exercise, familyOf, type PatternFamily } from '../library/exercise';
import { rangeForReps } from '../rules/ranges';
import { tempoFor } from '../rules/tempo';
import { resolveDose, roundCount } from '../timer/dose';
import type { DoseSpec, Entry, Format, Load, Measure, Module, Transition, Workout, WorkRange } from '../timer/model';
import type { StoredWorkout } from './schema';

/** Rollen eines Moduls (Doku 15, Tabelle Module). Die Rolle ist Anzeige, keine Logik. */
export const ROLES = ['Warm-up', 'Buy-in', 'Hauptteil', 'Finisher', 'Buy-out', 'Cool-down', 'Pause'] as const;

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

const DIRECT: Transition = { kind: 'direct' };

export function newModule(id: string, role: string = 'Hauptteil', kind: FormatKind = 'amrap'): Module {
  return { id, role: kind === 'rest' ? 'Pause' : role, title: '', format: defaultFormat(kind), entries: [], transition: DIRECT };
}

export function newWorkout(id: string, moduleId: string, now: number): StoredWorkout {
  return { id, name: '', modules: [newModule(moduleId)], status: 'draft', updatedAt: now, v: 1 };
}

/** Format wechseln: Schema und Übungen bleiben, nur was das neue Format nicht kennt, fällt weg. */
export function withFormat(m: Module, kind: FormatKind): Module {
  const { schema, ...rest } = m;
  const keepSchema = schema && kind !== 'rest';
  return { ...rest, format: defaultFormat(kind), ...(keepSchema ? { schema } : {}), ...(kind === 'rest' ? { entries: [] } : {}) };
}

/** „AMRAP in der Restzeit“ geht nur direkt nach einem For Time mit Cap (gemeinsame Uhr, E-102). */
export function canShareCap(w: Workout, index: number): boolean {
  const prev = w.modules[index - 1];
  return prev?.format.kind === 'forTime' && prev.format.capSec !== undefined;
}

/** Standarddosis je Messart, solange es kein „letztes Mal“ gibt (Doku 15 „Vorbelegung“). */
const DEFAULT_VALUE: Record<Measure, number> = { reps: 10, seconds: 30, calories: 15, meters: 200 };

const WORK_RANGE: Record<ReturnType<typeof rangeForReps>, WorkRange> = {
  heavy: 'Heavy',
  moderate: 'Moderate',
  light: 'Light',
  volume: 'Volume',
};

/** Typische Wdh eines Eintrags für den Arbeitsgewicht-Bereich: bei Schemas der Durchschnitt (Doku 15 „Last bei Schemas“). */
export function typicalReps(entry: Entry, m: Module): number | undefined {
  if (entry.measure !== 'reps') return undefined;
  const d = entry.dose;
  if (d.mode === 'fixed') return d.value;
  if (d.mode === 'schema' && m.schema?.length) return (m.schema.reduce((a, b) => a + b, 0) / m.schema.length) * d.factor;
  return undefined;
}

/** Last aus Arbeitsgewicht des Bereichs, gerundet auf das, was am Ort da ist (E-070, E-136). */
export function entryLoad(ex: Exercise, range: WorkRange, loc: Location | undefined): Load {
  const key = range.toLowerCase() as keyof NonNullable<Exercise['weights']>;
  const target = ex.weights?.[key];
  let kg = target;
  const g = loc && ex.equipment ? gearFor(loc, ex.equipment) : undefined;
  if (target !== undefined && g && loc) kg = roundTo(target, loadsOf(g, loc, ex.equipmentCount), g.rounding) ?? target;
  return { range, ...(kg !== undefined ? { kg } : {}), ...(ex.equipmentCount > 1 ? { count: ex.equipmentCount } : {}) };
}

/** Neuer Eintrag aus einer Übung der Bibliothek, mit Dosis, Gerät, Seite und Last vorbelegt. */
export function entryFrom(ex: Exercise, id: string, m: Module, loc: Location | undefined, equipLabel: string | undefined): Entry {
  const measure = ex.measures[0] ?? 'reps';
  const dose: DoseSpec = m.schema?.length ? { mode: 'schema', factor: 1 } : { mode: 'fixed', value: DEFAULT_VALUE[measure] };
  const base: Entry = {
    id,
    exerciseId: ex.id,
    name: ex.name,
    measure,
    dose,
    ...(equipLabel ? { equipment: equipLabel } : {}),
    ...(ex.unilateral && ex.sides ? { sides: ex.sides } : {}),
    ...(ex.cue ? { cue: ex.cue } : {}),
  };
  if (!ex.withWeights) return base;
  const reps = typicalReps(base, m) ?? 10;
  return { ...base, load: entryLoad(ex, WORK_RANGE[rangeForReps(reps)], loc) };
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

// —— Prüfen (Vollständigkeits-Check, Doku 15) ——

export type Problem =
  | { readonly kind: 'noName' }
  | { readonly kind: 'noModules' }
  | { readonly kind: 'noEntries'; readonly moduleId: string }
  | { readonly kind: 'noCap'; readonly moduleId: string }
  | { readonly kind: 'schemaWithoutSchema'; readonly moduleId: string; readonly entryId: string };

/** Was zum Starten fehlt. Speichern geht immer, auch mit Lücken (Entwurf). */
export function problems(w: Workout): Problem[] {
  const out: Problem[] = [];
  if (!w.name.trim()) out.push({ kind: 'noName' });
  if (!w.modules.length) out.push({ kind: 'noModules' });
  w.modules.forEach((m, i) => {
    // For Time wird per Tippen beendet und braucht deshalb Übungen; Zeit-Formate laufen auch als reiner Timer (E-124).
    if (m.format.kind === 'forTime' && !m.entries.length) out.push({ kind: 'noEntries', moduleId: m.id });
    if (m.format.kind === 'amrapUntilCap' && !canShareCap(w, i)) out.push({ kind: 'noCap', moduleId: m.id });
    for (const e of m.entries)
      if (e.dose.mode === 'schema' && !m.schema?.length) out.push({ kind: 'schemaWithoutSchema', moduleId: m.id, entryId: e.id });
  });
  return out;
}

// —— Bilanz (Doku 15 „Bilanz im Editor“, E-099) ——

/** Gelernter Pausenanteil im For Time, Startwert 40 % (E-099). */
export const REST_SHARE = 0.4;

/** Arbeitszeit einer Runde in s aus Dosis und Tempo (Wdh je 10 s); Zeit-Übungen zählen mit ihrer Dauer. */
function roundWorkSec(m: Module, round: number, byId: ReadonlyMap<string, Exercise>): number {
  let sec = 0;
  for (const e of m.entries) {
    const v = resolveDose(e, m, round).value ?? DEFAULT_VALUE[e.measure];
    const sides = e.sides === 'sequential' || e.sides === 'alternating' ? 2 : 1;
    if (e.measure === 'seconds') {
      sec += v * sides;
      continue;
    }
    const ex = e.exerciseId ? byId.get(e.exerciseId) : undefined;
    const range = e.load?.range?.toLowerCase() as 'heavy' | 'moderate' | 'light' | 'volume' | undefined;
    const tempo = ex ? (range ? tempoFor(ex.tempo, ex.tempoByRange, range) : ex.tempo) : 3;
    sec += ((v * sides) / tempo) * 10;
  }
  return sec;
}

/** Geschätzte Dauer eines Moduls in s; bei For Time aus dem Tempo, gedeckelt durch das Cap. */
export function moduleSec(m: Module, byId: ReadonlyMap<string, Exercise>): number | undefined {
  const f = m.format;
  switch (f.kind) {
    case 'amrap':
    case 'rest':
      return f.durationSec;
    case 'everyX':
      return f.intervalSec * f.rounds;
    case 'intervals':
      return (f.workSec + f.restSec) * f.rounds - (f.skipLastRest ? f.restSec : 0);
    case 'amrapUntilCap':
      return undefined;
    case 'forTime': {
      const rounds = roundCount(m) ?? 1;
      let work = 0;
      for (let r = 1; r <= rounds; r++) work += roundWorkSec(m, r, byId);
      const total = work / (1 - REST_SHARE);
      return f.capSec ? Math.min(total, f.capSec) : total;
    }
  }
}

const transitionSec = (t: Transition) => (t.kind === 'direct' ? 0 : t.sec);

/** Gesamtdauer in s; „AMRAP in der Restzeit“ füllt das Cap des For Time davor auf. */
export function workoutSec(w: Workout, byId: ReadonlyMap<string, Exercise>): number {
  let sum = 0;
  w.modules.forEach((m, i) => {
    const prev = w.modules[i - 1];
    if (m.format.kind === 'amrapUntilCap') {
      if (prev?.format.kind === 'forTime' && prev.format.capSec) sum += Math.max(0, prev.format.capSec - (moduleSec(prev, byId) ?? 0));
    } else sum += moduleSec(m, byId) ?? 0;
    if (i < w.modules.length - 1) sum += transitionSec(m.transition);
  });
  return Math.round(sum);
}

/**
 * Wdh je Muster (Familie) im Workout: Hauptmuster voll, Nebenmuster mit Faktor (E-025). AMRAP-Runden
 * werden aus Dauer und Tempo geschätzt; Zeit-, Cal- und Meter-Übungen zählen als Einheit, nicht als Wdh.
 */
export function patternReps(w: Workout, byId: ReadonlyMap<string, Exercise>): Map<PatternFamily, number> {
  const out = new Map<PatternFamily, number>();
  const add = (f: PatternFamily, n: number) => out.set(f, (out.get(f) ?? 0) + n);
  for (const m of w.modules) {
    let rounds = roundCount(m);
    if (rounds === undefined && m.format.kind === 'amrap') {
      const one = roundWorkSec(m, 1, byId) / (1 - REST_SHARE);
      rounds = one > 0 ? m.format.durationSec / one : 0;
    }
    for (let r = 1; r <= Math.max(0, Math.floor(rounds ?? 1)); r++)
      for (const e of m.entries) {
        const ex = e.exerciseId ? byId.get(e.exerciseId) : undefined;
        if (!ex || e.measure !== 'reps') continue;
        const n = (resolveDose(e, m, r).value ?? DEFAULT_VALUE.reps) * (e.sides === 'sequential' || e.sides === 'alternating' ? 2 : 1);
        if (ex.primary) add(familyOf(ex.primary), n);
        for (const s of ex.secondary) add(familyOf(s.pattern), n * s.factor);
      }
  }
  for (const [k, v] of out) out.set(k, Math.round(v));
  return out;
}

/** Verknüpft Einträge ohne Übung über den Namen mit der Bibliothek (z. B. Beispiele beim Kopieren). */
export function linkExercises(w: Workout, exercises: readonly Exercise[]): Workout {
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '');
  const byName = new Map<string, string>();
  for (const e of exercises) for (const n of [e.name, ...(e.aliases ?? [])]) if (!byName.has(norm(n))) byName.set(norm(n), e.id);
  return {
    ...w,
    modules: w.modules.map((m) => ({
      ...m,
      entries: m.entries.map((e) => {
        const exerciseId = e.exerciseId ?? byName.get(norm(e.name));
        return exerciseId ? { ...e, exerciseId } : e;
      }),
    })),
  };
}
