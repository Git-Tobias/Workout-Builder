// Bilanz eines Workouts (Doku 15 „Bilanz im Editor“ und „Skizze“, E-099, E-103, E-125): Dauer, Runden,
// Wdh je Muster und Arbeitsgewicht-Bereich, was bereitliegen muss. Alles Schätzungen aus Format und Tempo.
import { type Exercise, familyOf, type PatternFamily } from '../library/exercise';
import { type Range, rangeForReps } from '../rules/ranges';
import { tempoFor } from '../rules/tempo';
import { resolveDose, roundCount } from '../timer/dose';
import type { Entry, Load, Measure, Module, Workout } from '../timer/model';
import { DEFAULT_VALUE } from './edit';

type Lib = ReadonlyMap<string, Exercise>;

/** Gelernter Pausenanteil im For Time, Startwert 40 % (E-099). */
export const REST_SHARE = 0.4;

/** Tempo ohne Steckbrief (z. B. Text ohne Treffer) je 10 s in der Messart: Wdh, Meter (Lauf), Cal (Erg). */
const FALLBACK_TEMPO: Record<Exclude<Measure, 'seconds'>, number> = { reps: 3, meters: 35, calories: 3 };
/** Schutz gegen Endlosschleifen bei winzigen Runden. */
const MAX_ROUNDS = 1000;

const sidesOf = (e: Entry) => (e.sides === 'sequential' || e.sides === 'alternating' ? 2 : 1);
const rangeOf = (e: Entry) => e.load?.range?.toLowerCase() as Range | undefined;

function tempoOf(e: Entry, lib: Lib): number {
  const ex = e.exerciseId ? lib.get(e.exerciseId) : undefined;
  // Das Tempo im Steckbrief gilt in der Standard-Messart (erste); Rudern in Metern ist nicht 3 Cal je 10 s (B-024).
  if (!ex || e.measure !== ex.measures[0]) return e.measure === 'seconds' ? 1 : FALLBACK_TEMPO[e.measure];
  const r = rangeOf(e);
  return r ? tempoFor(ex.tempo, ex.tempoByRange, r) : ex.tempo;
}

/** Intervalle machen je Runde eine Übung (reihum, wie der Timer); alle anderen Formate die ganze Runde. */
function entriesIn(m: Module, round: number): readonly Entry[] {
  if (m.format.kind !== 'intervals' || !m.entries.length) return m.entries;
  const e = m.entries[(round - 1) % m.entries.length];
  return e ? [e] : [];
}

/** Menge je Satz und Seite; Max im Intervall aus Tempo und Arbeitszeit, sonst der Standard der Messart. */
function perSet(e: Entry, m: Module, round: number, lib: Lib): number {
  const v = resolveDose(e, m, round).value;
  if (v !== undefined) return v;
  if (e.dose.mode === 'max' && m.format.kind === 'intervals') {
    if (e.measure === 'seconds') return m.format.workSec;
    if (e.measure === 'reps') return (tempoOf(e, lib) * m.format.workSec) / 10;
  }
  return DEFAULT_VALUE[e.measure];
}

/** Arbeitszeit einer Runde in s aus Dosis und Tempo; Zeit-Übungen zählen mit ihrer Dauer. */
function roundWorkSec(m: Module, round: number, lib: Lib): number {
  let sec = 0;
  for (const e of entriesIn(m, round)) {
    const v = perSet(e, m, round, lib) * sidesOf(e);
    sec += e.measure === 'seconds' ? v : (v / tempoOf(e, lib)) * 10;
  }
  return sec;
}

/** Geschätzte Dauer eines Moduls für sich in s; bei For Time aus dem Tempo, gedeckelt durch das Cap. */
export function moduleSec(m: Module, lib: Lib): number | undefined {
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
      for (let r = 1; r <= rounds; r++) work += roundWorkSec(m, r, lib);
      const total = work / (1 - REST_SHARE);
      return f.capSec ? Math.min(total, f.capSec) : total;
    }
  }
}

