// Körpergewichtsübungen (E-157, E-158): Gesamtlast = Körpergewicht × Körperanteil ± Zusatz. Der Steckbrief speichert je
// Bereich die Gesamtlast; der Zusatz folgt dem aktuellen Körpergewicht und wird am Ort über passendes Zusatz-Equipment
// gerundet. Von Hand eingetragener Zusatz hat keine Gesamtlast und bleibt fest (E-176).
import { type ExtraPick, extraGear, extraKind, roundExtra } from '../equipment/extra';
import type { Location } from '../equipment/location';
import { type Exercise, followsBody, MAX_KG } from '../library/exercise';
import { percentFor, roundDown, START_REPS, START_RIR } from '../rules/nuzzo';
import { RANGES, type Range } from '../rules/ranges';
import type { Entry, Load, Workout } from '../timer/model';

const round1 = (x: number) => Math.round(x * 10) / 10;

/** Körpergewicht, das die Übung bewegt (Körperanteil, E-157). */
export const bodyKg = (ex: Exercise, bw: number): number => round1((bw * (ex.bodyPct ?? 100)) / 100);

/** Zusatz mit Vorzeichen: + Gewicht dazu, − Hilfe, 0 = nur BW; vom Ziel aus, nicht vom gerundeten Wert (E-162, B-068). */
const signedExtra = (load: Load): number => {
  const kg = load.want ?? load.kg ?? 0;
  return load.kind === 'added' ? kg : load.kind === 'assist' ? -kg : 0;
};

/** Zusatz mit Vorzeichen als Last, damit überall dieselbe Schreibweise steht („BW + 20 kg“, „BW“, „BW − 25 kg“). */
export const loadOfExtra = (v: number): Load => (v === 0 ? { kind: 'bodyweight' } : { kind: v > 0 ? 'added' : 'assist', kg: Math.abs(v) });

/**
 * Getippter Zusatz mit Vorzeichen: „12,5“, „+ 10“, „BW − 25 kg“, „BW“ (E-318). Nicht jede Zahlentastatur hat ein Minus;
 * ohne Vorzeichen gilt `side`: 1 = Gewicht dazu, −1 = Hilfe.
 */
export function readExtra(text: string, side: number): number | undefined {
  const [, sign, digits] = /([+\-−–])?\s*(\d+(?:[.,]\d+)?)/.exec(text) ?? [];
  if (digits === undefined) return /bw/i.test(text) ? 0 : undefined;
  const v = Math.round(Number(digits.replace(',', '.')) * 100) / 100;
  return v && (sign ? sign !== '+' : side < 0) ? -v : v;
}

/** Gesamtlast aus Körpergewicht und Zusatz; undefined ohne Körpergewicht oder wenn nichts Sinnvolles übrig bleibt. */
export function totalOf(ex: Exercise, extra: number, bw: number | undefined): number | undefined {
  if (bw === undefined) return undefined;
  const t = round1(bodyKg(ex, bw) + extra);
  return t > 0 && t <= MAX_KG ? t : undefined;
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
  // Das Ziel bleibt, wenn der Zusatz am Ort gerundet ist (E-162).
  return { kind, kg: used, ...choice, ...(used !== target ? { want: target } : {}), total };
}

/** Gleiche Last, vom Ziel aus? Equipment, Bereich und Gesamtlast zählen nicht. */
export const sameLoad = (a: Load | undefined, b: Load | undefined): boolean =>
  !!a && !!b && a.kind === b.kind && (a.want ?? a.kg) === (b.want ?? b.kg) && (a.count ?? 1) === (b.count ?? 1);

/**
 * Last nach einer Änderung im Eintrag (E-176, E-189, E-211): Sie folgt dem Bereich im Steckbrief bzw. der Ziel-RPE nur
 * weiter, wenn sie gleich geblieben ist. Sonst ist sie von Hand eingetragen und bleibt fest.
 */
export function keepRange(next: Load, before: Load | undefined): Load {
  const { total: _, fromRange: __, byRpe: ___, ...rest } = next;
  if (!(before?.fromRange || before?.byRpe) || !sameLoad(next, before)) return rest;
  const { range, total } = before;
  const follows = before.byRpe ? { byRpe: true as const } : { fromRange: true as const };
  return { ...rest, ...(range ? { range } : {}), ...follows, ...(total === undefined ? {} : { total }) };
}

/** Lasten aller Einträge mit bekannter Übung ändern. */
function mapLoads<W extends Workout>(w: W, lib: ReadonlyMap<string, Exercise>, f: (ex: Exercise, load: Load) => Load): W {
  const one = (e: Entry): Entry => {
    const ex = lib.get(e.exerciseId ?? '');
    return ex && e.load ? { ...e, load: f(ex, e.load) } : e;
  };
  return { ...w, modules: w.modules.map((m) => ({ ...m, entries: m.entries.map(one) })) };
}

/** Übernahme v11 (B-062): Gesamtlast in Einträgen mit Zusatz nachtragen, die noch keine haben. */
export function withTotals<W extends Workout>(w: W, lib: ReadonlyMap<string, Exercise>, bw: number | undefined): W {
  return mapLoads(w, lib, (ex, load) => {
    const total = load.total ?? (followsBody(ex) && signedExtra(load) !== 0 ? totalOf(ex, signedExtra(load), bw) : undefined);
    return total === undefined ? load : { ...load, total };
  });
}

/**
 * Übernahme v19 (E-176, B-089): Eine Gesamtlast bleibt nur, wenn sie aus dem Bereich im Steckbrief kommt. „Nur BW“ und
 * von Hand eingetragener Zusatz verlieren sie und bleiben damit fest.
 */
export function withoutHandTotals<W extends Workout>(w: W, lib: ReadonlyMap<string, Exercise>): W {
  return mapLoads(w, lib, (ex, load) => {
    const range = load.range?.toLowerCase() as Range | undefined;
    if (load.total === undefined || (range && ex.bwTotals?.[range] === load.total)) return load;
    const { total: _, ...rest } = load;
    return rest;
  });
}

/**
 * Übernahme v21 (E-189): Was dem Bereich im Steckbrief entspricht, folgt ihm künftig: Lasten mit Gesamtlast, gleiche
 * Gewichte und Bereiche ohne Wert. Alles andere ist von Hand eingetragen und bleibt fest.
 */
export function withFromRange<W extends Workout>(w: W, lib: ReadonlyMap<string, Exercise>): W {
  return mapLoads(w, lib, (ex, load) => {
    const range = load.range?.toLowerCase() as Range | undefined;
    if (!range) return load;
    const kg = load.want ?? load.kg;
    const same =
      load.total !== undefined ||
      (load.kind === undefined && (kg === undefined || (kg === ex.weights?.[range] && (load.count ?? 1) === ex.equipmentCount))) ||
      (load.kind === 'bodyweight' && ex.bwTotals?.[range] === undefined);
    return same ? { ...load, fromRange: true } : load;
  });
}
