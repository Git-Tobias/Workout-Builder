// „Nächstes Mal“ (E-068, E-288): Vorschläge nach der Bewertung, je Übung Menge, Tempo oder Gewicht, dazu Runden oder Schema. Alles
// davon ändert das eigene Workout, nur Gewichte aus einem Bereich das Arbeitsgewicht. Übernommen wird nur Gewähltes.
import { type Exercise, hasWeights, kindOf } from '../library/exercise';
import { fromPace, paceStepper, paceUnit, toPace } from '../rules/pace';
import { RANGE_REPS } from '../rules/ranges';
import { sameContent } from '../same';
import { resolveDose, roundCount, sourceId, timerSets } from '../timer/dose';
import { capOwner, type ModuleResult } from '../timer/engine';
import type { Entry, Load, Measure, Module, Target, Workout } from '../timer/model';
import { doneEntries, forTimeSec, type Lib, moduleSec, windowWork } from './balance';
import { loadOfExtra } from './body';
import { AMOUNT_STEP, rampSize, turnsFor } from './edit';
import { type HistoryEntry, shortIds, taskOf } from './history';
import { ableAt, entriesFor, FAR_OFF, type Offer, type RateItem, ratedRows, stagesOff, verdictOf } from './review';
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
interface PaceStep {
  readonly kind: 'pace';
  readonly entryIds: readonly string[];
  /** Fehlt, wenn es kein Ziel-Tempo gab, sondern nur ein gelaufenes. */
  readonly from?: Target;
  readonly to: Target;
}
interface ModuleStep {
  readonly moduleId: string;
  /** So lange dauert das Modul damit; unter ein kürzeres Cap passt es nicht (B-282). */
  readonly sec?: number;
}
interface RoundsStep extends ModuleStep {
  readonly kind: 'rounds';
  readonly from: number;
  readonly to: number;
}
interface SchemaStep extends ModuleStep {
  readonly kind: 'schema';
  readonly from: readonly number[];
  readonly to: readonly number[];
}
/** Änderung am Workout; sie gilt nur, wo noch steht, wovon sie ausging. */
export type Step = AmountStep | LoadStep | PaceStep | RoundsStep | SchemaStep;

export interface NextOption {
  /** Neues Gewicht, auch wenn es nur in diesem Workout gilt; `offer` steht dabei, wenn es das Arbeitsgewicht ändert. */
  readonly load?: Load;
  readonly offer?: Offer;
  readonly amount?: AmountStep;
  readonly pace?: PaceStep;
  readonly steps: readonly Step[];
}

/** Um rund diesen Anteil mehr oder weniger (E-294), mindestens ein Schritt; ab 200 m in Schritten von 50 m. */
export function nextAmount(measure: Measure, value: number, up: boolean, share = 0.1): number {
  const step = measure === 'meters' && value >= 200 ? 50 : AMOUNT_STEP[measure];
  const by = Math.max(step, Math.round((value * share) / step) * step);
  return up ? value + by : value - by;
}

/** Tempo je km, 500 m oder 1000 m: Dort bleibt die Strecke, und das Tempo ändert sich (E-296). */
const isSplit = (kind: Target['kind'] | undefined): boolean => kind !== undefined && paceUnit(kind).kind === 'split';

/** Rund 2 % schneller oder langsamer, weit neben dem Ziel 4 %; je 500 m auf 1 s, sonst auf 5 s gerundet. */
export function nextPace({ kind, per10 }: Target, up: boolean, far = false): Target | undefined {
  const unit = paceUnit(kind);
  const { min, max } = paceStepper(unit, 'meters');
  const now = toPace(unit, per10);
  const step = kind === 'split500' ? 1 : 5;
  const shown = Math.round((now * (1 + (up ? -1 : 1) * (far ? 0.04 : 0.02))) / step) * step;
  return shown < min || shown > max || shown === now ? undefined : { kind, per10: fromPace(unit, shown) };
}

const entriesOf = (w: Workout, ids: readonly string[]): Entry[] => w.modules.flatMap((m) => m.entries.filter((e) => ids.includes(e.id)));

/** Die eine feste Menge aller Einträge; bei Max, Schema, Gewicht je Runde, Haltezeit vom Timer (B-297) oder verschiedenen Mengen keine. */
export function sharedAmount(w: Workout, ids: readonly string[]): { readonly measure: Measure; readonly value: number } | undefined {
  const entries = entriesOf(w, ids);
  const [first] = entries;
  if (first?.dose.mode !== 'fixed' || w.modules.some((m) => m.entries.some((e) => ids.includes(e.id) && timerSets(e, m)))) return undefined;
  const { measure } = first;
  const { value } = first.dose;
  const same = entries.every(
    (e) => e.dose.mode === 'fixed' && e.dose.value === value && e.measure === measure && !e.ramp && !e.load?.byRpe,
  );
  return same ? { measure, value } : undefined;
}