/** Dauer des Moduls an Stelle i; „AMRAP in der Restzeit“ bekommt, was vom Cap des For Time davor übrig ist (E-102). */
export function moduleSecAt(w: Workout, i: number, lib: Lib): number | undefined {
  const m = w.modules[i];
  if (!m) return undefined;
  if (m.format.kind !== 'amrapUntilCap') return moduleSec(m, lib);
  const prev = w.modules[i - 1];
  if (prev?.format.kind !== 'forTime' || !prev.format.capSec) return undefined;
  return Math.max(0, prev.format.capSec - (moduleSec(prev, lib) ?? 0));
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

/**
 * Runden des Moduls an Stelle i: fest aus Format oder Schema; AMRAP und Restzeit-AMRAP geschätzt aus
 * Zeit und Tempo (mit Pausenanteil), deshalb auch Bruchteile. Ohne Übungen oder Zeit unbekannt.
 */
export function estimatedRounds(w: Workout, i: number, lib: Lib): number | undefined {
  const m = w.modules[i];
  if (!m || m.format.kind === 'rest') return undefined;
  const fixed = roundCount(m);
  if (fixed !== undefined) return fixed;
  const avail = moduleSecAt(w, i, lib);
  const one = roundWorkSec(m, 1, lib) / (1 - REST_SHARE);
  return avail !== undefined && one > 0 ? Math.min(MAX_ROUNDS, avail / one) : undefined;
}

export interface PatternTotal {
  readonly family: PatternFamily;
  readonly total: number;
  /** Wdh je Arbeitsgewicht-Bereich (E-125, E-126). */
  readonly byRange: Readonly<Partial<Record<Range, number>>>;
}

/**
 * Wdh je Muster und Bereich: Hauptmuster voll, Nebenmuster mit Faktor (E-025). Der Bereich kommt aus dem
 * Arbeitsgewicht des Eintrags, sonst aus den Wdh je Satz (E-126). Angebrochene AMRAP-Runden zählen anteilig.
 * Zeit-, Cal- und Meter-Übungen zählen nicht als Wdh. Größtes Muster zuerst.
 */
export function balance(w: Workout, lib: Lib): PatternTotal[] {
  const sums = new Map<PatternFamily, Map<Range, number>>();
  const add = (f: PatternFamily, r: Range, n: number) => {
    const byRange = sums.get(f) ?? new Map<Range, number>();
    byRange.set(r, (byRange.get(r) ?? 0) + n);
    sums.set(f, byRange);
  };
  w.modules.forEach((m, i) => {
    const rounds = estimatedRounds(w, i, lib) ?? 0;
    for (let r = 1; r <= Math.ceil(rounds); r++) {
      const share = Math.min(1, rounds - (r - 1));
      for (const e of entriesIn(m, r)) {
        const ex = e.exerciseId ? lib.get(e.exerciseId) : undefined;
        if (!ex || e.measure !== 'reps') continue;
        const v = perSet(e, m, r, lib);
        const range = rangeOf(e) ?? rangeForReps(v);
        const n = v * sidesOf(e) * share;
        if (ex.primary) add(familyOf(ex.primary), range, n);
        for (const s of ex.secondary) add(familyOf(s.pattern), range, n * s.factor);
      }
    }
  });
  const out: PatternTotal[] = [];
  for (const [family, sum] of sums) {
    const byRange: Partial<Record<Range, number>> = {};
    let total = 0;
    for (const [r, n] of sum) {
      const v = Math.round(n);
      if (v === 0) continue;
      byRange[r] = v;
      total += v;
    }
    if (total > 0) out.push({ family, total, byRange });
  }
  return out.sort((a, b) => b.total - a.total);
}

/**
 * Muster nach Wdh-Menge (Bilanz), dahinter die ohne Wdh: Lauf, Plank, Carry zählen für Filter und Liste
 * mit, auch wenn sie keine Wdh haben (B-025).
 */
export function workoutFamilies(w: Workout, lib: Lib): PatternFamily[] {
  const present = w.modules.flatMap((m) => m.entries.map((e) => (e.exerciseId ? lib.get(e.exerciseId)?.primary : undefined)));
  return [...new Set([...balance(w, lib).map((t) => t.family), ...present.filter((p) => p !== undefined).map(familyOf)])];
}

/** Was bereitliegen muss (Briefing „Bereitlegen“, E-103): je Gerät die Lasten, oder eine Laufstrecke. */
export interface Need {
  /** Gerät wie im Eintrag („Kettlebell“); fehlt bei der Strecke. */
  readonly equipment?: string;
  /** Verschiedene Lasten, leichteste zuerst. */
  readonly loads: readonly Load[];
  /** Längste Strecke ohne Gerät in m (Run). */
  readonly meters?: number;
  /** Übungen, die es brauchen. */
  readonly names: readonly string[];
  /** Modul des ersten Einsatzes, für „erst im Finisher“. */
  readonly from: number;
}

export function needs(w: Workout): Need[] {
  type Acc = { equipment?: string; loads: Map<string, Load>; meters?: number; names: Set<string>; from: number };
  const byKey = new Map<string, Acc>();
  w.modules.forEach((m, i) => {
    for (const e of m.entries) {
      const distance = !e.equipment && e.measure === 'meters';
      if (!e.equipment && !distance) continue;
      const key = e.equipment ?? '';
      const need: Acc = byKey.get(key) ?? {
        ...(e.equipment ? { equipment: e.equipment } : {}),
        loads: new Map(),
        names: new Set(),
        from: i,
      };
      need.names.add(e.name);
      if (e.load?.kg !== undefined) need.loads.set(`${e.load.count ?? 1}|${e.load.kind ?? ''}|${e.load.kg}`, e.load);
      if (distance) {
        const v =
          e.dose.mode === 'fixed' ? e.dose.value : Math.max(0, ...(m.schema ?? []).map((_, r) => resolveDose(e, m, r + 1).value ?? 0));
        need.meters = Math.max(need.meters ?? 0, v);
      }
      byKey.set(key, need);
    }
  });
  return [...byKey.values()].map((n) => ({
    ...(n.equipment ? { equipment: n.equipment } : {}),
    loads: [...n.loads.values()].sort((a, b) => (a.kg ?? 0) - (b.kg ?? 0)),
    ...(n.meters ? { meters: n.meters } : {}),
    names: [...n.names],
    from: n.from,
  }));
}
