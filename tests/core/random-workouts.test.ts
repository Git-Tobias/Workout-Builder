import { describe, expect, it } from 'vitest';
import { setCounter } from '../../src/core/calendar/sets';
import { patternCounter } from '../../src/core/calendar/week';
import type { Location } from '../../src/core/equipment/location';
import { countedFamilies, type Exercise, familyOf, followsBody, hasWeights, oneRmOf } from '../../src/core/library/exercise';
import { MAX_REPS, NUZZO_MEAN } from '../../src/core/rules/nuzzo';
import { rangeForReps } from '../../src/core/rules/ranges';
import { resolveDose, roundCount } from '../../src/core/timer/dose';
import type { Load, Module, Workout } from '../../src/core/timer/model';
import { balance, doneEntries, moduleSecAt, plannedSets, workoutSec } from '../../src/core/workout/balance';
import { bodyKg, loadOfExtra } from '../../src/core/workout/body';
import { changesBetween } from '../../src/core/workout/changes';
import {
  atPlace,
  isOpenRpe,
  mainModules,
  mapEntry,
  problems,
  rampSize,
  typicalReps,
  withFollowedRanges,
} from '../../src/core/workout/edit';
import { exerciseHistory } from '../../src/core/workout/exercise-history';
import { type HistoryEntry, parseHistoryEntry, workedIn } from '../../src/core/workout/history';
import { fitsWindow } from '../../src/core/workout/next';
import { offerFor, offerLoads, type Review, ratedRows, rateItems, verdictOf } from '../../src/core/workout/review';
import { parseStoredWorkout, parseWorkout, type StoredWorkout } from '../../src/core/workout/schema';
import { parseWorkoutText, workoutToText } from '../../src/core/workout/text';
import { adjustKey, signedKg } from '../../src/core/workout/used-load';
import { LEVERS, varied } from '../../src/core/workout/variant';
import { kgLabels } from '../../src/i18n/de';
import { BODYWEIGHT, label, workoutMaker } from './random-workout';

// Zufällige, aber wiederholbare Workouts mit allem, was sich im Editor einstellen lässt, gegen Regeln, die immer gelten
// (Prüfregel P-07): speichern, als Text und zurück, an andere Orte und zurück, durchführen, zählen.
// Gründlicher von Hand: RANDOM_WORKOUTS=20000 npx vitest run tests/core/random-workouts.test.ts
const RUNS = Number(process.env.RANDOM_WORKOUTS ?? 400);
const { int, pick, newId, EXERCISES, lib, PLACES, randomWorkout, played } = workoutMaker(20_261_224);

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

