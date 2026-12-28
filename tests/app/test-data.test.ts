import { describe, expect, it } from 'vitest';
import { CATALOG_WORKOUTS } from '../../src/app/catalog';
import { testData } from '../../src/app/test-data/build';
import { addDays, weekDays, weekStart } from '../../src/core/calendar/dates';
import { parseWeekGoals } from '../../src/core/calendar/goals';
import { BodyweightSchema, LocationSchema } from '../../src/core/equipment/location';
import { parseExercise } from '../../src/core/library/exercise';
import { START_EXERCISES } from '../../src/core/library/start-exercises';
import { parseWith } from '../../src/core/parse';
import { parseCollection } from '../../src/core/workout/collection';
import { gapsOf } from '../../src/core/workout/edit';
import { parseHistoryEntry } from '../../src/core/workout/history';
import { parsePlannedWorkout } from '../../src/core/workout/plan';
import { parseSavedModule } from '../../src/core/workout/saved-module';
import { parseStoredWorkout } from '../../src/core/workout/schema';

// Testdaten (E-241), Sätze aus docs/spezifikation/profil.md.
const at = (today: string) => testData({ today, exercises: START_EXERCISES, bodyweight: undefined, holdPrepSec: 3 });
const FRIDAY = '2026-12-25';
const data = at(FRIDAY);
const monday = weekStart(FRIDAY);

