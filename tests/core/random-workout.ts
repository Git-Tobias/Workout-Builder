// Zufällige, aber wiederholbare Workouts mit allem, was sich im Editor einstellen lässt (P-07). Neue Felder, Timer und Lasten
// hier ergänzen, dann prüfen sie die Tests für Editor, Timer, Zählung und Vorschläge mit.
import { builtinGear, ownGear } from '../../src/core/equipment/catalog';
import { extraKind, extraLoad, extrasAt } from '../../src/core/equipment/extra';
import type { Gear, Location } from '../../src/core/equipment/location';
import {
  type Exercise,
  extrasOf,
  hasRanges,
  hasWeights,
  isUnilateral,
  measureOfKind,
  measuresOf,
  targetKindsOf,
} from '../../src/core/library/exercise';
import { START_EXERCISES } from '../../src/core/library/start-exercises';
import { RANGES } from '../../src/core/rules/ranges';
import { tempoAt } from '../../src/core/rules/tempo';
import { allowsInsert, splitSides } from '../../src/core/timer/dose';
import { buildPlan, replay, type TimerEvent } from '../../src/core/timer/engine';
import { type DoseSpec, type Entry, type Module, TARGET_RPES, type Workout } from '../../src/core/timer/model';
import { keepRange } from '../../src/core/workout/body';
import {
  asInsert,
  canStepWork,
  entryFrom,
  entryLoad,
  FORMAT_KINDS,
  loadAt,
  moveEntry,
  newModule,
  newWorkout,
  ROLES,
  rpeKg,
  rpeLoad,
  targetKg,
  withFormat,
  withInsertLast,
  withRpe,
  withSchema,
  withSteps,
  withWorkStep,
} from '../../src/core/workout/edit';
import { type HistoryEntry, recordOf } from '../../src/core/workout/history';
import type { StoredWorkout } from '../../src/core/workout/schema';
import { workoutToText } from '../../src/core/workout/text';
import { random } from './random';

export const BODYWEIGHT = 80;
export const label = () => undefined;

