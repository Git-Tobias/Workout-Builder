// „Nächstes Mal“ (E-068, E-288): Vorschläge nach der Bewertung, je Übung Menge oder Gewicht, dazu die Runden. Wdh, Runden und von
// Hand eingetragene Gewichte ändern das eigene Workout, Gewichte aus einem Bereich das Arbeitsgewicht. Übernommen wird nur Gewähltes.
import { type Exercise, hasWeights } from '../library/exercise';
import { NUZZO_MEAN } from '../rules/nuzzo';
import { RANGE_REPS } from '../rules/ranges';
import { roundCount, sourceId } from '../timer/dose';
import type { ModuleResult } from '../timer/engine';
import type { Entry, Load, Measure, Module, Workout } from '../timer/model';
import { type Lib, moduleSec, windowWork } from './balance';
import { loadOfExtra } from './body';
import { AMOUNT_STEP } from './edit';
import { maxRepsAt, type Offer, type RateItem, verdictOf } from './review';
import { MAX_ROUNDS } from './schema';
import { signedKg, withUsed } from './used-load';
import { type Corrections, measuredMs, ownMs, workedOf } from './worked';

interface AmountChange {
  readonly measure: Measure;
  readonly from: number;
  readonly to: number;
}
interface AmountStep extends AmountChange {
  readonly kind: 'amount';
  readonly entryIds: readonly string[];
}
interface LoadStep {
  readonly kind: 'load';
  readonly entryIds: readonly string[];
  readonly from: number;
  readonly load: Load;
  /** Gehört dazu: Das neue Gewicht passt nur mit diesen Wdh, also beides oder nichts. */
  readonly amount?: AmountChange;
}
interface RoundsStep {
  readonly kind: 'rounds';
  readonly moduleId: string;
  readonly from: number;
  readonly to: number;
}
/** Änderung am Workout; sie gilt nur, wo noch steht, wovon sie ausging. */
export type Step = AmountStep | LoadStep | RoundsStep;

export interface NextOption {
  /** Neues Gewicht, auch wenn es nur in diesem Workout gilt; `offer` steht dabei, wenn es das Arbeitsgewicht ändert. */
  readonly load?: Load;
  readonly offer?: Offer;
  readonly amount?: AmountStep;
  readonly steps: readonly Step[];
}

