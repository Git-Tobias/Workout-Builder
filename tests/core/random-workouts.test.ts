import { describe, expect, it } from 'vitest';
import { patternCounter } from '../../src/core/calendar/week';
import { builtinGear, ownGear } from '../../src/core/equipment/catalog';
import { extraKind, extraLoad, extrasAt } from '../../src/core/equipment/extra';
import type { Gear, Location } from '../../src/core/equipment/location';
import {
  type Exercise,
  extrasOf,
  familyOf,
  followsBody,
  hasRanges,
  hasWeights,
  isUnilateral,
  measureOfKind,
  measuresOf,
  oneRmOf,
  targetKindsOf,
} from '../../src/core/library/exercise';
import { START_EXERCISES } from '../../src/core/library/start-exercises';
import { MAX_REPS, NUZZO_MEAN } from '../../src/core/rules/nuzzo';
import { RANGES } from '../../src/core/rules/ranges';
import { tempoAt } from '../../src/core/rules/tempo';
import { roundCount, splitSides } from '../../src/core/timer/dose';
import { buildPlan, replay, type TimerEvent } from '../../src/core/timer/engine';
import { type DoseSpec, type Entry, type Load, type Module, TARGET_RPES } from '../../src/core/timer/model';
import { balance, doneEntries, moduleSecAt, workoutSec } from '../../src/core/workout/balance';
import { bodyKg, keepRange, loadOfExtra } from '../../src/core/workout/body';
import {
  atPlace,
  entryFrom,
  entryLoad,
  FORMAT_KINDS,
  isOpenRpe,
  loadAt,
  mapEntry,
  moveEntry,
  newModule,
  newWorkout,
  problems,
  ROLES,
  rpeKg,
  rpeLoad,
  targetKg,
  typicalReps,
  withFormat,
  withRpe,
  withSchema,
} from '../../src/core/workout/edit';
import { exerciseHistory } from '../../src/core/workout/exercise-history';
import { type HistoryEntry, parseHistoryEntry, recordOf, workedIn } from '../../src/core/workout/history';
import { adjustKey, offerFor, type Review, ratedRows, rateItems, verdictOf } from '../../src/core/workout/review';
import { parseStoredWorkout, type StoredWorkout } from '../../src/core/workout/schema';
import { parseWorkoutText, workoutToText } from '../../src/core/workout/text';
import { kgLabels } from '../../src/i18n/de';
import { random } from './random';

// Zufällige, aber wiederholbare Workouts mit allem, was sich im Editor einstellen lässt, gegen Regeln, die immer gelten
// (Prüfregel P-07): speichern, als Text und zurück, an andere Orte und zurück, durchführen, zählen.
// Gründlicher von Hand: RANDOM_WORKOUTS=20000 npx vitest run tests/core/random-workouts.test.ts
const RUNS = Number(process.env.RANDOM_WORKOUTS ?? 400);
const BODYWEIGHT = 80;

const rnd = random(20_261_224);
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
const label = () => undefined;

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
  if (kind === 'everyX') m = { ...m, format: { kind, intervalSec: int(1, 16) * 15, rounds: int(1, 15) } };
  if (kind === 'intervals')
    m = { ...m, format: { kind, workSec: int(1, 12) * 5, restSec: int(0, 12) * 5, rounds: int(1, 12), skipLastRest: chance(0.5) } };
  if (kind === 'rest') return m;
  if (kind !== 'intervals' && chance(0.3)) m = withSchema(m, pick([[21, 15, 9], [1, 2, 3, 4, 5], [10, 20], [5], [40, 30, 20, 10]]));
  if (chance(0.2)) m = { ...m, title: 'Eigener Titel' };
  for (let i = int(kind === 'forTime' ? 1 : 0, 4); i > 0; i--) m = { ...m, entries: [...m.entries, randomEntry(m, loc)] };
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
  return w;
}

/** Schlüssel sortiert und ohne Kennungen, damit nur der Inhalt zählt. */
function content(modules: readonly Module[]): string {
  const plain = (x: unknown): unknown => {
    if (Array.isArray(x)) return x.map(plain);
    if (!x || typeof x !== 'object') return x;
    return Object.fromEntries(
      Object.entries(x)
        .filter(([k]) => k !== 'id')
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([k, v]) => [k, plain(v)]),
    );
  };
  return JSON.stringify(plain(modules), null, 1);
}