describe('Testdaten', () => {
  it('sind gültig und an ihrer Kennung zu erkennen', () => {
    for (const [rows, parse] of [
      [data.locations, (x: unknown) => parseWith(LocationSchema, x)],
      [data.workouts, parseStoredWorkout],
      [data.history, parseHistoryEntry],
      [data.plans, parsePlannedWorkout],
      [data.collections, parseCollection],
      [data.modules, parseSavedModule],
    ] as const) {
      for (const row of rows) {
        expect(parse(row), row.id).toMatchObject({ ok: true });
        expect(row.id).toMatch(/^test-/);
      }
      expect(new Set(rows.map((r) => r.id)).size).toBe(rows.length);
    }
    for (const e of data.exercises) expect(parseExercise(e), e.id).toMatchObject({ ok: true });
    for (const b of data.bodyweights) expect(parseWith(BodyweightSchema, b)).toMatchObject({ ok: true });
    for (const g of data.goals) expect(parseWeekGoals(g)).toMatchObject({ ok: true });
  });

  it('Sammlungen nennen nur Workouts, die es gibt (E-273)', () => {
    const known = new Set([...data.workouts, ...CATALOG_WORKOUTS].map((w) => w.id));
    expect(data.collections.flatMap((c) => c.workouts).filter((id) => !known.has(id))).toEqual([]);
  });

  it('gespeicherte Module: verschiedene Rollen und Namen, nur eins geht nicht in der Garage (E-285)', () => {
    expect(data.modules.map((s) => s.module.role)).toEqual(['Warm-up', 'Warm-up', 'Hauptteil', 'Finisher', 'Finisher', 'Cool-down']);
    expect(new Set(data.modules.map((s) => s.module.title)).size).toBe(data.modules.length);
    expect(data.modules.flatMap((s) => s.module.entries.filter((e) => !e.exerciseId))).toEqual([]);
    const lib = new Map([...START_EXERCISES, ...data.exercises].map((e) => [e.id, e]));
    const garage = data.locations.find((l) => l.name === 'Garage');
    const stuck = data.modules.filter((s) => gapsOf({ id: 'w', name: '', modules: [s.module] }, lib, garage).missing.length);
    expect(stuck.map((s) => s.module.title)).toEqual(['Rudern und Mobilisieren']);
  });

  it('decken jeden Timer, jede Rolle und jede Messart ab, mit verschiedenen Namen', () => {
    const modules = data.workouts.flatMap((w) => w.modules);
    const entries = modules.flatMap((m) => m.entries);
    expect(new Set(modules.map((m) => m.format.kind))).toEqual(
      new Set(['forTime', 'amrap', 'amrapUntilCap', 'everyX', 'intervals', 'rest']),
    );
    expect(new Set(modules.map((m) => m.role))).toEqual(new Set(['Warm-up', 'Buy-in', 'Hauptteil', 'Finisher', 'Pause', 'Timer']));
    expect(new Set(entries.map((e) => e.measure))).toEqual(new Set(['reps', 'calories', 'meters', 'seconds']));
    expect(entries.some((e) => e.note)).toBe(true);
    expect(new Set(entries.map((e) => e.sides ?? 'none'))).toEqual(new Set(['none', 'alternating', 'sequential', 'perRound']));
    const saved = [...data.workouts.filter((w) => w.name), ...CATALOG_WORKOUTS].map((w) => w.name);
    expect(new Set(saved).size).toBe(saved.length);
    expect(data.workouts.filter((w) => w.status === 'draft')).toHaveLength(2);
    // Nur eine Übung fehlt mit Absicht in der Bibliothek, sonst wäre es ein Schreibfehler.
    expect(entries.filter((e) => !e.exerciseId).map((e) => e.name)).toEqual(['Devil Press']);
  });

  it('gehen am eigenen Ort, nur zwei mit Absicht nicht: eine Bedingung und fehlendes Equipment', () => {
    const lib = new Map([...START_EXERCISES, ...data.exercises].map((e) => [e.id, e]));
    const stuck = data.workouts.filter((w) => {
      const gaps = gapsOf(
        w,
        lib,
        data.locations.find((l) => l.id === w.place),
      );
      return gaps.missing.length || gaps.rules.length;
    });
    expect(stuck.map((w) => w.name)).toEqual(['Ringe und Stange', 'Rudern am Stück']);
  });

  it('Verlauf: zwölf Wochen, eine davon ohne Training, dazu Einzelne bis zum Vorjahr; nie nach heute', () => {
    const inWeek = (n: number) => data.history.filter((e) => weekStart(e.date) === addDays(monday, 7 * n)).length;
    for (let n = -12; n < 0; n++) {
      if (n === -7) expect(inWeek(n)).toBe(0);
      else expect([2, 3, 4, 5], `Woche ${n}`).toContain(inWeek(n));
    }
    expect(data.history.some((e) => e.date < '2026-01-01')).toBe(true);
    expect(data.history.every((e) => e.date < FRIDAY)).toBe(true);
    const all = data.history;
    expect(all.some((e) => !e.review)).toBe(true);
    expect(all.some((e) => e.logged)).toBe(true);
    expect(all.some((e) => e.patterns)).toBe(true);
    expect(all.some((e) => e.results.some((r) => r.capped))).toBe(true);
    expect(all.some((e) => e.results.some((r) => r.skipped))).toBe(true);
    expect(all.some((e) => e.review?.adjust)).toBe(true);
    expect(all.some((e) => e.review?.loads)).toBe(true);
  });

  it('Pläne: heute eins, morgen frei, übermorgen zwei, letzte Woche eins verpasst', () => {
    const open = data.plans.filter((p) => !data.history.some((e) => e.planId === p.id));
    const on = (d: string) => open.filter((p) => p.date === d).length;
    expect([on(FRIDAY), on(addDays(FRIDAY, 1)), on(addDays(FRIDAY, 2))]).toEqual([1, 0, 2]);
    expect(weekDays(addDays(monday, -7)).reduce((n, d) => n + on(d), 0)).toBe(1);
    expect(open.filter((p) => p.date > addDays(FRIDAY, 7)).length).toBeGreaterThan(2);
    expect(data.goals.map((g) => g.week)).toEqual([-5, -4, -3, -2, -1, 0, 1, 2].map((n) => addDays(monday, 7 * n)));
  });

  it('gehen an jedem Wochentag und über den Jahreswechsel, zweimal gleich', () => {
    for (const today of [...weekDays('2026-12-28'), '2028-02-29']) {
      const d = at(today);
      expect(d.history.every((e) => e.date < today && parseHistoryEntry(e).ok)).toBe(true);
      expect(d.plans.filter((p) => p.date === today)).toHaveLength(1);
      expect(at(today)).toEqual(d);
    }
  });

  it('ändern keine Übung, die schon ein Gewicht oder 1RM hat', () => {
    const own = START_EXERCISES.map((e) =>
      e.id === 'kb-swing' ? { ...e, weights: { heavy: 28, moderate: 20, light: 16, volume: 12 } } : e,
    );
    const d = testData({ today: FRIDAY, exercises: own, bodyweight: 70, holdPrepSec: 3 });
    expect(d.exercises.map((e) => e.id)).not.toContain('kb-swing');
    const swing = d.workouts.flatMap((w) => w.modules.flatMap((m) => m.entries)).find((e) => e.exerciseId === 'kb-swing');
    expect(swing?.load?.kg).toBe(20);
  });
});
