// Körpergewichtsübungen (E-157, E-158): Gesamtlast = Körpergewicht × Körperanteil ± Zusatz. Gespeichert wird die
// Gesamtlast; der Zusatz folgt dem aktuellen Körpergewicht und wird am Ort über passendes Zusatz-Equipment gerundet.
import { type ExtraPick, extraGear, extraKind, roundExtra } from '../equipment/extra';
import type { Location } from '../equipment/location';
import { type Exercise, followsBody } from '../library/exercise';
import { percentFor, roundDown, START_REPS, START_RIR } from '../rules/nuzzo';
import { RANGES, type Range } from '../rules/ranges';
import type { Entry, Load, Workout } from '../timer/model';

const round1 = (x: number) => Math.round(x * 10) / 10;

/** Körpergewicht, das die Übung bewegt (Körperanteil, E-157). */
export const bodyKg = (ex: Exercise, bw: number): number => round1((bw * (ex.bodyPct ?? 100)) / 100);

/** Zusatz mit Vorzeichen: + Gewicht dazu, − Hilfe, 0 = nur BW; vom Ziel aus, nicht vom gerundeten Wert (E-162, B-068). */
export const signedExtra = (load: Load): number => {
  const kg = load.want ?? load.kg ?? 0;
  return load.kind === 'added' ? kg : load.kind === 'assist' ? -kg : 0;
};

/** Gesamtlast aus Körpergewicht und Zusatz; undefined ohne Körpergewicht oder wenn nichts Sinnvolles übrig bleibt. */
export function totalOf(ex: Exercise, extra: number, bw: number | undefined): number | undefined {
  if (bw === undefined) return undefined;
  const t = round1(bodyKg(ex, bw) + extra);
  return t > 0 && t <= 500 ? t : undefined;
}

/**
 * Gesamtlasten je Bereich aus dem 1RM (E-175), wie `startWeights` bei Gewichten; abgerundet wird der Zusatz, nicht die
 * Gesamtlast. Bereiche ohne passenden Zusatz bleiben beim Standard BW und fehlen; undefined, wenn alle dabei bleiben.
 */
export function startTotals(ex: Exercise, oneRmKg: number, bw: number): Partial<Record<Range, number>> | undefined {
  const out: Partial<Record<Range, number>> = {};
  for (const r of RANGES) {
    const extra = roundDown((oneRmKg * percentFor(START_REPS[r], START_RIR)) / 100 - bodyKg(ex, bw));
    const fits = ex.extras?.some((t) => extraKind(t) === (extra > 0 ? 'added' : 'assist'));
    const total = extra !== 0 && fits ? totalOf(ex, extra, bw) : undefined;
    if (total !== undefined) out[r] = total;
  }
  return Object.keys(out).length ? out : undefined;
}

/**
 * Last aus der Gesamtlast (E-158): Zusatz = Gesamtlast − Körpergewicht × Anteil, als Gewicht dazu oder Hilfe, am Ort
 * über passendes Zusatz-Equipment gerundet (gewählte Art und Equipment zuerst). Passt kein Zusatz dieser Wirkung zur
 * Übung, nur BW (B-059); gibt es am Ort keinen oder nur viel schwereren, nur BW mit dem Ziel als `want` (E-163, B-090).
 */
export function loadFromTotal(ex: Exercise, total: number, bw: number, loc: Location | undefined, pick?: ExtraPick): Load {
  const diff = round1(total - bodyKg(ex, bw));
  const kind = diff > 0 ? 'added' : 'assist';
  const allowed = ex.extras ?? [];
  if (diff === 0 || !allowed.some((t) => extraKind(t) === kind)) return { kind: 'bodyweight', total };
  const target = Math.abs(diff);
  // Die Wahl bleibt gespeichert, auch wenn der Ort sie nicht hat; gerundet wird mit dem Rückfall (B-069).
  const choice: ExtraPick =
    pick?.via && extraKind(pick.via) === kind ? { via: pick.via, ...(pick.gearId ? { gearId: pick.gearId } : {}) } : {};
  if (!loc) return { kind, kg: target, ...choice, total };
  const s = extraGear(loc, kind, pick, allowed);
  const r = s && roundExtra(loc, kind, { via: s.type, gearId: s.gear.id }, target, allowed);
  // Kein Zusatz am Ort, keine möglichen oder nur zu schwere Gewichte: nur BW, das Ziel bleibt (E-163, B-071, B-090).
  if (!s || r === undefined) return { kind, want: target, ...choice, total };
  const used = r > 0 ? r : target;
  const gearId = choice?.via === s.type && choice.gearId ? { gearId: choice.gearId } : {};
  // Das Ziel bleibt, wenn der Zusatz am Ort gerundet ist (E-162).
  return { kind, kg: used, via: s.type, ...gearId, ...(used !== target ? { want: target } : {}), total };
}

/**
 * Gesamtlast im Eintrag nach einer Änderung von Zusatz oder Bereich neu setzen (E-158); ohne Körpergewicht ohne. Nur BW
 * hat keine: Sonst würde daraus ein Zusatz, sobald man abnimmt (B-089).
 */
export function withTotal(ex: Exercise, load: Load, bw: number | undefined): Load {
  const { total: _, ...rest } = load;
  const extra = load.kind === 'added' || load.kind === 'assist';
  const total = followsBody(ex) && extra ? totalOf(ex, signedExtra(load), bw) : undefined;
  return total === undefined ? rest : { ...rest, total };
}

/**
 * Gesamtlast in Körpergewichts-Einträgen nachtragen, die noch keine haben (B-062, Übernahme alter Workouts und Pläne);
 * ohne Körpergewicht bleibt alles, wie es ist.
 */
export function withTotals<W extends Workout>(w: W, lib: ReadonlyMap<string, Exercise>, bw: number | undefined): W {
  if (bw === undefined) return w;
  const modules = w.modules.map((m) => ({
    ...m,
    entries: m.entries.map((e) => {
      const ex = lib.get(e.exerciseId ?? '');
      return ex && e.load && e.load.total === undefined ? { ...e, load: withTotal(ex, e.load, bw) } : e;
    }),
  }));
  return { ...w, modules };
}

/**
 * „Nur BW“ ohne Gesamtlast (B-089, Übernahme alter Workouts und Pläne): Früher merkte sich auch „nur BW“ das Körpergewicht
 * von damals. Behalten wird sie nur, wenn sie aus dem Steckbrief kommt.
 */
export function withoutBodyTotals<W extends Workout>(w: W, lib: ReadonlyMap<string, Exercise>): W {
  const plain = (e: Entry): Entry => {
    const { load, ...rest } = e;
    if (load?.kind !== 'bodyweight' || load.total === undefined) return e;
    const range = load.range?.toLowerCase() as Range | undefined;
    if (range && lib.get(e.exerciseId ?? '')?.bwTotals?.[range] === load.total) return e;
    const { total: _, ...bw } = load;
    return { ...rest, load: bw };
  };
  return { ...w, modules: w.modules.map((m) => ({ ...m, entries: m.entries.map(plain) })) };
}
