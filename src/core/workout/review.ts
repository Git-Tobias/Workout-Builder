// „Danach“ (E-085): Bewertung einer Durchführung, ein RPE-Wert je Übung mit Last,
// daraus Steigern/Senken (E-070, E-072) und die e1RM-Prüfung (E-075, E-076, E-126). Nichts passiert
// automatisch: Die Funktionen hier machen nur Vorschläge, Tobi nimmt sie an oder nicht.
import * as z from 'zod/mini';
import { signedLoads } from '../equipment/extra';
import { loadsOf } from '../equipment/loads';
import { gearFor, type Location } from '../equipment/location';
import { type Exercise, extrasOf, followsBody, hasWeights, oneRmOf } from '../library/exercise';
import { NUZZO_MEAN, percentFor, roundDown } from '../rules/nuzzo';
import { type Range, rangeForReps } from '../rules/ranges';
import { resolveDose } from '../timer/dose';
import type { ModuleResult } from '../timer/engine';
import type { Entry, Load, Module, Workout } from '../timer/model';
import { guessPerSet } from './balance';
import { bodyKg, loadOfExtra, totalOf } from './body';
import { typicalReps } from './edit';

type Lib = ReadonlyMap<string, Exercise>;

/** RPE-Tasten nach dem Workout: „≤5“ steht für 5 und alles darunter (Entwurf „Entwürfe 3: Danach“). */
export const RPE_MIN = 5;
export const RPE_MAX = 10;
/** Ziel-RPE ohne Vorgabe und ohne 1RM (Doku 12, Standard-Ziel-RPE @7). */
const DEFAULT_TARGET_RPE = 7;
/** Schritt für ladbare Stangen ohne bekannte Ausstattung (E-070: +2,5 kg); feste Gewichte haben keinen (B-027). */
export const BARBELL_STEP_KG = 2.5;
/** e1RM aus Sätzen bis 12 Wdh (Heavy und Moderate, E-126). */
const E1RM_MAX_REPS = 12;
/** Singles und Doubles zählen nur mit Ist-RPE, sonst wäre jeder Satz mit Reserve ein 1RM (E-126). */
const E1RM_NEEDS_RPE_UP_TO = 2;

const rpe = z.number().check(z.int(), z.gte(RPE_MIN), z.lte(RPE_MAX));
const score = z.number().check(z.int(), z.gte(1), z.lte(5));

const moduleKey = z.string().check(z.regex(/^\d{1,2}$/));

export const ReviewSchema = z.object({
  /** Pflicht (E-085). */
  stars: score,
  sessionRpe: z.exactOptional(rpe),
  scale: z.exactOptional(z.enum(['scaled', 'rx', 'rxplus'])),
  /** Weitere Bewertung, aufklappbar (E-059). */
  fun: z.exactOptional(score),
  stimulus: z.exactOptional(score),
  flow: z.exactOptional(score),
  again: z.exactOptional(z.boolean()),
  note: z.exactOptional(z.string().check(z.maxLength(1000))),
  /** Ist-RPE je bewerteter Übung, Schlüssel = `RateItem.key`. Nicht angetippt = fehlt (zählt nicht als „passt“). */
  rpe: z.partialRecord(z.string().check(z.maxLength(64)), rpe),
  /** Angefangene Runde im AMRAP: Wdh über die vollen Runden hinaus, je Modul. */
  extraReps: z.partialRecord(moduleKey, z.number().check(z.int(), z.gte(0), z.lte(9999))),
  /** Korrigierte Runden je Modul (E-205); fehlt = wie im Timer. */
  rounds: z.exactOptional(z.partialRecord(moduleKey, z.number().check(z.int(), z.gte(0), z.lte(9999)))),
  /** Abweichung je Übung im Modul (E-205), Schlüssel `adjustKey`: −6 = sechs weniger als nach den Runden. */
  adjust: z.exactOptional(z.partialRecord(z.string().check(z.maxLength(80)), z.number().check(z.int()))),
  /** Max: geschätzte Menge je Satz von damals (B-136), Schlüssel `adjustKey`; das Tempo von heute ändert ein altes Ergebnis nicht. */
  guesses: z.exactOptional(z.partialRecord(z.string().check(z.maxLength(80)), z.number().check(z.gte(0)))),
  /** Ziel-RPE von damals je Übung (E-180); fehlt bei älteren Einträgen, dann zeigt der Verlauf kein Urteil. */
  targets: z.exactOptional(z.partialRecord(z.string().check(z.maxLength(64)), rpe)),
});