/** Rund ein Zehntel mehr oder weniger, mindestens ein Schritt; ab 200 m in Schritten von 50 m. */
export function nextAmount(measure: Measure, value: number, up: boolean): number {
  const step = measure === 'meters' && value >= 200 ? 50 : AMOUNT_STEP[measure];
  const by = Math.max(step, Math.round((value * 0.1) / step) * step);
  return up ? value + by : value - by;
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

const entriesOf = (w: Workout, ids: readonly string[]): Entry[] => w.modules.flatMap((m) => m.entries.filter((e) => ids.includes(e.id)));

/** Die eine feste Menge aller Einträge; bei Max, Schema, Gewicht je Runde oder verschiedenen Mengen keine. */
export function sharedAmount(w: Workout, ids: readonly string[]): { readonly measure: Measure; readonly value: number } | undefined {
  const entries = entriesOf(w, ids);
  const [first] = entries;
  if (first?.dose.mode !== 'fixed') return undefined;
  const { measure } = first;
  const { value } = first.dose;
  const same = entries.every(
    (e) => e.dose.mode === 'fixed' && e.dose.value === value && e.measure === measure && !e.ramp && !e.load?.byRpe,
  );
  return same ? { measure, value } : undefined;
}

interface Context {
  /** Das gemachte Workout. */
  readonly workout: Workout;
  /** Das eigene Original; feste Workouts und Beispiele haben keins und behalten ihre Mengen. */
  readonly own: Workout | undefined;
  readonly lib: Lib;
  /** Übungen, bei denen vom Geplanten etwas fehlt (`shortIds`). */
  readonly short?: ReadonlySet<string>;
}

/** Vorschläge zu einer bewerteten Übung, der beste zuerst. `moved` ist die bewegte Last mit dem angebotenen Gewicht. */
export function nextFor(it: RateItem, ist: number, offer: Offer | undefined, moved: number | undefined, c: Context): NextOption[] {
  const verdict = verdictOf(ist, it);
  const up = verdict === 'light';
  const done = entriesOf(c.workout, it.entryIds);
  // „Nacheinander“ steht im Timer in zwei Zeilen, im Workout in einer.
  const ids = [...new Set(done.map(sourceId))];
  const mine = c.own ? entriesOf(c.own, ids) : [];
  const load = offer && loadOption(it, offer, done, mine, c);

  const now = sharedAmount(c.workout, it.entryIds);
  const change = (to: number): AmountStep[] => {
    if (!now || !c.own || sharedAmount(c.own, ids)?.value !== now.value || mine.length !== ids.length) return [];
    return [{ kind: 'amount', entryIds: ids, measure: now.measure, from: now.value, to }];
  };
  // Mit einem anderen Gewicht als geplant sagt die RPE nur etwas über das Gewicht, mit mehreren (`also`) gar nichts Eindeutiges.
  const asPlanned = it.kg === (it.planned ?? 0);
  if (verdict === 'ok' || !now || !asPlanned || it.also) return load ? [load] : [];

  const { min, max = Number.POSITIVE_INFINITY } = RANGE_REPS[it.range];
  const to = nextAmount(now.measure, now.value, up);
  const missed = up && c.short?.has(it.exerciseId);
  const other = to >= 1 && !missed ? change(to).flatMap((s) => (fits([s], c) ? [{ amount: s, steps: [s] }] : [])) : [];
  if (!load) return other;
  // Über den Bereich hinaus passt das Arbeitsgewicht nicht mehr dazu.
  const amount = now.measure !== 'reps' || (to >= min && to <= max) ? other : [];
  if (now.measure !== 'reps' || moved === undefined || !it.moved) return [...amount, load];

  // Wie schwer wären dieselben Wdh mit dem neuen Gewicht?
  const able = maxRepsAt((pctAt(now.value + 10 - ist) * moved) / it.moved);
  const then = verdictOf(10 - (able - now.value), it);
  if (then === 'ok' || then === verdict) return [load, ...amount];
  if (!up) return [...amount, load];
  // Zum Ziel passende Wdh; liegen sie unter dem Bereich, ist es noch zu früh für das Gewicht (B-277).
  const fit = Math.floor(able - (10 - it.targetRpe));
  const [fewer] = change(Math.min(max, fit));
  // Lassen sich die Wdh hier nicht ändern (festes Workout, Plan nur für den Tag), bleibt das Gewicht der einzige Weg nach oben.
  if (!fewer) return [load];
  if (fit < min) return other;
  const { kind: _, entryIds, ...reps } = fewer;
  const paired = load.steps.map((s) => ({ ...s, amount: reps }));
  const rest = entryIds.filter((id) => !paired.some((s) => s.entryIds.includes(id)));
  return [...amount, { ...load, amount: fewer, steps: [...paired, ...(rest.length ? [{ ...fewer, entryIds: rest }] : [])] }];
}

/** Neues Gewicht: aus dem Bereich das Arbeitsgewicht, von Hand eingetragen im eigenen Workout. */
function loadOption(
  it: RateItem,
  offer: Offer,
  done: readonly Entry[],
  mine: readonly Entry[],
  c: Context,
): (Omit<NextOption, 'steps'> & { readonly steps: readonly LoadStep[] }) | undefined {
  const ex = c.lib.get(it.exerciseId);
  if (!ex) return undefined;
  const byHand = mine.filter((e) => !e.load?.fromRange && plannedKg(ex, e) === offer.from);
  const steps = byHand.map((e): LoadStep => ({ kind: 'load', entryIds: [e.id], from: offer.from, load: loadWith(ex, e.load, offer.to) }));
  const inLibrary = !c.own || done.some((e) => e.load?.fromRange);
  if (!inLibrary && !steps.length) return undefined;
  return { load: loadWith(ex, it.load, offer.to), ...(inLibrary ? { offer } : {}), steps };
}

const plannedKg = (ex: Exercise, e: Entry): number | undefined => signedKg(e.load) ?? (hasWeights(ex) ? undefined : 0);

/** Dieselbe Last mit anderem Gewicht bzw. Zusatz. */
export function loadWith(ex: Exercise, load: Load | undefined, to: number): Load {
  const used = hasWeights(ex) ? { ...(load?.kind ? { kind: load.kind } : {}), kg: to } : loadOfExtra(to);
  return withUsed(load, used) ?? used;
}

/** Mehr passt nur, solange kein Fenster im EMOM dadurch zu voll wird; war es das schon, darf es nicht mehr werden. */
function fits(steps: readonly Step[], { own, lib }: Pick<Context, 'own' | 'lib'>): boolean {
  if (!own) return true;
  const after = applySteps(own, steps);
  return own.modules.every((m, i) => {
    const changed = after.modules[i] as Module;
    const { format } = m;
    if (changed === m || format.kind !== 'everyX') return true;
    // Eine Runde mehr ist wie die davor.
    const before = windowWork(m, lib);
    return windowWork(changed, lib).every((sec, k) => k >= before.length || sec <= Math.max(format.intervalSec, before[k] ?? 0));
  });
}

/** Was davon zusammen geht: Einzeln passt jeder Vorschlag ins Fenster, zwei im selben EMOM vielleicht nicht. Der erste geht vor. */
export function fitting<T extends { readonly steps: readonly Step[] }>(chosen: readonly T[], c: Pick<Context, 'own' | 'lib'>): T[] {
  const kept: T[] = [];
  for (const o of chosen)
    if (
      fits(
        [...kept, o].flatMap((x) => x.steps),
        c,
      )
    )
      kept.push(o);
  return kept;
}

/** Gesamt-RPE, bis zu der eine Runde mehr und ab der eine weniger vorgeschlagen wird. */
export const EASY_SESSION = 6;
export const HARD_SESSION = 9;

export interface NextRounds {
  readonly step: RoundsStep;
  /** Dauer vorher und nachher in s; fehlt, wenn nicht alle Runden gemacht sind. */
  readonly sec?: { readonly from: number; readonly to: number };
}

/**
 * Eine Runde mehr, wenn alle geschafft sind und es leicht war, eine weniger, wenn welche fehlen und es sehr schwer war. Beim AMRAP
 * sind die Runden das Ergebnis; Schema, Stufen und EMOM im Wechsel geben ihre Zahl vor.
 */
export function nextRounds(result: ModuleResult, rpe: number | undefined, done: Corrections, c: Context): NextRounds | undefined {
  const m = c.workout.modules[result.moduleIndex];
  const mine = c.own?.modules.find((x) => x.id === m?.id);
  const all = m && freeRounds(m);
  if (!m || !mine || all === undefined || freeRounds(mine) !== all || rpe === undefined) return undefined;
  const { rounds } = workedOf(m, result, done);
  const step = (to: number): RoundsStep => ({ kind: 'rounds', moduleId: m.id, from: all, to });
  if (rounds < all) return rpe >= HARD_SESSION && all > 2 ? { step: step(all - 1) } : undefined;
  if (rpe > EASY_SESSION || all >= MAX_ROUNDS) return undefined;
  if (m.format.kind !== 'forTime') {
    const after = applySteps({ ...c.workout, modules: [m] }, [step(all + 1)]).modules[0] as Module;
    return { step: step(all + 1), sec: { from: moduleSec(m, c.lib) ?? 0, to: moduleSec(after, c.lib) ?? 0 } };
  }
  const from = (ownMs(m, result, done) ?? measuredMs(result)) / 1000;
  // Die Pausen zwischen den Runden sind fest, nur die Arbeit wächst mit.
  const rest = m.format.roundRestSec ?? 0;
  const to = (Math.max(0, from - (all - 1) * rest) / all) * (all + 1) + all * rest;
  return m.format.capSec && to > m.format.capSec ? undefined : { step: step(all + 1), sec: { from, to } };
}

/** Runden, die sich einzeln ändern lassen; undefined, wenn etwas anderes ihre Zahl vorgibt oder es nur eine gibt. */
function freeRounds(m: Module): number | undefined {
  const f = m.format;
  if (m.role !== 'Hauptteil' || m.schema?.length || !('rounds' in f) || f.rounds < 2) return undefined;
  if ((f.kind === 'intervals' && f.stepSec) || (f.kind === 'everyX' && f.turns)) return undefined;
  // Reihum hat ein Intervall je Übung eine Runde: Eine mehr hieße, dass nur die erste öfter drankommt.
  if (f.kind === 'intervals' && m.entries.length > 1) return undefined;
  return roundCount(m);
}

/** Wendet an, was auch in diesem Workout ins Fenster passt: Ein Plan kann für seinen Tag angepasst sein (E-183). */
export const applyFitting = <W extends Workout>(w: W, steps: readonly Step[], lib: Lib): W =>
  applySteps(
    w,
    fitting(
      steps.map((s) => ({ steps: [s] })),
      { own: w, lib },
    ).flatMap((o) => o.steps),
  );

/** Wendet Gewähltes an. Was inzwischen anders ist, bleibt; ändert sich nichts, kommt dasselbe Workout zurück. */
export function applySteps<W extends Workout>(w: W, steps: readonly Step[]): W {
  const modules = w.modules.map((m) => steps.reduce(stepModule, m));
  return modules.some((m, i) => m !== w.modules[i]) ? { ...w, modules } : w;
}

function stepModule(m: Module, s: Step): Module {
  if (s.kind === 'rounds') {
    // Ein Plan kann für seinen Tag auf „im Wechsel“ oder ein Schema umgestellt sein: Dort geben sie die Runden vor (B-281).
    return m.id === s.moduleId && 'rounds' in m.format && freeRounds(m) === s.from ? { ...m, format: { ...m.format, rounds: s.to } } : m;
  }
  const entries = m.entries.map((e) => (s.entryIds.includes(e.id) ? stepEntry(e, s) : e));
  return entries.some((e, i) => e !== m.entries[i]) ? { ...m, entries } : m;
}

function stepEntry(e: Entry, s: AmountStep | LoadStep): Entry {
  if (s.kind === 'amount') return withAmount(e, s);
  if ((signedKg(e.load) ?? 0) !== s.from || e.load?.fromRange) return e;
  const next = s.amount ? withAmount(e, s.amount) : e;
  return s.amount && next === e ? e : { ...next, load: s.load };
}

function withAmount(e: Entry, { measure, from, to }: AmountChange): Entry {
  const same = e.dose.mode === 'fixed' && e.dose.value === from && e.measure === measure;
  return same ? { ...e, dose: { mode: 'fixed', value: to } } : e;
}
