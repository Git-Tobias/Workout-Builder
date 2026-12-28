// „Heute leichter oder schwerer“ (E-298): eine Fassung des ganzen Workouts nur für einen Start; das Original bleibt.
import { type Exercise, hasWeights } from '../library/exercise';
import { sameContent } from '../same';
import { splitEntries, takesTurns, timerSets } from '../timer/dose';
import type { Entry, Load, Module, Workout } from '../timer/model';
import { forTimeSec, type Lib } from './balance';
import { isEasy, turnsFor } from './edit';
import { applyFitting, fitsWindow, loadWith, nextAmount, nextSchema, type Step, withSchema } from './next';
import { loadsBeyond, stepOf } from './review';
import { MAX_ROUNDS } from './schema';
import { signedKg } from './used-load';

/** Runden bzw. Zeit, Menge je Übung oder Gewicht. */
export const LEVERS = ['length', 'amount', 'load'] as const;
export type Lever = (typeof LEVERS)[number];

/** Ab so vielen Tagen ohne Workout empfehlen CSCCa und NSCA in der ersten Woche höchstens die Hälfte. */
export const REST_DAYS = 14;

interface Context {
  readonly lib: Lib;
  /** Gewichte am Ort; undefined ohne Ort. */
  readonly loadsFor: (ex: Exercise, load: Load) => readonly number[] | undefined;
  /** Nach langer Pause reicht die Hälfte. */
  readonly rested?: boolean;
}

/** Das Workout leichter oder schwerer; undefined, wenn sich auf diesem Weg nichts ändert. */
export function varied<W extends Workout>(w: W, lever: Lever, up: boolean, c: Context): W | undefined {
  const change = { length: resized, amount: refilled, load: reloaded }[lever];
  const modules = w.modules.map((m, i) => {
    // Vor einem AMRAP in der Restzeit würden weniger Runden nur ihn länger machen.
    if (isEasy(m) || (lever === 'length' && w.modules[i + 1]?.format.kind === 'amrapUntilCap')) return m;
    const changed = change(m, up, c);
    // Reihum mit weniger Runden als Übungen kommt eine nie dran (B-299).
    const next = { ...changed, entries: changed.entries.map((e, k) => (turnsFor(e, m) === 0 ? (m.entries[k] as Entry) : e)) };
    const { format: f } = next;
    return up && f.kind === 'forTime' && f.capSec && forTimeSec(next, c.lib) > f.capSec ? m : next;
  });
  return sameContent(modules, w.modules) ? undefined : { ...w, modules, today: up ? 'heavier' : 'lighter' };
}

/** Um diesen Anteil wird es mehr oder weniger. */
const shareOf = (up: boolean, { rested }: Context) => (up ? 0.1 : rested ? 0.5 : 0.2);

/** Weniger bzw. mehr Runden oder Minuten; reihum in ganzen Durchgängen, damit jede Übung gleich oft drankommt. */
function resized(m: Module, up: boolean, c: Context): Module {
  const f = m.format;
  const next = (n: number, unit: number, min: number, max: number) => {
    const by = Math.max(1, Math.round((n * shareOf(up, c)) / unit)) * unit;
    return n < min ? n : Math.min(max, Math.max(min, up ? n + by : n - by));
  };
  if (f.kind === 'amrap') return { ...m, format: { ...f, durationSec: next(f.durationSec, 60, 60, Number.POSITIVE_INFINITY) } };
  // Ein Schema und Stufen je Intervall geben ihre Zahl vor.
  if (!('rounds' in f) || m.schema?.length || (f.kind === 'intervals' && f.stepSec)) return m;
  const turn = takesTurns(m) ? Math.max(1, splitEntries(m).length) : 1;
  return { ...m, format: { ...f, rounds: next(f.rounds, turn, Math.max(2, turn), MAX_ROUNDS) } };
}

/** Feste Mengen und das Schema; im AMRAP hieße weniger je Übung nur mehr Runden. */
function refilled(m: Module, up: boolean, c: Context): Module {
  if (m.format.kind === 'amrap' || m.format.kind === 'amrapUntilCap') return m;
  const steps = m.entries.flatMap((e): Step[] => {
    const { id, measure, dose, load } = e;
    // „Nach RPE“ hieße weniger Wdh mehr Gewicht.
    if (dose.mode !== 'fixed' || load?.byRpe || timerSets(e, m)) return [];
    const to = nextAmount(measure, dose.value, up, shareOf(up, c));
    return to >= 1 ? [{ kind: 'amount', entryIds: [id], measure, from: dose.value, to }] : [];
  });
  // Zuerst das Schema, dann nur die festen Mengen, die daneben noch ins Fenster passen (B-294).
  const [next = m] = applyFitting({ id: '', name: '', modules: [rescaled(m, up, c)] }, steps, c.lib).modules;
  return next;
}

function rescaled(m: Module, up: boolean, c: Context): Module {
  // Folgt „Nach RPE“ dem Schema, bleibt auch das Schema (B-295).
  if (!m.schema || m.entries.some((e) => e.load?.byRpe && e.dose.mode === 'schema')) return m;
  const schema = c.rested && !up ? m.schema.map((x) => Math.max(1, Math.round(x / 2))) : nextSchema(m.schema, up);
  const next = schema ? withSchema(m, schema) : m;
  return fitsWindow(m, next, c.lib) ? next : m;
}

/**
 * Jedes Gewicht rund ein Zehntel leichter bzw. ein Zwanzigstel schwerer, so nah es am Ort geht. Ein Zusatz ist im Vergleich zum
 * Körper klein und wird deshalb rund halb so schwer bzw. ein Viertel schwerer. Mehr als ein Drittel schwerer geht es nie (15 → 22,5 kg).
 */
function reloaded(m: Module, up: boolean, c: Context): Module {
  const entry = (e: Entry): Entry => {
    const ex = c.lib.get(e.exerciseId ?? '');
    const kg = signedKg(e.load);
    if (!ex || !kg || !e.load || e.load.byRpe) return e;
    const by = Math.abs(kg) * (up ? 0.05 : 0.1) * (hasWeights(ex) ? 1 : 5);
    const [to] = loadsBeyond(kg, up ? 1 : -1, by * 2, c.loadsFor(ex, e.load), stepOf(ex)).sort(
      (a, b) => Math.abs(Math.abs(a - kg) - by) - Math.abs(Math.abs(b - kg) - by),
    );
    return to === undefined || (up && hasWeights(ex) && to > (kg * 4) / 3 + 1e-6) ? e : { ...e, load: loadWith(ex, e.load, to) };
  };
  return { ...m, entries: m.entries.map(entry) };
}