export type Review = z.infer<typeof ReviewSchema>;

/** Eingaben in „Danach“, solange noch nicht gespeichert ist (E-206): die Sterne dürfen noch fehlen. */
export const ReviewInputSchema = z.object({
  review: z.extend(ReviewSchema, { stars: z.exactOptional(score) }),
  /** Ja/Nein je Angebot und je 1RM-Hinweis, Schlüssel samt neuem Gewicht (B-144). */
  offers: z.record(z.string(), z.boolean()),
  hints: z.record(z.string(), z.boolean()),
});

export type ReviewInput = z.infer<typeof ReviewInputSchema>;

/** Eine Übung mit Last oder Ziel-RPE, die nach dem Workout einen RPE-Wert bekommt. Gleiche Übung, Last und Ziel-RPE = eine Zeile. */
export interface RateItem {
  readonly key: string;
  readonly exerciseId: string;
  readonly name: string;
  readonly range: Range;
  readonly load: Load;
  /** Genutztes Gewicht; bei Körpergewicht der Zusatz mit Vorzeichen (Hilfe negativ, 0 = nur BW, E-177). */
  readonly kg: number;
  /** Bewegte Last für Ziel-RPE und 1RM: das Gewicht bzw. die Gesamtlast; fehlt ohne Körpergewicht im Profil. */
  readonly moved?: number;
  /** Wdh je Satz, wie sie im Workout vorkamen (für die e1RM-Prüfung). */
  readonly reps: readonly number[];
  readonly targetRpe: number;
  /** Kein Arbeitsgewicht im Spiel (ohne Last oder „Nach RPE“, E-211): nichts zu steigern oder zu senken. */
  readonly verdictOnly?: true;
}