const workouts = Array.from({ length: RUNS }, randomWorkout);
const startable = workouts.filter((w) => !problems(w).length);
const locationOf = (w: StoredWorkout) => PLACES.find((p) => p.id === w.place);

describe('Zufällige Workouts', () => {
  it('lassen sich speichern und wieder lesen', () => {
    for (const w of workouts) expect(parseStoredWorkout(JSON.parse(JSON.stringify(w)))).toMatchObject({ ok: true });
    expect(startable.length).toBeGreaterThan(RUNS / 2);
  });

  it('„Als Text“ ohne Änderung ändert nichts (P-27)', () => {
    for (const w of startable) {
      const text = workoutToText(w);
      const back = parseWorkoutText(text, {
        exercises: EXERCISES,
        location: locationOf(w),
        bodyweight: BODYWEIGHT,
        equipLabel: label,
        newId,
        before: w.modules,
      });
      expect(back.unknown, text).toEqual([]);
      expect(content(back.modules), text).toBe(content(w.modules));
    }
  });

  it('an einen anderen Ort und zurück ändert nichts, zweimal derselbe Ort auch nicht', () => {
    for (const w of workouts) {
      const at = (x: StoredWorkout, loc: Location | undefined) => atPlace(x, lib, loc, label, BODYWEIGHT);
      const home = at(w, locationOf(w));
      expect(content(at(home, locationOf(w)).modules)).toBe(content(home.modules));
      expect(content(at(at(home, pick(PLACES)), locationOf(w)).modules)).toBe(content(home.modules));
      for (const m of home.modules) for (const e of m.entries) expect(e.load?.kg ?? 1).toBeLessThanOrEqual(500);
    }
  });

  it('laufen bis zum Ende, und Ergebnis, Dauer und Mengen passen zusammen', () => {
    const counter = patternCounter(EXERCISES);
    for (const w of startable) {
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
        expect(step, workoutToText(w)).toBeLessThan(400);
      }
      const record = recordOf(timed, view, 'h', 1, '2026-12-24');
      if (!record) throw new Error('kein Ergebnis');
      expect(parseHistoryEntry(JSON.parse(JSON.stringify(record)))).toMatchObject({ ok: true });
      for (const r of record.results) {
        const m = record.workout.modules[r.moduleIndex] as Module;
        const worked = workedIn(record, r.moduleIndex);
        const complete = !r.capped && !r.skipped;
        if (complete && roundCount(m) !== undefined) expect(worked.rounds).toBe(roundCount(m));
        if (complete && m.format.kind !== 'forTime' && m.format.kind !== 'amrapUntilCap')
          expect((r.endMs - r.startMs) / 1000).toBe(moduleSecAt(w, r.moduleIndex, lib));
        for (const d of doneEntries(m, lib, worked)) expect(d.done).toBeGreaterThanOrEqual(0);
      }
      const amounts = [...counter.done(record).amounts];
      for (const t of balance(record.workout, lib, (i) => workedIn(record, i))) {
        const reps = amounts.reduce((n, [p, a]) => (familyOf(p) === t.family ? n + a.reps : n), 0);
        // Beide runden für sich, je Richtung und je Bereich höchstens um eine halbe Wdh.
        expect(Math.abs(reps - t.total)).toBeLessThanOrEqual(4);
      }
      expect(workoutSec(w, lib)).toBeGreaterThanOrEqual(0);
    }
  });

  it('Ziel-RPE: nur ein Ziel je Übung, „Nach RPE“ nie schwerer als die Tabelle, jede Zeile in „Danach“ passt (E-211)', () => {
    for (const w of workouts) {
      const results = w.modules.map((_, moduleIndex) => ({
        moduleIndex,
        startMs: 0,
        endMs: 1,
        splitsMs: [],
        rounds: 1,
        capped: false,
        skipped: false,
      }));
      for (const m of w.modules)
        for (const e of m.entries) {
          const ex = lib.get(e.exerciseId ?? '') as Exercise;
          expect(e.rpe !== undefined && e.target !== undefined).toBe(false);
          if (e.rpe === undefined) expect(e.load?.byRpe).toBeUndefined();
          const load = atPlace({ ...w, modules: [{ ...m, entries: [e] }] }, lib, undefined, label, BODYWEIGHT).modules[0]?.entries[0]?.load;
          const reps = typicalReps(e, m);
          if (!load?.byRpe || isOpenRpe(load) || reps === undefined || e.rpe === undefined) continue;
          // Von der Last zurück: So viele Wdh gehen mit ihr im Mittel, mindestens die geplanten samt Reserve.
          const moved = hasWeights(ex) ? (load.kg ?? 0) : bodyKg(ex, BODYWEIGHT) + (load.kind === 'assist' ? -1 : 1) * (load.kg ?? 0);
          const pct = (moved / (oneRmOf(ex)?.kg ?? 0)) * 100;
          const can = NUZZO_MEAN.find(([p]) => p <= pct + 1e-6)?.[1] ?? MAX_REPS;
          expect(can, `${ex.id} ${JSON.stringify(e)}`).toBeGreaterThanOrEqual(reps + 10 - e.rpe - 1e-6);
        }
      const items = rateItems(w, results, lib, BODYWEIGHT);
      expect(new Set(items.map((i) => i.key)).size).toBe(items.length);
      const rpe = Object.fromEntries(items.map((i) => [i.key, int(5, 10)]));
      const review = { stars: 3, rpe, targets: Object.fromEntries(items.map((i) => [i.key, i.targetRpe])) } as Review;
      const rows = ratedRows(w, results, review);
      expect(rows.map((r) => [r.key, r.name, r.rpe])).toEqual(items.map((i) => [i.key, i.name, rpe[i.key]]));
      for (const [n, i] of items.entries()) {
        const v = verdictOf(rpe[i.key] ?? 0, i);
        expect(rows[n]?.verdict).toBe(v);
        const offer = offerFor(i, v, [2, 4, 8, 16, 32, 64]);
        if (i.verdictOnly || v === 'ok') expect(offer).toBeUndefined();
      }
      for (const e of w.modules.flatMap((m) => m.entries))
        if (e.rpe !== undefined) expect(items.some((i) => i.exerciseId === e.exerciseId && i.targetRpe === e.rpe)).toBe(true);
      // Zufällig leichter oder schwerer gemacht (E-213): Zeilen, Schlüssel und Ziel bleiben, gezeigt wird die genutzte Last.
      const loads = Object.fromEntries(
        w.modules.flatMap((m, i) =>
          m.entries.flatMap((e) => {
            const ex = lib.get(e.exerciseId ?? '') as Exercise;
            if (int(0, 1) || !(hasWeights(ex) || followsBody(ex))) return [];
            return [[adjustKey(i, e.id), hasWeights(ex) ? { kg: int(1, 40) } : loadOfExtra(int(-30, 30))]];
          }),
        ),
      );
      const used = rateItems(w, results, lib, BODYWEIGHT, loads);
      const targets = new Map(used.map((i) => [i.key, i.targetRpe]));
      for (const i of items) expect(targets.get(i.key)).toBe(i.targetRpe);
      const all = { ...review, loads, rpe: Object.fromEntries(used.map((i) => [i.key, 8])) };
      const labels = (r: { load: Load; also?: readonly Load[] }) => kgLabels([r.load, ...(r.also ?? [])]);
      expect(ratedRows(w, results, all).map(labels)).toEqual(used.map(labels));
      // Der Verlauf je Übung zeigt genau die bewerteten RPE.
      const past = {
        id: 'h',
        workoutId: 'w',
        date: '2026-12-24',
        endedAt: 1,
        grossMs: 1,
        results,
        workout: w,
        review,
        v: 1,
      } as HistoryEntry;
      for (const id of new Set(items.map((i) => i.exerciseId))) {
        const shown = exerciseHistory([past], id)[0]?.sets.flatMap((s) => (s.rpe === undefined ? [] : [s.rpe])) ?? [];
        const rated = items.filter((i) => i.exerciseId === id).map((i) => rpe[i.key]);
        expect(new Set(shown)).toEqual(new Set(rated));
      }
    }
  });

  it('eine Übung ändern lässt alle anderen, wie sie sind', () => {
    for (const w of workouts) {
      const m = w.modules.find((x) => x.entries.length > 1);
      const [first] = m?.entries ?? [];
      if (!m || !first) continue;
      const next = mapEntry(w, m.id, first.id, (e) => ({ ...e, dose: { mode: 'fixed', value: 7 } }));
      const same = (x: StoredWorkout) => x.modules.flatMap((y) => y.entries).filter((e) => e.id !== first.id);
      expect(same(next)).toEqual(same(w));
    }
  });
});