/**
 * Das gelaufene Tempo, wenn der Timer es kennt: Die Übung steht allein in einem For Time, das ganz geschafft ist. Es zählen die
 * Meter aus „Geschafft“ (B-283).
 */
function ranPace(it: RateItem, { workout, lib, results = [], done = {} }: Context): Target | undefined {
  const kind = kindOf(lib.get(it.exerciseId) ?? { tempi: [] }, 'meters');
  const i = workout.modules.findIndex((m) => m.entries.some((e) => it.entryIds.includes(e.id)));
  const m = workout.modules[i];
  const r = results.find((x) => x.moduleIndex === i);
  const [e] = m?.entries ?? [];
  if (!kind || !m || !r || !e || it.entryIds.length > 1 || m.entries.length > 1 || m.format.kind !== 'forTime') return undefined;
  const worked = workedOf(m, r, done);
  if (e.measure !== 'meters' || e.dose.mode !== 'fixed' || e.rpe !== undefined || worked.rounds < m.format.rounds) return undefined;
  const meters = doneEntries(m, lib, worked)[0]?.done ?? 0;
  const sec = (ownMs(m, r, done) ?? measuredMs(r)) / 1000 - (m.format.roundRestSec ?? 0) * (m.format.rounds - 1);
  return sec > 0 && meters > 0 ? { kind, per10: (meters * 10) / sec } : undefined;
}

/** Tempo, von dem aus es weitergeht: das eine Ziel-Tempo aller Einträge, sonst das gelaufene. */
export function paceNow(it: RateItem, c: Context): Target | undefined {
  const targets = entriesOf(c.workout, it.entryIds).map((e) => e.target);
  const [first] = targets;
  if (!first) return targets.some(Boolean) ? undefined : split(ranPace(it, c));
  return targets.every((t) => sameTarget(t, first)) ? split(first) : undefined;
}
const split = (t: Target | undefined): Target | undefined => (isSplit(t?.kind) ? t : undefined);
const sameTarget = (a: Target | undefined, b: Target | undefined): boolean => a?.kind === b?.kind && a?.per10 === b?.per10;

/**
 * Das wievielte Mal hintereinander dasselbe Urteil, heute mitgezählt (E-295). Nur in diesem Workout, mit demselben Gewicht und
 * derselben Aufgabe; ein Mal ohne RPE für die Übung oder nur für den Tag geändert (E-298) sagt nichts, „passt“ ist keine Reihe (B-285). `past`: neueste zuerst.
 */
export function timesInRow(it: RateItem, ist: number, w: Workout, past: readonly HistoryEntry[], lib: Lib): number {
  const verdict = verdictOf(ist, it);
  if (verdict === 'ok') return 1;
  // Je Mal alle Einträge der Zeile: Damals kann die Übung öfter dagestanden haben (B-291).
  // Ein AMRAP in der Restzeit hängt auch am Modul davor, mit dem er das Cap teilt.
  const task = (x: Workout) =>
    entriesFor(x, it.key).same.map(({ m, i, entry }) => {
      const owner = x.modules[capOwner(x, i) ?? -1];
      return [taskOf({ ...m, entries: [entry] }), turnsFor(entry, m), owner && taskOf(owner), entry.target, entry.load?.count ?? 1];
    });
  let times = 1;
  for (const { workoutId, workout, results, review } of past) {
    if (workoutId !== w.id || !review || workout.today) continue;
    if (review.rpe[it.key] === undefined) {
      // War damals ein anderes Gewicht geplant, steht die RPE unter dessen Schlüssel (B-284).
      const planned = review.targets?.[it.key] !== undefined;
      if (!planned && Object.keys(review.rpe).some((key) => key.startsWith(`${it.exerciseId}|`))) break;
      continue;
    }
    const row = ratedRows(workout, results, review).find((r) => r.key === it.key);
    if (row?.verdict !== verdict || row.also || (signedKg(row.load) ?? 0) !== it.kg || !sameContent(task(workout), task(w))) break;
    // Leicht, aber weniger gemacht als geplant, ist nicht dasselbe wie leicht (B-288).
    if (verdict === 'light' && shortIds(workout, results, review, lib).has(it.exerciseId)) break;
    times++;
  }
  return times;
}

interface Context {
  /** Das gemachte Workout. */
  readonly workout: Workout;
  /** Das eigene Original; feste Workouts und Beispiele haben keins und behalten ihre Mengen. */
  readonly own: Workout | undefined;
  readonly lib: Lib;
  /** Übungen, bei denen vom Geplanten etwas fehlt (`shortIds`). */
  readonly short?: ReadonlySet<string>;
  /** Für das gelaufene Tempo. */
  readonly results?: readonly ModuleResult[];
  readonly done?: Corrections;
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