export function workoutMaker(seed: number) {
  const rnd = random(seed);
  const int = (from: number, to: number) => from + Math.floor(rnd() * (to - from + 1));
  const chance = (p: number) => rnd() < p;
  const pick = <T>(list: readonly T[]): T => list[int(0, list.length - 1)] as T;
  let ids = 0;
  const newId = () => `i${ids++}`;

  /** Übungen mit allgemeinen Lasten (E-007): mal je Bereich, mal nur teilweise, mal gar nicht eingetragen. */
  const EXERCISES: readonly Exercise[] = START_EXERCISES.map((ex): Exercise => {
    if (!hasRanges(ex) || chance(0.3)) return ex;
    const oneRm = { kg: hasWeights(ex) ? int(4, 80) * 2.5 : BODYWEIGHT + int(-8, 20) * 2.5, date: '2026-01-01' };
    const max = chance(0.6) ? (hasWeights(ex) ? { oneRm } : { bwOneRm: oneRm }) : {};
    const chosen = RANGES.filter(() => chance(0.8));
    const kg = (r: (typeof RANGES)[number]) => (hasWeights(ex) ? 0 : BODYWEIGHT) + (4 - RANGES.indexOf(r)) * pick([2.5, 4, 5]);
    const values = Object.fromEntries(chosen.map((r) => [r, kg(r)]));
    return hasWeights(ex) ? { ...ex, ...max, weights: values } : { ...ex, ...max, bwTotals: values };
  });
  const lib = new Map(EXERCISES.map((e) => [e.id, e]));

  const items = (...list: number[]) => list.map((kg) => ({ kg, count: int(1, 4) }));
  const filled = (g: Gear): Gear => {
    const l = g.load;
    if (l.kind === 'fixed') return { ...g, load: { ...l, items: items(4, 6, 8, 12, 16, 20, 24) } };
    if (l.kind === 'bands') return { ...g, load: { ...l, items: items(5, 15, 25) } };
    if (l.kind === 'plates' || l.kind === 'stack') return { ...g, load: { ...l, own: items(1.25, 2.5, 5, 10, 20) } };
    return g;
  };
  const place = (id: string, gear: readonly Gear[]): Location => ({ id, name: id, sets: [], gear: gear.map(filled), rules: [], v: 3 });
  const PLACES: readonly Location[] = [
    place('gym', [
      ...(['kettlebell', 'dumbbell', 'barbell', 'pullupBar', 'wallBall', 'vest', 'dipBelt', 'band'] as const).map(builtinGear),
      ownGear('own-vest', 'Alte Weste', 'vest', [], 'fixed', ['vest']),
    ]),
    place('garage', [...(['kettlebell', 'dumbbell'] as const).map(builtinGear), { ...builtinGear('backpack'), rounding: 'up' }]),
    place('leer', []),
  ];

  function randomDose(e: Entry, m: Module): DoseSpec {
    const fixed = { mode: 'fixed', value: e.measure === 'reps' ? int(1, 60) : int(1, 40) * 5 } as const;
    if (m.schema?.length && chance(0.5)) return { mode: 'schema', factor: pick([0.5, 1, 1.5, 2]) };
    return chance(0.2) ? { mode: 'max' } : fixed;
  }

  /** Last wie im Blatt „Übung“: Bereich gewählt, Gewicht eingetippt, Zusatz oder keine. */
  function randomLoad(e: Entry, ex: Exercise, loc: Location | undefined): Entry {
    const { load: _, ...rest } = e;
    if (!hasRanges(ex) && !extrasOf(ex).length) return e;
    const range = pick(['Heavy', 'Moderate', 'Light', 'Volume'] as const);
    const chosen = hasRanges(ex) ? entryLoad(ex, range, loc, BODYWEIGHT) : undefined;
    if (chance(0.3)) return chosen ? { ...e, load: chosen } : rest;
    const base = chance(0.5) ? chosen : e.load;
    if (hasWeights(ex)) return { ...e, load: keepRange(loadAt(ex, loc, base ?? {}, int(1, 60) / 2), base) };
    const types = loc ? extrasAt(loc, extrasOf(ex)).map((s) => s.type) : extrasOf(ex);
    if (!types.length) return e;
    const type = pick(types);
    const kg = targetKg(base?.kind === extraKind(type) ? base : undefined);
    const gearId = loc?.id === 'gym' && type === 'vest' && chance(0.5) ? 'own-vest' : undefined;
    const range_ = base?.range ? { range: base.range } : {};
    return { ...e, load: keepRange({ ...range_, ...extraLoad(loc, type, kg, gearId) }, base) };
  }

  function randomEntry(m: Module, loc: Location | undefined): Entry {
    const ex = pick(EXERCISES);
    let e = entryFrom(ex, newId(), m, loc, label, BODYWEIGHT);
    if (chance(0.3)) e = { ...e, measure: pick(measuresOf(ex)) };
    if (chance(0.5) || (e.dose.mode === 'schema' && !m.schema)) e = { ...e, dose: randomDose(e, m) };
    if (chance(0.5)) e = randomLoad(e, ex, loc);
    if (chance(0.3)) {
      const kind = pick(targetKindsOf(ex, undefined));
      if (kind) e = { ...e, target: { kind, per10: tempoAt(ex, measureOfKind(kind), 'light') } };
    }
    if (chance(0.4)) e = withRpe(e, pick(TARGET_RPES), ex, m, loc, BODYWEIGHT);
    if (hasRanges(ex) && rpeKg(ex, e, m) !== undefined && chance(0.4)) e = { ...e, load: rpeLoad(ex, e, m, loc, BODYWEIGHT) };
    if (chance(0.25)) e = { ...e, ramp: { by: pick([-10, -4, -2.5, 1, 2.5, 4, 10]), steps: [] } };
    if (chance(0.2)) e = { ...e, note: pick(['sauber bleiben', 'heute 10 % leichter', '3 Atemzüge, dann weiter']) };
    if (!isUnilateral(ex) || chance(0.5)) return e;
    const { sides: _, ...both } = e;
    return chance(0.3) ? both : { ...e, sides: pick(['alternating', 'sequential', 'perRound'] as const) };
  }

  function randomModule(before: Module | undefined, loc: Location | undefined): Module {
    const sharesCap = before?.format.kind === 'forTime' && before.format.capSec;
    const kind = pick(FORMAT_KINDS.filter((k) => k !== 'amrapUntilCap' || sharesCap));
    let m = withFormat(newModule(newId(), pick(ROLES)), kind);
    if (kind === 'forTime')
      m = {
        ...m,
        format: {
          kind,
          rounds: int(1, 8),
          ...(chance(0.4) ? { capSec: int(1, 40) * 60 } : {}),
          ...(chance(0.3) ? { roundRestSec: int(1, 12) * 5 } : {}),
        },
      };
    if (kind === 'amrap') m = { ...m, format: { kind, durationSec: int(1, 80) * 30 } };
    if (kind === 'everyX')
      m = { ...m, format: { kind, intervalSec: int(1, 16) * 15, rounds: int(1, 15), ...(chance(0.4) ? { turns: true } : {}) } };
    if (kind === 'intervals') {
      const f = { kind, workSec: int(1, 12) * 5, restSec: int(0, 12) * 5, rounds: int(1, 12), skipLastRest: chance(0.5) } as const;
      const by = pick([-1, 0, 0, 1] as const);
      m = { ...m, format: by && canStepWork(f, by) ? withWorkStep(m, f, by) : f };
    }
    if (kind === 'rest') return m;
    if (kind !== 'intervals' && chance(0.3)) m = withSchema(m, pick([[21, 15, 9], [1, 2, 3, 4, 5], [10, 20], [5], [40, 30, 20, 10]]));
    if (chance(0.2)) m = { ...m, title: 'Eigener Titel' };
    for (let i = int(kind === 'forTime' ? 1 : 0, 4); i > 0; i--) m = { ...m, entries: [...m.entries, randomEntry(m, loc)] };
    if (allowsInsert(kind) && chance(0.25)) m = { ...m, entries: [...m.entries, asInsert(randomEntry(m, loc), m, int(1, 12) * 30)] };
    return m;
  }

  function randomWorkout(): StoredWorkout {
    const loc = chance(0.5) ? pick(PLACES) : undefined;
    let w: StoredWorkout = { ...newWorkout('w', 'x', 0), name: 'Zufall', modules: [], ...(loc ? { place: loc.id } : {}) };
    for (let i = int(1, 4); i > 0; i--) {
      const m = randomModule(w.modules.at(-1), loc);
      const transition = pick([
        { kind: 'direct' },
        { kind: 'direct' },
        { kind: 'rest', sec: int(1, 12) * 5 },
        { kind: 'countdown', sec: 10 },
      ] as const);
      w = { ...w, modules: [...w.modules, { ...m, transition }] };
    }
    // Danach noch umbauen: Timer wechseln, Schema setzen oder nehmen, Übung verschieben.
    const change = pick(w.modules);
    if (chance(0.2))
      w = { ...w, modules: w.modules.map((m) => (m === change ? withFormat(m, pick(['forTime', 'amrap', 'intervals', 'everyX'])) : m)) };
    if (chance(0.2))
      w = { ...w, modules: w.modules.map((m) => (m.format.kind === 'forTime' ? withSchema(m, chance(0.5) ? undefined : [12, 9, 6]) : m)) };
    const from = pick(w.modules);
    const e = from.entries[0];
    if (e && chance(0.3)) w = moveEntry(w, from.id, e.id, { moduleId: pick(w.modules).id, index: 0 });
    // Wie im Editor nach jeder Änderung: Der Einschub steht am Ende (E-264), die Gewichte je Runde folgen Timer und Schema (E-262).
    w = { ...w, modules: w.modules.map(withInsertLast) };
    const steps = (m: Module) => m.entries.map((x) => withSteps(x, m, lib.get(x.exerciseId ?? ''), loc, label, BODYWEIGHT));
    return { ...w, modules: w.modules.map((m) => ({ ...m, entries: steps(m) })) };
  }

  /** Einmal durch den Timer, mit Tipps auf „Runde“, Überspringen und vorzeitigem Ende. */
  function played(w: Workout, id = 'h', date = '2026-12-24'): HistoryEntry {
    const timed = splitSides(w);
    const plan = buildPlan(timed, 0);
    const events: TimerEvent[] = [{ type: 'start', at: 0 }];
    let now = 0;
    let view = replay(timed, plan, events, now);
    for (let step = 0; view.status !== 'done'; step++) {
      now += view.segment?.kind === 'work' ? int(5, 90) * 1000 : 5000;
      if (view.segment?.kind === 'work' && chance(0.7)) events.push({ type: 'round', at: now });
      if (step > 300 || chance(0.004)) events.push({ type: chance(0.7) ? 'skip' : 'finish', at: now });
      view = replay(timed, plan, events, now);
      if (step >= 400) throw new Error(`Der Timer endet nicht: ${workoutToText(w)}`);
    }
    const record = recordOf(timed, view, id, 1, date);
    if (!record) throw new Error('kein Ergebnis');
    return record;
  }

  return { int, chance, pick, newId, EXERCISES, lib, PLACES, randomWorkout, played };
}
