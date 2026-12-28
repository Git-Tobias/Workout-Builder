// „Danach“ (E-085): Bewertung einer Durchführung, ein RPE-Wert je Übung mit Last,
// daraus Steigern/Senken (E-070, E-072) und die e1RM-Prüfung (E-075, E-076, E-126). Nichts passiert
// automatisch: Die Funktionen hier machen nur Vorschläge, Tobi nimmt sie an oder nicht.
import { signedLoads } from '../equipment/extra';
import { loadsOf } from '../equipment/loads';
import { gearFor, type Location } from '../equipment/location';
import { type Exercise, extrasOf, followsBody, hasWeights, MAX_KG, MAX_REPS_LIMIT, oneRmOf, takesMaxReps } from '../library/exercise';
import { withRecord } from '../library/past';
import { NUZZO_MEAN, percentFor, roundDown } from '../rules/nuzzo';
import { type Range, rangeForReps } from '../rules/ranges';
import * as z from '../schema';
import { resolveDose } from '../timer/dose';
import type { ModuleResult } from '../timer/engine';
import type { Load, Workout } from '../timer/model';

import { bestMax, doneLoads, guessPerSet, wasOn } from './balance';

import { bodyKg, loadOfExtra, totalOf } from './body';
import { isEasy, repsOf, typicalReps } from './edit';
import { adjustKey, signedKg, type UsedLoad } from './used-load';
import { type Corrections, workedOf } from './worked';

type Lib = ReadonlyMap<string, Exercise>;

/** RPE-Tasten nach dem Workout: „≤5“ steht für 5 und alles darunter (Entwurf „Entwürfe 3: Danach“). */
export const RPE_MIN = 5;
export const RPE_MAX = 10;
export const RPES: readonly number[] = [5, 6, 7, 8, 9, 10];
/** Warm-up und Cool-down sind leichter (E-280): „≤2“ steht für 2 und alles darunter, „≥7“ für 7 und alles darüber. */
export const EASY_RPE_MIN = 2;
export const EASY_RPE_MAX = 7;
export const EASY_RPES: readonly number[] = [2, 3, 4, 5, 6, 7];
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

const usedLoad = z.object({
  kind: z.exactOptional(z.enum(['external', 'added', 'assist', 'bodyweight'])),
  kg: z.exactOptional(z.number().check(z.gte(0), z.lte(MAX_KG))),
});

/** Längste Zeit, die sich eintragen lässt: ein Tag, wie beim Nachtragen. */
export const MAX_TIME_MS = 24 * 3_600_000;

const moduleKey = z.string().check(z.regex(/^\d{1,2}$/));

export const ReviewSchema = z.object({
  /** Nach dem Timer Pflicht (E-085), beim Nachtragen freiwillig (E-215). */
  stars: z.exactOptional(score),
  sessionRpe: z.exactOptional(rpe),
  /** Eigene RPE je Warm-up und Cool-down (E-280); fehlt = dort zählt die Gesamt-RPE. */
  easyRpe: z.exactOptional(z.partialRecord(moduleKey, z.number().check(z.int(), z.gte(EASY_RPE_MIN), z.lte(EASY_RPE_MAX)))),
  /** Nur in älteren Einträgen: leichter, wie geplant oder schwerer. Seit E-213 sagt es `loads`. */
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
  /** Selbst eingetragene Zeit eines For Time in ms, je Modul (E-257); fehlt = wie im Timer. */
  times: z.exactOptional(z.partialRecord(moduleKey, z.number().check(z.int(), z.gte(1000), z.lte(MAX_TIME_MS)))),
  /** Abweichung je Übung im Modul (E-205), Schlüssel `adjustKey`: −6 = sechs weniger als nach den Runden. */
  adjust: z.exactOptional(z.partialRecord(z.string().check(z.maxLength(80)), z.number().check(z.int()))),
  /** Genutzte Last je Übung im Modul (E-213), Schlüssel `adjustKey`; fehlt = wie geplant. */
  loads: z.exactOptional(z.partialRecord(z.string().check(z.maxLength(80)), usedLoad)),
  /** Max: geschätzte Menge je Satz von damals (B-136), Schlüssel `adjustKey`; das Tempo von heute ändert ein altes Ergebnis nicht. */
  guesses: z.exactOptional(z.partialRecord(z.string().check(z.maxLength(80)), z.number().check(z.gte(0)))),
  /** Ziel-RPE von damals je Übung (E-180); fehlt bei älteren Einträgen, dann zeigt der Verlauf kein Urteil. */
  targets: z.exactOptional(z.partialRecord(z.string().check(z.maxLength(64)), rpe)),
});