  const far = stagesOff(ist, it) >= FAR_OFF;
  const missed = up && c.short?.has(it.exerciseId);
  // Mit einem anderen Gewicht als geplant sagt die RPE nur etwas über das Gewicht, mit mehreren (`also`) gar nichts Eindeutiges.
  if (verdict === 'ok' || it.kg !== (it.planned ?? 0) || it.also) return load ? [load] : [];

  const ex = c.lib.get(it.exerciseId);
  const target = done[0]?.target;
  const now = sharedAmount(c.workout, it.entryIds);
  // Kalorien mit fester Menge wachsen in der Menge, auch mit Ziel-Tempo (B-289).
  if ((isSplit(target?.kind) && now?.measure !== 'calories') || (done[0]?.measure === 'meters' && ex && isSplit(kindOf(ex, 'meters')))) {
    const from = paceNow(it, c);
    const to = !missed && from && nextPace(from, up, far);
    const same = mine.length === ids.length && mine.every((e) => sameTarget(e.target, target) && e.rpe === undefined);
    const pace: PaceStep | undefined = to && same ? { kind: 'pace', entryIds: ids, ...(target ? { from: target } : {}), to } : undefined;
    return [...(pace && fits([pace], c) ? [{ pace, steps: [pace] }] : []), ...(load ? [load] : [])];
  }

  const change = (to: number): AmountStep[] => {
    if (!now || !c.own || sharedAmount(c.own, ids)?.value !== now.value || mine.length !== ids.length) return [];
    return [{ kind: 'amount', entryIds: ids, measure: now.measure, from: now.value, to }];
  };
  if (!now) return load ? [load] : [];

  const { min, max = Number.POSITIVE_INFINITY } = RANGE_REPS[it.range];
  const to = nextAmount(now.measure, now.value, up, far ? 0.2 : 0.1);
  const other = to >= 1 && !missed ? change(to).flatMap((s) => (fits([s], c) ? [{ amount: s, steps: [s] }] : [])) : [];
  if (!load || !offer) return other;
  // Wie sich m, s und cal mit mehr Gewicht anfühlen, weiß die Tabelle nicht: Die kleinere Änderung geht vor.
  if (now.measure !== 'reps') {
    const byLoad = Math.abs(offer.to - offer.from) / (it.moved || Math.abs(offer.from) || 1);
    return byLoad < Math.abs(to - now.value) / now.value ? [load, ...other] : [...other, load];
  }
  // Über den Bereich hinaus passt das Arbeitsgewicht nicht mehr dazu.
  const amount = to >= min && to <= max ? other : [];
  if (moved === undefined || !it.moved) return [...amount, load];

  // Wie schwer wären dieselben Wdh mit dem neuen Gewicht?
  const able = ableAt(now.value, ist, moved / it.moved);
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
  return own.modules.every((m, i) => fitsWindow(m, after.modules[i] as Module, lib));
}

/** Passt das geänderte Modul noch ins Fenster seines EMOM? */
export function fitsWindow(m: Module, changed: Module, lib: Lib): boolean {
  const { format } = m;
  if (changed === m || format.kind !== 'everyX') return true;
  // Eine Runde mehr ist wie die davor.
  const before = windowWork(m, lib);
  return windowWork(changed, lib).every((sec, k) => k >= before.length || sec <= Math.max(format.intervalSec, before[k] ?? 0));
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
  readonly step: RoundsStep | SchemaStep;
  /** Dauer vorher und nachher in s; fehlt, wenn nicht alle Runden gemacht sind. */
  readonly sec?: { readonly from: number; readonly to: number };
}

/** Alle Stufen um gleich viel größer oder kleiner, damit die Form bleibt (E-296): 21-15-9 → 24-18-12. */
export function nextSchema(schema: readonly number[], up: boolean): number[] | undefined {
  const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
  const whole = schema.every(Number.isInteger) ? schema.reduce(gcd) : 1;
  const most = schema.reduce((a, b) => a + b, 0) / schema.length / 4;
  let by = whole;
  while (by > 1 && (by > most || whole % by)) by--;
  const to = schema.map((x) => (up ? x + by : x - by));
  return Math.min(...to) >= 1 ? to : undefined;
}

/** Mit anderem Schema, wenn sich dadurch eine Menge ändert: Dafür muss ihm eine Übung folgen, und gerundet wird auch (B-297). */
export function withSchema(m: Module, schema: readonly number[]): Module {
  const doses = (x: Module) =>
    x.entries.map((e) => Array.from({ length: rampSize(e, x) ?? 0 }, (_, i) => resolveDose(e, x, i + 1).value ?? null));
  const next = { ...m, schema };
  return sameContent(doses(m), doses(next)) ? m : next;
}