/** Mengen, wie der Timer sie zeigt, je Übung und Einsatz; was nie drankommt, hat keine. */
const shownDoses = (w: Workout) =>
  w.modules.map((m) =>
    m.entries.map((e) => Array.from({ length: Math.min(rampSize(e, m) ?? 1, 50) }, (_, i) => resolveDose(e, m, i + 1).value ?? null)),
  );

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
      // Auch gemeldet wird nichts: Der eigene Text der App ist immer lesbar (B-206).
      expect([...back.unknown, ...back.unread], text).toEqual([]);
      expect(content(back.modules), text).toBe(content(w.modules));
    }
  });

  it('heute leichter oder schwerer (E-298): nur Mengen, Runden, Zeit und Gewichte, in der richtigen Richtung, und immer lesbar', () => {
    for (const stored of startable) {
      const loc = locationOf(stored);
      const w = atPlace(stored, lib, loc, label, BODYWEIGHT);
      const context = { lib, loadsFor: (ex: Exercise, load: Load) => offerLoads(ex, load, loc, BODYWEIGHT) };
      for (const rested of [false, true])
        for (const up of [false, true])
          for (const lever of LEVERS) {
            const to = varied(w, lever, up, { ...context, rested });
            if (!to) continue;
            const text = `${workoutToText(w)}\n${lever} ${up}`;
            expect(parseWorkout(JSON.parse(JSON.stringify(to))), text).toMatchObject({ ok: true });
            const { list, rebuilt } = changesBetween(w, to);
            expect([rebuilt, list.length > 0], text).toEqual([false, true]);
            const [before, after] = [workoutSec(w, lib), workoutSec(to, lib)];
            // Ein AMRAP in der Restzeit wird länger, wenn das Modul davor kürzer wird.
            const shared = w.modules.some((m) => m.format.kind === 'amrapUntilCap');
            if (lever !== 'load' && !shared) expect(up ? after >= before : after <= before, text).toBe(true);
            // Es ändert sich auch, was der Timer zeigt, nicht nur, was gespeichert ist (B-297).
            if (lever === 'amount') expect(shownDoses(to), text).not.toEqual(shownDoses(w));
            const there = atPlace(to, lib, loc, label, BODYWEIGHT);
            for (const [i, m] of w.modules.entries()) {
              const next = there.modules[i] as Module;
              // Ein anderes Gewicht ändert nur die Schätzung von Max.
              if (lever !== 'load') expect(fitsWindow(m, next, lib), text).toBe(true);
              // Auch gerechnete Gewichte („Nach RPE“) gehen nie in die andere Richtung (B-295).
              for (const [k, e] of m.entries.entries()) {
                const by = (signedKg(next.entries[k]?.load) ?? 0) - (signedKg(e.load) ?? 0);
                expect(up ? by >= 0 : by <= 0, `${text} ${e.name} ${by}`).toBe(true);
              }
            }
          }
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
      const record = played(w);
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
        // Beide runden für sich, je Richtung höchstens um eine halbe Wdh.
        expect(Math.abs(reps - t.amount.reps)).toBeLessThanOrEqual(2);
      }
      expect(workoutSec(w, lib)).toBeGreaterThanOrEqual(0);
    }
  });

  it('Sätze je Bereich: Lief alles wie geplant, zeigt der Fortschritt dasselbe wie vorher die Bilanz (E-322)', () => {
    const count = setCounter(EXERCISES, lib);
    let compared = 0;
    for (const w of startable) {
      if (mainModules(w).some((m) => m.format.kind !== 'rest' && (roundCount(m) === undefined || m.entries.some((e) => e.insert))))
        continue;
      const { review: _, ...record } = played(w);
      if (record.results.length < w.modules.length || record.results.some((r) => r.capped || r.skipped)) continue;
      const done = new Map<string, Partial<Record<string, number>>>();
      for (const { exercise, range, sets } of count(record).sets)
        for (const f of countedFamilies(exercise)) done.set(f, { ...done.get(f), [range]: (done.get(f)?.[range] ?? 0) + sets });
      expect(plannedSets(w, lib), workoutToText(w)).toEqual(done);
      compared++;
    }
    expect(compared).toBeGreaterThan(RUNS / 20);
  });

  it('neue Wdh: Der Bereich passt danach oder war schon vorher bewusst anders, ein Gewicht von Hand bleibt (E-323)', () => {
    let followed = 0;
    for (const w of workouts) {
      const loc = locationOf(w);
      const value = pick([3, 8, 15, 30]);
      const next = {
        ...w,
        modules: w.modules.map((m) => ({ ...m, entries: m.entries.map((e) => ({ ...e, dose: { mode: 'fixed' as const, value } })) })),
      };
      const out = withFollowedRanges(w, next, lib, loc, label, BODYWEIGHT);
      expect(parseStoredWorkout(JSON.parse(JSON.stringify(out)))).toMatchObject({ ok: true });
      for (const [i, m] of out.modules.entries())
        for (const [k, e] of m.entries.entries()) {
          const [was, old] = [w.modules[i], w.modules[i]?.entries[k]];
          if (!was || !old) continue;
          const fits = rangeForReps(value);
          const before = old.load?.range?.toLowerCase();
          if (!before || e.measure !== 'reps') expect(e.load).toEqual(old.load);
          else if (before === rangeForReps(typicalReps(old, was) ?? 10)) expect(e.load?.range?.toLowerCase()).toBe(fits);
          else expect(e.load).toEqual(old.load);
          if (!old.load?.fromRange) expect(e.load?.kg).toBe(old.load?.kg);
          if (e.load?.range !== old.load?.range) followed++;
        }
    }
    expect(followed).toBeGreaterThan(RUNS / 10);
  });

  it('Ziel-RPE: nur ein Ziel je Übung, „Nach RPE“ nie schwerer als die Tabelle, jede Zeile in „Danach“ passt (E-211)', () => {
    for (const w of workouts) {
      const results = w.modules.map((_, moduleIndex) => ({
        moduleIndex,
        startMs: 0,
        endMs: 1,
        splitsMs: [],
        rounds: 1,
        inserts: 1,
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
        const offer = offerFor(i, rpe[i.key] ?? 0, [2, 4, 8, 16, 32, 64]);
        if (i.verdictOnly || v === 'ok') expect(offer).toBeUndefined();
      }
      for (const e of mainModules(w).flatMap((m) => m.entries))
        if (e.rpe !== undefined) expect(items.some((i) => i.exerciseId === e.exerciseId && i.targetRpe === e.rpe)).toBe(true);
      // Zufällig leichter oder schwerer gemacht (E-213): Zeilen, Schlüssel und Ziel bleiben, gezeigt wird die genutzte Last.
      const loads = Object.fromEntries(
        w.modules.flatMap((m, i) =>
          m.entries.flatMap((e) => {
            const ex = lib.get(e.exerciseId ?? '') as Exercise;
            if (int(0, 1) || !(hasWeights(ex) || followsBody(ex))) return [];
            const step = e.ramp?.steps.length ? int(1, e.ramp.steps.length + 1) : undefined;
            return [[adjustKey(i, e.id, step), hasWeights(ex) ? { kg: int(1, 40) } : loadOfExtra(int(-30, 30))]];
          }),
        ),
      );
      const used = rateItems(w, results, lib, BODYWEIGHT, { loads });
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