export type Review = z.Infer<typeof ReviewSchema>;

/** Eingaben in „Danach“, solange noch nicht gespeichert ist (E-206). */
export const ReviewInputSchema = z.object({
  review: ReviewSchema,
  /** Ja/Nein je Angebot und je 1RM-Hinweis, Schlüssel samt neuem Gewicht (B-144). */
  offers: z.record(z.string(), z.boolean()),
  hints: z.record(z.string(), z.boolean()),
});

export type ReviewInput = z.Infer<typeof ReviewInputSchema>;

/**
 * Eine Übung, die nach dem Workout einen RPE-Wert bekommt. Gleiche Übung, geplante Last und Ziel-RPE =
 * eine Zeile; der Schlüssel folgt dem Plan, damit eine Korrektur des Gewichts die RPE nicht verliert (E-213).
 */
export interface RateItem {
  readonly key: string;
  readonly exerciseId: string;
  /** Einträge des Workouts, die in dieser Zeile stehen. */
  readonly entryIds: readonly string[];
  readonly name: string;
  readonly range: Range;
  /** Genutzte Last. */
  readonly load: Load;
  /** Weitere genutzte Lasten, wenn die Übung in einem anderen Modul leichter oder schwerer war. */
  readonly also?: readonly Load[];
  /** Genutztes Gewicht; bei Körpergewicht der Zusatz mit Vorzeichen (Hilfe negativ, 0 = nur BW, E-177). */
  readonly kg: number;
  /** Geplantes Gewicht in derselben Schreibweise; fehlt, wenn keins geplant war. */
  readonly planned?: number;
  /** Bewegte Last für Ziel-RPE und 1RM: das Gewicht bzw. die Gesamtlast; fehlt ohne Körpergewicht im Profil. */
  readonly moved?: number;
  /** Wdh je Satz, wie sie im Workout vorkamen (für die e1RM-Prüfung). */
  readonly reps: readonly number[];
  readonly targetRpe: number;
  /** Kein Arbeitsgewicht im Spiel (ohne geplante Last, „Nach RPE“, E-211, oder verschiedene Lasten, E-213): nichts zu steigern oder zu senken. */
  readonly verdictOnly?: true;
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

/** %1RM, mit dem so viele Wdh gerade noch gehen: die Umkehrung von `maxRepsAt`. */
export function pctAt(max: number): number {
  for (let i = 1; i < NUZZO_MEAN.length; i++) {
    const [hiPct, hiReps] = NUZZO_MEAN[i - 1] as readonly [number, number];
    const [loPct, loReps] = NUZZO_MEAN[i] as readonly [number, number];
    if (max <= loReps) return hiPct - (Math.max(0, max - hiReps) / (loReps - hiReps)) * (hiPct - loPct);
  }
  return (NUZZO_MEAN[NUZZO_MEAN.length - 1] as readonly [number, number])[0];
}

/** So viele Wdh gehen höchstens mit `ratio`-mal so viel Last, wenn sich `reps` heute wie `ist` angefühlt haben. */
export const ableAt = (reps: number, ist: number, ratio: number): number => maxRepsAt(pctAt(reps + 10 - ist) * ratio);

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

type Moved = Pick<RateItem, 'load' | 'kg' | 'moved'>;

/** Last eines Eintrags: Gewicht in der Hand bzw. auf der Stange, oder Zusatz bei Körpergewicht (nur BW = 0). */
function movedLoad(ex: Exercise, load: Load | undefined, bw: number | undefined): Moved | undefined {
  if (hasWeights(ex)) {
    if (load?.kg === undefined) return undefined;
    const external = load.kind === undefined || load.kind === 'external';
    return { load, kg: load.kg, ...(external ? { moved: load.kg } : {}) };
  }
  if (!followsBody(ex)) return undefined;
  // Das genutzte Gewicht, nicht das Ziel; fehlt der Zusatz am Ort, war es nur BW.
  const kg = signedKg(load) ?? 0;
  const moved = totalOf(ex, kg, bw);
  const pick = { ...(load?.via ? { via: load.via } : {}), ...(load?.gearId ? { gearId: load.gearId } : {}) };
  return { load: { ...loadOfExtra(kg), ...pick }, kg, ...(moved === undefined ? {} : { moved }) };
}

/** Die Last, an der sich etwas ändern lässt. Nur BW nur bei Übungen mit eingetragenem 1RM (E-177). */
function ratedLoad(ex: Exercise, load: Load | undefined, bw: number | undefined): Moved | undefined {
  const m = movedLoad(ex, load, bw);
  return m && (hasWeights(ex) || m.kg !== 0 || oneRmOf(ex)) ? m : undefined;
}

/** Last einer Übung, bei der es nichts zu heben gibt oder nichts eingetragen ist. */
const noLoad = (ex: Exercise): Pick<RateItem, 'load' | 'kg'> => ({ load: followsBody(ex) ? { kind: 'bodyweight' } : {}, kg: 0 });

/** Schlüssel einer Übung mit Last und gewählter Ziel-RPE, unter dem RPE und Ziel-RPE gespeichert sind. */
export const keyOf = (exerciseId: string, load: Load, rpe?: number) =>
  `${exerciseId}|${load.kind ?? 'external'}|${load.kg ?? 0}${rpe === undefined ? '' : `|@${rpe}`}`;

/**
 * Alle Übungen aus dem Workout (E-288), in der Reihenfolge des Workouts (Danach, „Wie schwer war es?“). Nur aus Modulen,
 * die dran waren: Nach vorzeitigem Ende gibt es zum Rest nichts zu bewerten und nichts zu steigern (B-157). Warm-up und
 * Cool-down sind absichtlich leicht und sagen nichts über das Arbeitsgewicht (E-277).
 */
export function rateItems(w: Workout, results: readonly ModuleResult[], lib: Lib, bw?: number, corrections: Corrections = {}): RateItem[] {
  const out = new Map<string, RateItem>();
  for (const result of [...results].sort((a, b) => a.moduleIndex - b.moduleIndex)) {
    const m = w.modules[result.moduleIndex];
    if (!m || isEasy(m)) continue;
    for (const e of m.entries) {
      const ex = e.exerciseId ? lib.get(e.exerciseId) : undefined;
      if (!ex) continue;
      const worked = workedOf(m, result, corrections);
      if (!wasOn(e, worked)) continue;
      const done = doneLoads(m, e, worked);
      const planned = ratedLoad(ex, e.load, bw);
      const key = keyOf(ex.id, (planned ?? noLoad(ex)).load, e.rpe);
      const typical = typicalReps(e, m);
      const range = (e.load?.range?.toLowerCase() as Range | undefined) ?? rangeForReps(typical ?? 10);
      /** Steigt das Gewicht, gilt die schwerste Runde: So soll es sich am Ende anfühlen. */
      const target = () =>
        Math.max(
          ...done.map(({ step, plan }) =>
            targetRpe(ex, ratedLoad(ex, plan, bw)?.moved, step && typical !== undefined ? resolveDose(e, m, step).value : typical),
          ),
        );
      for (const [i, { load }] of done.entries()) {
        const { moved, ...rated } = movedLoad(ex, load, bw) ?? { ...noLoad(ex), moved: undefined };
        // Eine RPE für mehrere Lasten: Daraus folgt weder ein Arbeitsgewicht noch ein 1RM; bei Gewicht je Runde auch nicht,
        // wenn nur eine Runde geschafft oder alles gleich gerundet ist (E-262).
        const fromMoved = e.ramp || moved === undefined ? {} : { moved };
        const reps = i ? [] : repsOf(e, m);
        const prev = out.get(key);
        if (prev) {
          const { moved: _, ...rest } = prev;
          const known = [prev.load, ...(prev.also ?? [])].some((l) => (signedKg(l) ?? 0) === rated.kg);
          const also = known ? prev.also : [...(prev.also ?? []), rated.load];
          const next = known && !e.ramp ? prev : { ...rest, ...(also ? { also } : {}), verdictOnly: true as const };
          out.set(key, { ...next, entryIds: [...new Set([...prev.entryIds, e.id])], reps: [...prev.reps, ...reps] });
          continue;
        }
        out.set(key, {
          key,
          exerciseId: ex.id,
          entryIds: [e.id],
          name: e.name,
          range,
          ...rated,
          ...fromMoved,
          ...(planned ? { planned: planned.kg } : {}),
          reps,
          // Das Ziel gehört zum Plan: Auch mit weniger Gewicht sollte es sich so anfühlen.
          targetRpe: e.rpe ?? target(),
          ...(planned && !e.load?.byRpe && !e.ramp ? {} : { verdictOnly: true }),
        });
      }
    }
  }
  return [...out.values()];
}

export type Verdict = 'light' | 'ok' | 'heavy';

/** Ab hier kann es „zu schwer“ sein, wenn das Ziel nur gerechnet ist (E-294). */
const HEAVY_FROM_RPE = 8;

/**
 * „zu leicht / passt / zu schwer“ im Vergleich zur Ziel-RPE, ab einer ganzen RPE-Stufe Abstand (Doku 12, E-085). Eine
 * selbst gewählte Ziel-RPE ist nur eine Richtung: dort ab zwei Stufen (E-212); sie steht im Schlüssel (`keyOf`).
 */
export function verdictOf(ist: number, { key, targetRpe }: Pick<RateItem, 'key' | 'targetRpe'>): Verdict {
  const chosen = key.includes('|@');
  const step = chosen ? 2 : 1;
  if (ist <= targetRpe - step) return 'light';
  if (ist >= targetRpe + step && (chosen || ist >= HEAVY_FROM_RPE)) return 'heavy';
  return 'ok';
}

/** Stufen neben dem Ziel; mehr als drei zählen wie drei, denn „≤5“ ist ungenau (E-294). */
export const FAR_OFF = 3;
export const stagesOff = (ist: number, { targetRpe }: Pick<RateItem, 'targetRpe'>): number => Math.min(FAR_OFF, Math.abs(ist - targetRpe));
/** So viel Last macht eine RPE-Stufe höchstens aus (Helms u. a. 2018). */
const LOAD_PER_STAGE = 0.04;

export interface Offer {
  readonly exerciseId: string;
  readonly range: Range;
  /** Geplantes und neues Gewicht bzw. Zusatz mit Vorzeichen, wie `RateItem.kg`. */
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

/** Fester Schritt ohne Ausstattung am Ort: nur bei der Langhantel (B-027). */
export const stepOf = (ex: Exercise | undefined): number | undefined => (ex?.equipment === 'barbell' ? BARBELL_STEP_KG : undefined);

/** Gewichte über (`sign` 1) oder unter (−1) `kg`, das nächste zuerst: die am Ort, sonst Schritte bis rund `most` kg weiter. */
export function loadsBeyond(kg: number, sign: 1 | -1, most: number, loads?: readonly number[], step?: number): number[] {
  if (loads?.length) return loads.filter((x) => (x - kg) * sign > 1e-6).sort((a, b) => (a - b) * sign);
  if (!step) return [];
  return Array.from({ length: Math.max(1, Math.floor(most / step)) }, (_, i) => kg + sign * step * (i + 1)).filter((x) => x > 0);
}

/**
 * Gewicht für das nächste Mal, von der genutzten Last aus: „zu leicht“ ein schwereres am Ort, „zu schwer“ ein leichteres
 * (E-070, FA-125), „passt“ genau dieses. Wie weit, sagt die RPE (E-294): höchstens `LOAD_PER_STAGE` je Stufe und nur so,
 * dass dieselben Wdh noch zum Ziel passen, mindestens aber das nächste. Ohne Ausstattung nur mit festem Schritt (Langhantel
 * ±2,5 kg); eine Kettlebell mit 26,5 kg gibt es nicht (B-027). Bei Körpergewicht die Stufen von Hilfe über nur BW bis
 * Zusatzgewicht (`signedLoads`, E-177). undefined, wenn es kein schwereres bzw. leichteres gibt.
 */
export function nextLoad(it: RateItem, ist: number, loads?: readonly number[], step?: number): number | undefined {
  const { kg, moved } = it;
  const verdict = verdictOf(ist, it);
  // Gespeichert wird bei Zusatz die Gesamtlast: ohne Körpergewicht im Profil geht nur „nur BW“ (B-166).
  if (verdict === 'ok') return moved === undefined && kg !== 0 ? undefined : kg;
  const sign = verdict === 'light' ? 1 : -1;
  const base = moved ?? Math.abs(kg);
  // Auf halbe kg gerundet: 4 % von 60 kg sind 2,4, die übliche Scheibe hat 2,5.
  const most = Math.round(base * LOAD_PER_STAGE * stagesOff(ist, it) * 2) / 2;
  const further = loadsBeyond(kg, sign, most, loads, step);
  const reps = Math.max(0, ...it.reps);
  const past = sign > 0 ? 'heavy' : 'light';
  const fits = (x: number) =>
    Math.abs(x - kg) <= most && !(reps && base && verdictOf(10 - (ableAt(reps, ist, (base + x - kg) / base) - reps), it) === past);
  return further.filter(fits).at(-1) ?? further[0];
}

/** Neues Arbeitsgewicht, wenn das nächste Gewicht vom geplanten abweicht (E-213): Steigern oder Senken. */
export function offerFor(item: RateItem, ist: number, loads?: readonly number[], step?: number): Offer | undefined {
  if (item.verdictOnly) return undefined;
  const from = item.planned ?? item.kg;
  const to = nextLoad(item, ist, loads, step);
  if (to === undefined || to === from) return undefined;
  return { exerciseId: item.exerciseId, range: item.range, from, to, direction: to > from ? 'up' : 'down' };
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

/** Mehr Wdh am Stück als bisher (E-267). */
export interface MaxHint {
  readonly exerciseId: string;
  readonly from: number;
  readonly to: number;
  /** Eingetragene Menge und ihre Sätze, bei einseitigen Übungen je Seite einer. */
  readonly total: number;
  readonly sets: number;
}

/** Neue Max-Wdh nach „Max“ nur mit Körpergewicht, je Übung einmal; nur aus eingetragenen Wdh, nie aus der Schätzung. */
export function maxHints(w: Workout, results: readonly ModuleResult[], lib: Lib, corrections: Corrections): MaxHint[] {
  const best = new Map<string, MaxHint>();
  for (const result of results) {
    const m = w.modules[result.moduleIndex];
    if (!m || isEasy(m)) continue;
    for (const e of m.entries) {
      const ex = lib.get(e.exerciseId ?? '');
      if (!ex?.maxReps || !takesMaxReps(ex)) continue;
      const worked = workedOf(m, result, corrections);
      const set = bestMax(m, e, lib, worked);
      const from = best.get(ex.id)?.to ?? ex.maxReps.reps;
      if (!set || set.reps <= from || set.reps > MAX_REPS_LIMIT || doneLoads(m, e, worked).some((l) => signedKg(l.load))) continue;
      best.set(ex.id, { exerciseId: ex.id, from: ex.maxReps.reps, to: set.reps, total: set.total, sets: set.sets });
    }
  }
  return [...best.values()];
}

/** Was Tobi in „Danach“ angenommen hat. */
export interface Accepted {
  readonly offers: readonly Offer[];
  readonly oneRms: readonly E1rmHint[];
  readonly maxReps: readonly MaxHint[];
}

/** Übernimmt Angenommenes: neue Lasten je Bereich, ein höheres 1RM und mehr Max-Wdh mit Datum. */
export function withAccepted(ex: Exercise, { offers, oneRms, maxReps }: Accepted, date: string, bw?: number): Exercise {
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
  const hint = oneRms.find((h) => h.exerciseId === ex.id);
  if (hint) out = withRecord(out, weights ? 'oneRm' : 'bwOneRm', hint.to, date);
  const max = maxReps.find((h) => h.exerciseId === ex.id);
  if (max) out = withRecord(out, 'maxReps', max.to, date);
  return out;
}

/** Eingaben aus „Danach“ und „Bearbeiten“ (E-180), bevor daraus eine geprüfte Bewertung wird. */
export interface ReviewDraft {
  /** Korrigierte Runden je Modul. */
  rounds: Record<string, number>;
  /** Eingetragene Zeit je For Time in ms (E-257). */
  times: Record<string, number>;
  extraReps: Record<string, number>;
  /** Abweichung je Übung im Modul, Schlüssel `adjustKey`. */
  adjust: Record<string, number>;
  /** Gespeicherte Schätzungen je Satz bei Max. */
  guesses: Record<string, number>;
  /** Genutzte Last je Übung im Modul (E-213). */
  loads: Record<string, UsedLoad>;
  /** Angabe eines älteren Eintrags. */
  scale: Review['scale'];
  stars: number | undefined;
  sessionRpe: number | undefined;
  /** Eigene RPE je Warm-up und Cool-down (E-280). */
  easyRpe: Record<string, number>;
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
    times: defined(review?.times ?? {}),
    extraReps: defined(review?.extraReps ?? {}),
    adjust: defined(review?.adjust ?? {}),
    guesses: defined(review?.guesses ?? {}),
    loads: defined(review?.loads ?? {}),
    scale: review?.scale,
    stars: review?.stars,
    sessionRpe: review?.sessionRpe,
    easyRpe: defined(review?.easyRpe ?? {}),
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
  return {
    ...(d.stars === undefined ? {} : { stars: d.stars }),
    // Das echte Gewicht ersetzt die alte Angabe (E-213).
    ...(d.scale && !Object.keys(d.loads).length ? { scale: d.scale } : {}),
    rpe: { ...d.rpe },
    extraReps: Object.fromEntries(Object.entries(d.extraReps).filter(([, v]) => v > 0)),
    ...(Object.keys(d.rounds).length ? { rounds: { ...d.rounds } } : {}),
    ...(Object.keys(d.times).length ? { times: { ...d.times } } : {}),
    ...(Object.keys(d.adjust).length ? { adjust: { ...d.adjust } } : {}),
    ...(Object.keys(d.loads).length ? { loads: { ...d.loads } } : {}),
    ...(Object.keys(guesses).length ? { guesses } : {}),
    ...(d.sessionRpe === undefined ? {} : { sessionRpe: d.sessionRpe }),
    ...(Object.keys(d.easyRpe).length ? { easyRpe: { ...d.easyRpe } } : {}),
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

/** Bewertung aus den Eingaben. Ohne das eine Pflichtfeld gibt es keine: nach dem Timer die Sterne (E-085), nachgetragen die Gesamt-RPE (E-215). */
export function reviewOf(d: ReviewDraft, targets: Review['targets'], fresh: Record<string, number>, logged = false): Review | undefined {
  if ((logged ? d.sessionRpe : d.stars) === undefined) return undefined;
  return {
    ...inputOf(d, fresh),
    ...(targets && Object.keys(targets).length ? { targets: { ...targets } } : {}),
  };
}

/** Eine Übung mit Last, wie sie im Schnappschuss steht. */
export interface LoadRow {
  readonly key: string;
  readonly name: string;
  /** Genutzte Last. */
  readonly load: Load;
  /** Weitere genutzte Lasten in anderen Modulen. */
  readonly also?: readonly Load[];
  readonly range?: string;
}

export interface RatedRow extends LoadRow {
  readonly rpe: number;
  readonly verdict?: Verdict;
}

/** Geplante Einträge zu einem Schlüssel, `all` mit jeder Last dieser Übung. */
export function entriesFor(w: Workout, key: string) {
  const [id, kind, kgText, goal] = key.split('|');
  const all = w.modules.flatMap((m, i) => m.entries.map((entry) => ({ entry, m, i }))).filter((x) => x.entry.exerciseId === id);
  const kg = Number(kgText);
  // „Nur BW“ steht auch ohne Last oder mit am Ort fehlendem Zusatz im Eintrag.
  const loadFits = (l: Load | undefined) =>
    kind === 'bodyweight' ? !signedKg(l) : (l?.kind ?? 'external') === kind && (l?.kg ?? 0) === kg;
  const fits = all.filter(({ entry: x }) => loadFits(x.load) && goal === (x.rpe === undefined ? undefined : `@${x.rpe}`));
  // Bewertet sind die Module außer Warm-up und Cool-down (E-277); nur ältere Einträge haben dort eine RPE.
  const main = fits.filter((x) => !isEasy(x.m));
  return { all, same: main.length ? main : fits, kind, kg };
}

/** Zeile zu einem Schlüssel, nur aus dem Schnappschuss: eine gelöschte oder geänderte Übung verfälscht nichts. */
function rowOf(w: Workout, results: readonly ModuleResult[], key: string, corrections: Corrections): LoadRow | undefined {
  const { all, same, kind, kg } = entriesFor(w, key);
  const first = all[0]?.entry;
  if (!first) return undefined;
  const e = same[0]?.entry;
  const none: Load = kind === 'bodyweight' ? { kind } : {};
  /** Ein Eintrag nur mit Bereich heißt bei Körpergewicht „BW“. */
  const named = (l: Load): Load => (kind === 'bodyweight' && signedKg(l) === undefined ? { ...l, kind } : l);
  const plan: Load = e?.load ? named(e.load) : kg ? { kind: kind as NonNullable<Load['kind']>, kg } : none;
  // Was es wirklich war, je Modul, das dran war (E-213).
  const used = new Map<number, Load>();
  for (const { entry, m, i } of same) {
    const result = results.find((r) => r.moduleIndex === i);
    for (const d of result ? doneLoads(m, entry, workedOf(m, result, corrections)) : []) {
      const load = named(d.load ?? plan);
      if (!used.has(signedKg(load) ?? 0)) used.set(signedKg(load) ?? 0, load);
    }
  }
  const [load = plan, ...also] = used.values();
  // Steigt das Gewicht je Runde, wandert der Bereich mit: Einer allein stimmt dann nicht.
  const range = also.length && same.some((x) => x.entry.ramp) ? undefined : (e ?? first).load?.range;
  return { key, name: first.name, load, ...(also.length ? { also } : {}), ...(range ? { range } : {}) };
}

/** Bewertete Übungen eines Eintrags mit dem Urteil von damals. */
export function ratedRows(w: Workout, results: readonly ModuleResult[], review: Review): RatedRow[] {
  return Object.entries(review.rpe).flatMap(([key, ist]): RatedRow[] => {
    const row = rowOf(w, results, key, review);
    if (!row || ist === undefined) return [];
    const target = review.targets?.[key];
    return [{ ...row, rpe: ist, ...(target === undefined ? {} : { verdict: verdictOf(ist, { key, targetRpe: target }) }) }];
  });
}

/**
 * Übungen, deren RPE sich beim Bearbeiten ändern lässt: die von damals (`targets` nennt alle, auch nicht bewertete).
 * Nur Einträge ohne diese Angabe fragen die heutige Bibliothek; schon Bewertetes bleibt immer dabei (B-099).
 */
export function editRows(
  w: Workout,
  results: readonly ModuleResult[],
  review: Review | undefined,
  lib: Lib,
  bw?: number,
  corrections: Corrections = review ?? {},
): LoadRow[] {
  const known = review?.targets ? Object.keys(review.targets) : rateItems(w, results, lib, bw, corrections).map((it) => it.key);
  return [...new Set([...known, ...Object.keys(review?.rpe ?? {})])].flatMap((key) => rowOf(w, results, key, corrections) ?? []);
}