/**
 * Eine Runde mehr, wenn alle geschafft sind und es leicht war, eine weniger, wenn welche fehlen und es sehr schwer war; mit Schema
 * wachsen die Stufen (E-296). Beim AMRAP sind die Runden das Ergebnis; Stufen und EMOM im Wechsel geben ihre Zahl vor.
 */
export function nextRounds(result: ModuleResult, rpe: number | undefined, done: Corrections, c: Context): NextRounds | undefined {
  const m = c.workout.modules[result.moduleIndex];
  const mine = c.own?.modules.find((x) => x.id === m?.id);
  const all = m && freeRounds(m);
  if (!m || !mine || all === undefined || rpe === undefined) return undefined;
  if (freeRounds(mine) !== all || !sameContent(mine.schema, m.schema)) return undefined;
  const { rounds } = workedOf(m, result, done);
  const step = (up: boolean): NextRounds['step'] | undefined => {
    if (!m.schema?.length) return { kind: 'rounds', moduleId: m.id, from: all, to: up ? all + 1 : all - 1 };
    const to = nextSchema(m.schema, up);
    return to && withSchema(m, to) !== m ? { kind: 'schema', moduleId: m.id, from: m.schema, to } : undefined;
  };
  if (rounds < all) {
    const less = rpe >= HARD_SESSION && (m.schema?.length || all > 2) ? step(false) : undefined;
    return less && { step: less };
  }
  const more = rpe > EASY_SESSION || all >= MAX_ROUNDS ? undefined : step(true);
  if (!more) return undefined;
  const after = applySteps({ ...c.workout, modules: [m] }, [more]).modules[0] as Module;
  if (m.format.kind !== 'forTime') return { step: more, sec: { from: moduleSec(m, c.lib) ?? 0, to: moduleSec(after, c.lib) ?? 0 } };
  // Ohne das Cap geschätzt, sonst wären beide gleich lang (B-286).
  const [before, then] = [forTimeSec(m, c.lib), forTimeSec(after, c.lib)];
  const from = (ownMs(m, result, done) ?? measuredMs(result)) / 1000;
  // Die Pausen zwischen den Runden sind fest, nur die Arbeit wächst mit.
  const rest = m.format.roundRestSec ?? 0;
  const pauses = (all - 1) * rest;
  const work = Math.max(0, from - pauses);
  const to = more.kind === 'rounds' ? (work / all) * (all + 1) + all * rest : (work * (then - pauses)) / (before - pauses || 1) + pauses;
  const timed = { ...more, sec: to };
  return underCap(m, timed) && underCap(mine, timed) ? { step: timed, sec: { from, to } } : undefined;
}

const underCap = ({ format: f }: Module, { sec = 0 }: ModuleStep): boolean => f.kind !== 'forTime' || !f.capSec || sec <= f.capSec;

/** Runden, die sich einzeln ändern lassen; undefined, wenn etwas anderes ihre Zahl vorgibt oder es nur eine gibt. */
function freeRounds(m: Module): number | undefined {
  const f = m.format;
  if (m.role !== 'Hauptteil' || !('rounds' in f) || f.rounds < 2 || (m.schema?.length && f.kind !== 'forTime')) return undefined;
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
  if ((s.kind === 'rounds' || s.kind === 'schema') && !underCap(m, s)) return m;
  if (s.kind === 'rounds') {
    // Ein Plan kann für seinen Tag auf „im Wechsel“ oder ein Schema umgestellt sein: Dort geben sie die Runden vor (B-281).
    return m.id === s.moduleId && 'rounds' in m.format && !m.schema?.length && freeRounds(m) === s.from
      ? { ...m, format: { ...m.format, rounds: s.to } }
      : m;
  }
  if (s.kind === 'schema') return m.id === s.moduleId && freeRounds(m) && sameContent(m.schema, s.from) ? { ...m, schema: s.to } : m;
  const entries = m.entries.map((e) => (s.entryIds.includes(e.id) ? stepEntry(e, s) : e));
  return entries.some((e, i) => e !== m.entries[i]) ? { ...m, entries } : m;
}

function stepEntry(e: Entry, s: AmountStep | LoadStep | PaceStep): Entry {
  if (s.kind === 'amount') return withAmount(e, s);
  if (s.kind === 'pace') return sameTarget(e.target, s.from) && e.rpe === undefined ? { ...e, target: s.to } : e;
  if ((signedKg(e.load) ?? 0) !== s.from || e.load?.fromRange) return e;
  const next = s.amount ? withAmount(e, s.amount) : e;
  return s.amount && next === e ? e : { ...next, load: s.load };
}

function withAmount(e: Entry, { measure, from, to }: AmountChange): Entry {
  const same = e.dose.mode === 'fixed' && e.dose.value === from && e.measure === measure;
  return same ? { ...e, dose: { mode: 'fixed', value: to } } : e;
}