/** Wdh je Satz eines Eintrags: feste Dosis oder jeder Schemawert; Max Reps hat keine. */
function repsOf(e: Entry, m: Module): number[] {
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

/** Mittlere Max-Wdh bei einem %1RM (Nuzzo), linear zwischen den Stufen; über 100 % gilt 1. */
export function maxRepsAt(pct: number): number {
  const first = NUZZO_MEAN[0];
  if (!first || pct >= first[0]) return 1;
  for (let i = 1; i < NUZZO_MEAN.length; i++) {
    const hi = NUZZO_MEAN[i - 1] as readonly [number, number];
    const lo = NUZZO_MEAN[i] as readonly [number, number];
    if (pct >= lo[0]) return lo[1] + ((pct - lo[0]) / (hi[0] - lo[0])) * (hi[1] - lo[1]);
  }
  return (NUZZO_MEAN[NUZZO_MEAN.length - 1] as readonly [number, number])[1];
}

const clampRpe = (x: number) => Math.min(RPE_MAX, Math.max(RPE_MIN, Math.round(x)));

/**
 * Ziel-RPE einer Übung (Doku 12 „Ziel-RPE je Übung“): mit 1RM, bewegter Last und Wdh aus der Nuzzo-Tabelle
 * (RPE = 10 − (Max-Wdh − Wdh)), sonst der Standard @7. Bei Körpergewicht zählen beide als Gesamtlast (E-177).
 */
export function targetRpe(ex: Exercise, moved: number | undefined, reps: number | undefined): number {
  const oneRm = oneRmOf(ex);
  if (!oneRm || moved === undefined || reps === undefined) return DEFAULT_TARGET_RPE;
  const rir = maxRepsAt((moved / oneRm.kg) * 100) - reps;
  return clampRpe(10 - rir);
}

/**
 * Genutzte Last eines Eintrags, wenn sie bewertet wird: Gewicht in der Hand bzw. auf der Stange oder Zusatz; nur BW
 * nur bei Übungen mit eingetragenem 1RM, sonst stünde jede Körpergewichtsübung hier (E-177).
 */
function ratedLoad(ex: Exercise, load: Load | undefined, bw: number | undefined): Pick<RateItem, 'load' | 'kg' | 'moved'> | undefined {
  if (hasWeights(ex)) {
    if (load?.kg === undefined) return undefined;
    const external = load.kind === undefined || load.kind === 'external';
    return { load, kg: load.kg, ...(external ? { moved: load.kg } : {}) };
  }
  if (!followsBody(ex)) return undefined;
  // Das genutzte Gewicht, nicht das Ziel; fehlt der Zusatz am Ort, war es nur BW.
  const kg = load?.kg === undefined ? 0 : load.kind === 'assist' ? -load.kg : load.kg;
  if (kg === 0 && !oneRmOf(ex)) return undefined;
  const moved = totalOf(ex, kg, bw);
  const pick = { ...(load?.via ? { via: load.via } : {}), ...(load?.gearId ? { gearId: load.gearId } : {}) };
  return { load: { ...loadOfExtra(kg), ...pick }, kg, ...(moved === undefined ? {} : { moved }) };
}

/** Last einer Übung, die nur wegen ihrer Ziel-RPE bewertet wird (E-211). */
const noLoad = (ex: Exercise): Pick<RateItem, 'load' | 'kg'> => ({ load: followsBody(ex) ? { kind: 'bodyweight' } : {}, kg: 0 });

/** Schlüssel einer Übung mit Last und gewählter Ziel-RPE, unter dem RPE und Ziel-RPE gespeichert sind. */
export const keyOf = (exerciseId: string, load: Load, rpe?: number) =>
  `${exerciseId}|${load.kind ?? 'external'}|${load.kg ?? 0}${rpe === undefined ? '' : `|@${rpe}`}`;

/**
 * Übungen mit Last oder Ziel-RPE aus dem Workout, in der Reihenfolge des Workouts (Danach, „Wie schwer war es?“). Nur aus Modulen,
 * die dran waren: Nach vorzeitigem Ende gibt es zum Rest nichts zu bewerten und nichts zu steigern (B-157).
 */
export function rateItems(w: Workout, results: readonly ModuleResult[], lib: Lib, bw?: number): RateItem[] {
  const out = new Map<string, RateItem>();
  for (const m of w.modules.filter((_, i) => results.some((r) => r.moduleIndex === i))) {
    for (const e of m.entries) {
      const ex = e.exerciseId ? lib.get(e.exerciseId) : undefined;
      if (!ex) continue;
      const loaded = ratedLoad(ex, e.load, bw);
      if (!loaded && e.rpe === undefined) continue;
      const rated = loaded ?? noLoad(ex);
      const key = keyOf(ex.id, rated.load, e.rpe);
      const reps = repsOf(e, m);
      const prev = out.get(key);
      if (prev) {
        out.set(key, { ...prev, reps: [...prev.reps, ...reps] });
        continue;
      }
      const typical = typicalReps(e, m);
      const range = (e.load?.range?.toLowerCase() as Range | undefined) ?? rangeForReps(typical ?? 10);
      out.set(key, {
        key,
        exerciseId: ex.id,
        name: e.name,
        range,
        ...rated,
        reps,
        targetRpe: e.rpe ?? targetRpe(ex, loaded?.moved, typical),
        ...(loaded && !e.load?.byRpe ? {} : { verdictOnly: true }),
      });
    }
  }
  return [...out.values()];
}

export type Verdict = 'light' | 'ok' | 'heavy';

/** „zu leicht / passt / zu schwer“ im Vergleich zur Ziel-RPE, ab einer ganzen RPE-Stufe Abstand (Doku 12, E-085). */
export function verdictOf(ist: number, target: number): Verdict {
  if (ist <= target - 1) return 'light';
  if (ist >= target + 1) return 'heavy';
  return 'ok';
}

export interface Offer {
  readonly exerciseId: string;
  readonly range: Range;
  /** Gewicht bzw. Zusatz mit Vorzeichen, wie `RateItem.kg`. */
  readonly from: number;
  readonly to: number;
  readonly direction: 'up' | 'down';
}

/**
 * Lasten, zwischen denen ein Angebot wählt: am Ort die des Equipments für so viele Stück gleichzeitig, wie der Eintrag
 * nutzt (B-152), bei Körpergewicht alle Stufen des Zusatzes; undefined ohne Ort oder passendes Equipment.
 */
export function offerLoads(ex: Exercise, load: Load, loc: Location | undefined, bw: number | undefined): number[] | undefined {
  if (!loc) return undefined;
  if (followsBody(ex)) return signedLoads(loc, load, extrasOf(ex)).filter((x) => totalOf(ex, x, bw) !== undefined);
  const count = load.count ?? ex.equipmentCount;
  const gear = gearFor(loc, ex, count);
  return gear && loadsOf(gear, loc, count);
}

/**
 * Steigern bei „zu leicht“, Senken bei „zu schwer“ (E-070, E-072, FA-125): das nächste vorhandene Gewicht am Ort,
 * ohne Ausstattung nur mit festem Schritt (Langhantel ±2,5 kg); eine Kettlebell mit 26,5 kg gibt es nicht (B-027).
 * Bei Körpergewicht die nächste Stufe von Hilfe über nur BW bis Zusatzgewicht (`signedLoads`, E-177).
 * Kein Angebot, wenn es kein schwereres bzw. leichteres Gewicht gibt.
 */
export function offerFor(item: RateItem, verdict: Verdict, loads?: readonly number[], step?: number): Offer | undefined {
  if (verdict === 'ok' || item.verdictOnly) return undefined;
  const up = verdict === 'light';
  const from = item.kg;
  let to: number | undefined;
  if (loads?.length) {
    const eps = 1e-6;
    to = up ? loads.find((x) => x > from + eps) : [...loads].reverse().find((x) => x < from - eps);
  } else if (step) {
    const next = up ? from + step : from - step;
    to = next > 0 ? next : undefined;
  }
  return to === undefined ? undefined : { exerciseId: item.exerciseId, range: item.range, from, to, direction: up ? 'up' : 'down' };
}

export interface E1rmHint {
  readonly exerciseId: string;
  readonly from: number;
  readonly to: number;
  /** Satz, aus dem es kommt („aus 5 Wdh @ 8“). */
  readonly reps: number;
  readonly rpe?: number;
}

/**
 * e1RM-Prüfung nach dem Workout (E-075, FA-127): je Übung einmal, aus Sätzen mit 1–12 Wdh, RIR = 10 − Ist-RPE
 * (ohne Ist-RPE RIR 0, konservativ; Singles und Doubles nur mit Ist-RPE). Je Satz zählt die kleinste
 * Wdh-Zahl, weil ein RPE-Wert für die ganze Übung gilt (von Claude festgelegt: konservativ). Nur nach oben,
 * nur bei Übungen, die schon ein 1RM haben (ballistische Übungen wie KB Swing bekommen so keins).
 * Bei Körpergewicht rechnet es mit der Gesamtlast; abgerundet wird der Zusatz (E-175, E-177).
 */
export function e1rmHints(items: readonly RateItem[], review: Pick<Review, 'rpe'>, lib: Lib, bw?: number): E1rmHint[] {
  const best = new Map<string, E1rmHint>();
  for (const it of items) {
    const ex = lib.get(it.exerciseId);
    const oneRm = ex && oneRmOf(ex);
    if (!oneRm || it.moved === undefined) continue;
    const ist = review.rpe[it.key];
    const usable = it.reps.filter((r) => r >= 1 && r <= E1RM_MAX_REPS && (r > E1RM_NEEDS_RPE_UP_TO || ist !== undefined));
    if (!usable.length) continue;
    const reps = Math.min(...usable);
    const rir = ist === undefined ? 0 : 10 - ist;
    const body = followsBody(ex) && bw !== undefined ? bodyKg(ex, bw) : 0;
    const e1rm = Math.round((body + roundDown((it.moved * 100) / percentFor(reps, rir) - body)) * 10) / 10;
    const prev = best.get(ex.id);
    if (e1rm > oneRm.kg && (!prev || e1rm > prev.to)) {
      best.set(ex.id, { exerciseId: ex.id, from: oneRm.kg, to: e1rm, reps, ...(ist === undefined ? {} : { rpe: ist }) });
    }
  }
  return [...best.values()];
}

/** Übernimmt, was Tobi angenommen hat: neue Lasten je Bereich und ein höheres 1RM mit Datum. */
export function withAccepted(ex: Exercise, offers: readonly Offer[], hint: E1rmHint | undefined, date: string, bw?: number): Exercise {
  const weights = hasWeights(ex);
  let out = ex;
  for (const o of offers.filter((x) => x.exerciseId === ex.id)) {
    if (weights) {
      out = { ...out, weights: { ...out.weights, [o.range]: o.to } };
      continue;
    }
    // Körpergewicht: gespeichert wird die Gesamtlast; „nur BW“ ist der Standard und trägt nichts ein (B-089).
    const { bwTotals, ...rest } = out;
    const { [o.range]: _, ...others } = bwTotals ?? {};
    const total = o.to === 0 ? undefined : totalOf(ex, o.to, bw);
    if (total === undefined && o.to !== 0) continue;
    const totals = total === undefined ? others : { ...others, [o.range]: total };
    out = Object.keys(totals).length ? { ...rest, bwTotals: totals } : rest;
  }
  if (hint?.exerciseId === ex.id) out = { ...out, [weights ? 'oneRm' : 'bwOneRm']: { kg: hint.to, date } };
  return out;
}

/** Schlüssel einer Übung in ihrem Modul für `adjust`. */
export const adjustKey = (moduleIndex: number, entryId: string) => `${moduleIndex}|${entryId}`;

/** Eingaben aus „Danach“ und „Bearbeiten“ (E-180), bevor daraus eine geprüfte Bewertung wird. */
export interface ReviewDraft {
  /** Korrigierte Runden je Modul. */
  rounds: Record<string, number>;
  extraReps: Record<string, number>;
  /** Abweichung je Übung im Modul, Schlüssel `adjustKey`. */
  adjust: Record<string, number>;
  /** Gespeicherte Schätzungen je Satz bei Max. */
  guesses: Record<string, number>;
  scale: NonNullable<Review['scale']>;
  stars: number | undefined;
  sessionRpe: number | undefined;
  rpe: Record<string, number>;
  fun: number | undefined;
  stimulus: number | undefined;
  flow: number | undefined;
  again: 'yes' | 'no' | undefined;
  note: string;
}

const defined = <T>(r: Partial<Record<string, T>>): Record<string, T> =>
  Object.fromEntries(Object.entries(r).filter((x): x is [string, T] => x[1] !== undefined));

/** Leere Eingaben bzw. die einer gespeicherten Bewertung. */
export function draftOf(review?: ReviewInput['review']): ReviewDraft {
  return {
    rounds: defined(review?.rounds ?? {}),
    extraReps: defined(review?.extraReps ?? {}),
    adjust: defined(review?.adjust ?? {}),
    guesses: defined(review?.guesses ?? {}),
    scale: review?.scale ?? 'rx',
    stars: review?.stars,
    sessionRpe: review?.sessionRpe,
    rpe: defined(review?.rpe ?? {}),
    fun: review?.fun,
    stimulus: review?.stimulus,
    flow: review?.flow,
    again: review?.again === undefined ? undefined : review.again ? 'yes' : 'no',
    note: review?.note ?? '',
  };
}

/** Schätzungen je Satz bei Max mit der Bibliothek von jetzt, zum Speichern (B-136). */
export const guessesOf = (w: Workout, lib: Lib): Record<string, number> =>
  Object.fromEntries(
    w.modules.flatMap((m, i) =>
      m.entries.flatMap((e): [string, number][] => {
        const n = guessPerSet(e, m, lib);
        return n === undefined ? [] : [[adjustKey(i, e.id), n]];
      }),
    ),
  );

/** Eingaben ohne leere Felder; die Umkehrung von `draftOf`. Schon gespeicherte Schätzungen gehen vor (B-136). */
export function inputOf(d: ReviewDraft, fresh: Record<string, number>): ReviewInput['review'] {
  const guesses = { ...fresh, ...d.guesses };
  const note = d.note.trim().slice(0, 1000);
  const adjust = Object.fromEntries(Object.entries(d.adjust).filter(([, v]) => v !== 0));
  return {
    ...(d.stars === undefined ? {} : { stars: d.stars }),
    scale: d.scale,
    rpe: { ...d.rpe },
    extraReps: Object.fromEntries(Object.entries(d.extraReps).filter(([, v]) => v > 0)),
    ...(Object.keys(d.rounds).length ? { rounds: { ...d.rounds } } : {}),
    ...(Object.keys(adjust).length ? { adjust } : {}),
    ...(Object.keys(guesses).length ? { guesses } : {}),
    ...(d.sessionRpe === undefined ? {} : { sessionRpe: d.sessionRpe }),
    ...(d.fun === undefined ? {} : { fun: d.fun }),
    ...(d.stimulus === undefined ? {} : { stimulus: d.stimulus }),
    ...(d.flow === undefined ? {} : { flow: d.flow }),
    ...(d.again === undefined ? {} : { again: d.again === 'yes' }),
    ...(note ? { note } : {}),
  };
}

/** Steht unter „Mehr bewerten“ schon etwas? Dann ist es gleich offen. */
export const hasMore = (r: ReviewInput['review'] | undefined): boolean =>
  [r?.fun, r?.stimulus, r?.flow, r?.again, r?.note].some((x) => x !== undefined);

/** Bewertung aus den Eingaben; ohne Sterne gibt es keine (E-085). */
export function reviewOf(d: ReviewDraft, targets: Review['targets'], fresh: Record<string, number>): Review | undefined {
  if (d.stars === undefined) return undefined;
  return {
    ...inputOf(d, fresh),
    stars: d.stars,
    ...(targets && Object.keys(targets).length ? { targets: { ...targets } } : {}),
  };
}

/** Eine Übung mit Last, wie sie im Schnappschuss steht. */
export interface LoadRow {
  readonly key: string;
  readonly name: string;
  readonly load: Load;
  readonly range?: string;
}

export interface RatedRow extends LoadRow {
  readonly rpe: number;
  readonly verdict?: Verdict;
}

/** Zeile zu einem Schlüssel, nur aus dem Schnappschuss: eine gelöschte oder geänderte Übung verfälscht nichts. */
function rowOf(w: Workout, key: string): LoadRow | undefined {
  const [id, kind, kgText, goal] = key.split('|');
  const same = w.modules.flatMap((m) => m.entries).filter((e) => e.exerciseId === id);
  const first = same[0];
  if (!first) return undefined;
  const kg = Number(kgText);
  const e = same.find(
    (x) => (x.load?.kind ?? 'external') === kind && (x.load?.kg ?? 0) === kg && (goal === undefined || goal === `@${x.rpe}`),
  );
  const none: Load = kind === 'bodyweight' ? { kind } : {};
  const load: Load = e?.load ?? (kg ? { kind: kind as NonNullable<Load['kind']>, kg } : none);
  const range = (e ?? first).load?.range;
  return { key, name: first.name, load, ...(range ? { range } : {}) };
}

/** Bewertete Übungen eines Eintrags mit dem Urteil von damals. */
export function ratedRows(w: Workout, review: Review): RatedRow[] {
  return Object.entries(review.rpe).flatMap(([key, ist]): RatedRow[] => {
    const row = rowOf(w, key);
    if (!row || ist === undefined) return [];
    const target = review.targets?.[key];
    return [{ ...row, rpe: ist, ...(target === undefined ? {} : { verdict: verdictOf(ist, target) }) }];
  });
}

/**
 * Übungen, deren RPE sich beim Bearbeiten ändern lässt: die von damals (`targets` nennt alle, auch nicht bewertete).
 * Nur Einträge ohne diese Angabe fragen die heutige Bibliothek; schon Bewertetes bleibt immer dabei (B-099).
 */
export function editRows(w: Workout, results: readonly ModuleResult[], review: Review | undefined, lib: Lib, bw?: number): LoadRow[] {
  const known = review?.targets ? Object.keys(review.targets) : rateItems(w, results, lib, bw).map((it) => it.key);
  return [...new Set([...known, ...Object.keys(review?.rpe ?? {})])].flatMap((key) => rowOf(w, key) ?? []);
}
