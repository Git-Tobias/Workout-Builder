import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { describe, expect, it } from 'vitest';
import {
  addMissingStandard,
  deleteLocation,
  deletePlan,
  loadEquipment,
  loadExercises,
  loadHistory,
  loadPlans,
  loadWorkouts,
  restoreBefore,
  saveBodyweight,
  saveExercise,
  saveFinished,
  savePlace,
  savePlan,
  saveWorkout,
  setFilterPlace,
  takeBack,
  updateExercise,
  updatePlace,
  updatePlan,
  WorkoutDb,
} from '../../src/adapters/db';
import { newPlace, toggleBuiltin } from '../../src/core/equipment/catalog';
import { newGear } from '../../src/core/equipment/location';
import { isChanged } from '../../src/core/library/edit';
import { byId, type Exercise } from '../../src/core/library/exercise';
import { START_EXERCISES } from '../../src/core/library/start-exercises';
import type { Workout } from '../../src/core/timer/model';
import { newModule, newWorkout } from '../../src/core/workout/edit';
import type { HistoryEntry } from '../../src/core/workout/history';
import type { Step } from '../../src/core/workout/next';
import { planWorkout } from '../../src/core/workout/plan';

let n = 0;
const fresh = () => new WorkoutDb(`test-${++n}`);

describe('Lokale Datenbank', () => {
  it('legt die Startbibliothek an und ergänzt später nur Fehlendes', async () => {
    const db = fresh();
    expect(await addMissingStandard(db)).toBe(START_EXERCISES.length);
    const swing = (await loadExercises(db)).find((e) => e.id === 'kb-swing');
    if (!swing) throw new Error('KB Swing fehlt');
    // Eigene Änderung bleibt nach einem Update der Startbibliothek erhalten.
    await saveExercise(db, { ...swing, tempo: { reps: 5 }, cue: 'eigener Hinweis' });
    expect(await addMissingStandard(db)).toBe(0);
    expect((await loadExercises(db)).find((e) => e.id === 'kb-swing')).toMatchObject({ tempo: { reps: 5 }, cue: 'eigener Hinweis' });
  });
  it('lässt ungültige Einträge beim Lesen aus und speichert nichts Ungültiges', async () => {
    const db = fresh();
    await db.exercises.put({ id: 'kaputt' } as never);
    const missing: [string, number][] = [];
    db.onUnreadable = (table, count) => missing.push([table, count]);
    expect(await loadExercises(db)).toEqual([]);
    // Ausgelassen heißt nicht verschwiegen und nicht gelöscht (B-158).
    expect(missing).toEqual([['exercises', 1]]);
    expect(await db.exercises.count()).toBe(1);
    const first = START_EXERCISES[0];
    if (!first) throw new Error('leer');
    await expect(saveExercise(db, { ...first, name: '' })).rejects.toThrow(/ungültig/);
  });
});

describe('Eigene Workouts in der Datenbank', () => {
  it('was sich nicht starten lässt, ist ein Entwurf, egal wie es gespeichert ist (B-254)', async () => {
    const db = fresh();
    const saved = { ...newWorkout('main', 'm', 1), name: 'Mit Hauptteil', status: 'saved' } as const;
    const warm = { ...saved, id: 'warm', name: 'Nur warm', modules: [newModule('m', 'Warm-up')] };
    const empty = { ...saved, id: 'empty', name: 'Ohne Übung', modules: [newModule('m', 'Hauptteil', 'forTime')] };
    for (const w of [saved, warm, empty, { ...saved, id: 'unnamed', name: '' }]) await saveWorkout(db, w);
    const status = Object.fromEntries((await loadWorkouts(db)).map((w) => [w.id, w.status]));
    expect(status).toEqual({ main: 'saved', warm: 'saved', empty: 'draft', unnamed: 'draft' });
  });
});

describe('„Nächstes Mal“ in der Datenbank (E-288)', () => {
  const module = { ...newModule('m', 'Hauptteil'), format: { kind: 'forTime', rounds: 5 } } as const;
  const workout = { ...newWorkout('w', 'm', 1), name: 'Fünf Runden', status: 'saved', modules: [module] } as const;
  const steps: Step[] = [{ kind: 'rounds', moduleId: 'm', from: 5, to: 6 }];
  const done: HistoryEntry = {
    id: 'h',
    workoutId: 'w',
    planId: 'done',
    date: '2026-12-28',
    endedAt: 99,
    grossMs: 60_000,
    results: [{ moduleIndex: 0, startMs: 0, endMs: 60_000, splitsMs: [], rounds: 5, capped: false, skipped: false }],
    workout,
    v: 1,
  };
  const filled = async () => {
    const db = fresh();
    await saveWorkout(db, workout);
    await savePlan(db, planWorkout(workout, '2026-12-20', 'past', 1));
    await savePlan(db, planWorkout(workout, '2026-12-28', 'done', 1));
    await savePlan(db, planWorkout(workout, '2027-01-04', 'future', 1));
    await savePlan(db, planWorkout({ ...workout, id: 'other' }, '2027-01-04', 'other', 1));
    return db;
  };
  const rounds = (w: Workout) => {
    const format = w.modules[0]?.format;
    return format && 'rounds' in format ? format.rounds : 0;
  };
  const plans = async (db: WorkoutDb) => Object.fromEntries((await loadPlans(db)).map((p) => [p.id, rounds(p.workout)]));

  it('ändert das eigene Workout und künftige Pläne, nicht den gemachten, vergangene oder andere', async () => {
    const db = await filled();
    await saveFinished(db, done, [], steps);
    expect((await loadWorkouts(db)).map((w) => [rounds(w), w.updatedAt])).toEqual([[6, 99]]);
    expect(await plans(db)).toEqual({ past: 5, done: 5, future: 6, other: 5 });
    expect((await loadHistory(db)).map((e) => rounds(e.workout))).toEqual([5]);
  });

  it('ein angepasster Plan nimmt nur, was dort noch ins Fenster passt (B-264)', async () => {
    const hold = (id: string, value: number) =>
      ({ id, exerciseId: id, name: id, measure: 'seconds', dose: { mode: 'fixed', value } }) as const;
    const emom = (second: number) => ({
      ...workout,
      modules: [
        {
          ...module,
          format: { kind: 'everyX', intervalSec: 60, rounds: 5 } as const,
          entries: [hold('plank', 30), hold('wall-sit', second)],
        },
      ],
    });
    const db = fresh();
    await saveWorkout(db, emom(25));
    await savePlan(db, planWorkout(emom(25), '2027-01-04', 'same', 1));
    await savePlan(db, planWorkout(emom(30), '2027-01-05', 'fuller', 1));
    await saveFinished(
      db,
      { ...done, workout: emom(25) },
      [],
      [
        { kind: 'amount', entryIds: ['plank'], measure: 'seconds', from: 30, to: 35 },
        { kind: 'rounds', moduleId: 'm', from: 5, to: 6 },
      ],
    );
    const plank = (w: Workout) => w.modules[0]?.entries[0]?.dose;
    expect((await loadWorkouts(db)).map(plank)).toEqual([{ mode: 'fixed', value: 35 }]);
    expect((await loadPlans(db)).map((p) => [p.id, plank(p.workout), rounds(p.workout)])).toEqual(
      expect.arrayContaining([
        ['same', { mode: 'fixed', value: 35 }, 6],
        ['fuller', { mode: 'fixed', value: 30 }, 6],
      ]),
    );
  });

  it('scheitert der Eintrag im Verlauf, bleibt auch das Workout, wie es war (B-142)', async () => {
    const db = await filled();
    await expect(saveFinished(db, { ...done, date: 'kaputt' }, [], steps)).rejects.toThrow();
    expect((await loadWorkouts(db)).map(rounds)).toEqual([5]);
    expect(await plans(db)).toMatchObject({ future: 5 });
  });

  it('„Rückgängig“ stellt Workout, Pläne und Arbeitsgewicht wieder her, das Ergebnis und ein 1RM bleiben (E-297)', async () => {
    const db = await filled();
    const squat = START_EXERCISES.find((e) => e.id === 'front-squat');
    if (!squat) throw new Error('Front Squat fehlt');
    const exercise = { ...squat, weights: { heavy: 60 } };
    await saveExercise(db, exercise);
    const oneRm = { kg: 100, date: '2026-12-28' };
    const before = await saveFinished(db, done, [{ ...exercise, weights: { heavy: 65 }, oneRm }], steps);
    expect(before.plans.map((p) => p.id)).toEqual(['future']);
    await deletePlan(db, 'future');
    await restoreBefore(db, before);
    expect((await loadWorkouts(db)).map(rounds)).toEqual([5]);
    // Ein inzwischen entfernter Plan kommt nicht wieder.
    expect(Object.keys(await plans(db))).not.toContain('future');
    expect((await loadExercises(db)).find((e) => e.id === 'front-squat')).toMatchObject({ weights: { heavy: 60 }, oneRm });
    expect(await loadHistory(db)).toHaveLength(1);
  });

  it('zurück auf einen Stand: auch künftige Pläne, die noch wie das Workout sind (E-297)', async () => {
    const db = fresh();
    const at = (n: number) => ({ ...workout, modules: [{ ...module, format: { kind: 'forTime', rounds: n } as const }] });
    await saveWorkout(db, at(7));
    await savePlan(db, planWorkout(at(7), '2027-01-04', 'same', 1));
    await savePlan(db, planWorkout(at(3), '2027-01-05', 'adapted', 1));
    await savePlan(db, planWorkout(at(7), '2026-12-20', 'past', 1));
    // Nur für den Tag mit Pause danach: auch das ist nicht mehr wie das Workout (B-296).
    const paused = { ...at(7), modules: at(7).modules.map((m) => ({ ...m, transition: { kind: 'rest', sec: 60 } as const })) };
    await savePlan(db, planWorkout(paused, '2027-01-06', 'paused', 1));
    const before = await takeBack(db, 'w', at(5), '2026-12-28', 5);
    expect((await loadWorkouts(db)).map((w) => [rounds(w), w.updatedAt])).toEqual([[5, 5]]);
    expect(await plans(db)).toEqual({ same: 5, adapted: 3, past: 7, paused: 7 });
    await restoreBefore(db, before);
    expect((await loadWorkouts(db)).map(rounds)).toEqual([7]);
    expect(await plans(db)).toEqual({ same: 7, adapted: 3, past: 7, paused: 7 });
    await expect(takeBack(db, 'weg', at(5), '2026-12-28', 5)).rejects.toThrow(/nicht gefunden/);
  });

  it('gibt es das Workout nicht mehr, wird nur das Ergebnis gespeichert', async () => {
    const db = fresh();
    await saveFinished(db, done, [], steps);
    expect(await loadHistory(db)).toHaveLength(1);
    expect(await loadWorkouts(db)).toEqual([]);
  });
});

describe('Ausstattung in der Datenbank (M2.3b, E-154)', () => {
  const V6 = {
    exercises: 'id, name',
    locations: 'id',
    bodyweights: 'date',
    settings: 'key',
    workouts: 'id, updatedAt',
    history: 'id, workoutId, endedAt',
    plans: 'id, date',
    goals: 'week',
  };

  it('speichert Orte geprüft, liest Ungültiges nicht ein; der Ort-Chip vergisst gelöschte Orte', async () => {
    const db = fresh();
    await savePlace(db, newPlace('a', 'Home Gym'));
    await savePlace(db, newPlace('b', 'Box'));
    await db.locations.put({ id: 'kaputt' } as never);
    expect((await loadEquipment(db)).locations.map((l) => l.name)).toEqual(['Box', 'Home Gym']);
    await expect(savePlace(db, { ...newPlace('c', 'X'), name: '' })).rejects.toThrow(/ungültig/);
    await expect(savePlace(db, { ...newPlace('c', 'X'), rules: [['nur-eins']] })).rejects.toThrow(/ungültig/);
    expect((await loadEquipment(db)).filterId).toBeUndefined();
    await setFilterPlace(db, 'a');
    expect((await loadEquipment(db)).filterId).toBe('a');
    await deleteLocation(db, 'a');
    expect((await loadEquipment(db)).filterId).toBeUndefined();
  });

  it('schnelle Änderungen hintereinander gehen nicht verloren (B-050)', async () => {
    const db = fresh();
    await savePlace(db, newPlace('a', 'Home Gym'));
    await Promise.all(['kettlebell', 'rower', 'airbike'].map((b) => updatePlace(db, 'a', (p) => toggleBuiltin(p, b as 'rower'))));
    expect((await loadEquipment(db)).locations[0]?.gear.map((g) => g.builtin).sort()).toEqual(['airbike', 'kettlebell', 'rower']);
    await expect(updatePlace(db, 'weg', (p) => p)).rejects.toThrow(/nicht gefunden/);
    await expect(updatePlace(db, 'a', (p) => ({ ...p, name: '' }))).rejects.toThrow(/ungültig/);
  });

  it('Update von v1: Orte bekommen eigenes Equipment, der aktive Ort wird Ort der Workouts und Pläne', async () => {
    const name = `test-${++n}`;
    const old = new Dexie(name);
    old.version(6).stores(V6);
    const run = START_EXERCISES.find((e) => e.id === 'run');
    if (!run) throw new Error('Run fehlt');
    const { equipment: _, ...oldRun } = run;
    await old.table('exercises').put(oldRun);
    const { icon: __, ...kb } = { ...newGear('g', 'kettlebell'), load: { kind: 'fixed' as const, items: [{ kg: 16, count: 2 }] } };
    await old.table('locations').put({ id: 'h', name: 'Home Gym', plates: [{ kg: 5, count: 2 }], gear: [kb], v: 1 });
    await old.table('settings').put({ key: 'activeLocation', value: 'h' });
    const w = { id: 'w1', name: 'Fran', modules: [], status: 'saved', updatedAt: 1 };
    await old.table('workouts').put(w);
    await old.table('plans').put({ id: 'p1', date: '2026-12-20', workout: { id: 'w1', name: 'Fran', modules: [] } });
    old.close();
    const db = new WorkoutDb(name);
    const data = await loadEquipment(db);
    expect(data.locations[0]?.sets.map((x) => [x.name, x.items])).toEqual([['50 mm', [{ kg: 5, count: 2 }]]]);
    expect(data.locations[0]?.gear[0]).toMatchObject({ id: 'g', builtin: 'kettlebell', load: kb.load });
    expect((await db.workouts.get('w1'))?.place).toBe('h');
    expect((await db.plans.get('p1'))?.workout.place).toBe('h');
    expect(await db.settings.get('activeLocation')).toBeUndefined();
    expect((await loadExercises(db)).find((e) => e.id === 'run')?.equipment).toBe('run');
  });

  it('Update von v2 (Katalog, E-151): Einstellungen des Katalogs kommen an jeden Ort', async () => {
    const name = `test-${++n}`;
    const old = new Dexie(name);
    old.version(7).stores({ ...V6, gear: 'id' });
    await old
      .table('gear')
      .put({ id: 'eq-kettlebell', builtin: 'kettlebell', type: 'kettlebell', kind: 'fixed', rounding: 'nearest', portable: false });
    const entry = { gear: 'eq-kettlebell', count: 1, load: { kind: 'fixed', items: [{ kg: 16, count: 1 }] } };
    await old.table('locations').bulkPut([
      { id: 'a', name: 'Home Gym', gear: [entry, { gear: 'eq-rower', count: 1, load: { kind: 'none' } }], rules: [], v: 2 },
      { id: 'b', name: 'Box', gear: [entry], rules: [], v: 2 },
    ]);
    old.close();
    const db = new WorkoutDb(name);
    const [box, home] = (await loadEquipment(db)).locations;
    expect(home?.gear.map((g) => [g.id, g.rounding])).toEqual([
      ['eq-kettlebell', 'up'],
      ['eq-rower', 'down'],
    ]);
    expect(box?.gear[0]?.rounding).toBe('up');
    expect(await db.table('gear').count()).toBe(0);
    expect((await db.workouts.toArray()).length).toBe(0);
  });

  it('Update auf v10 (E-157): Startübungen bekommen Zusatz und Körperanteil, eigene Wahl bleibt', async () => {
    const name = `test-${++n}`;
    const old = new Dexie(name);
    old.version(9).stores({ ...V6, gear: 'id' });
    const std = (id: string) => {
      const e = START_EXERCISES.find((x) => x.id === id);
      if (!e) throw new Error(`${id} fehlt`);
      const { extras: _, bodyPct: __, ...rest } = e;
      return rest;
    };
    await old.table('exercises').bulkPut([std('push-up'), { ...std('pull-up'), extras: ['band'] }, std('kb-swing')]);
    old.close();
    const db = new WorkoutDb(name);
    const byId = new Map((await loadExercises(db)).map((e) => [e.id, e]));
    expect(byId.get('push-up')).toMatchObject({ extras: ['vest'], bodyPct: 65 });
    expect(byId.get('pull-up')?.extras).toEqual(['band']);
    expect(byId.get('kb-swing')?.extras).toBeUndefined();
  });

  it('Update auf v11 (E-158): bisheriger Zusatz wird mit dem neuesten Körpergewicht zur Gesamtlast', async () => {
    const name = `test-${++n}`;
    const old = new Dexie(name);
    old.version(10).stores({ ...V6, gear: 'id' });
    const pull = START_EXERCISES.find((x) => x.id === 'pull-up');
    const push = START_EXERCISES.find((x) => x.id === 'push-up');
    if (!pull || !push) throw new Error('fehlt');
    await old.table('exercises').bulkPut([
      { ...pull, bwWeights: { heavy: 20, moderate: 0, volume: -25 } },
      { ...push, bwWeights: { heavy: 10 } },
    ]);
    await old.table('bodyweights').bulkPut([
      { date: '2026-12-01', kg: 90 },
      { date: '2026-12-19', kg: 80 },
    ]);
    old.close();
    const byId = new Map((await loadExercises(new WorkoutDb(name))).map((e) => [e.id, e]));
    expect(byId.get('pull-up')?.bwTotals).toEqual({ heavy: 100, volume: 55 }); // Moderate = nur BW, seit v18 ohne Wert (B-089)
    expect(byId.get('push-up')?.bwTotals).toEqual({ heavy: 62 });
    expect(byId.get('pull-up')).not.toHaveProperty('bwWeights');
  });

  it('Update auf v18/v19 (B-089, E-176): Zusatz nur neu dabei; Gesamtlast nur noch aus einem Bereich', async () => {
    const name = `test-${++n}`;
    const old = new Dexie(name);
    old.version(17).stores({ ...V6, gear: 'id' });
    const std = (id: string) => {
      const e = START_EXERCISES.find((x) => x.id === id);
      if (!e) throw new Error(`${id} fehlt`);
      const { extras: _, ...rest } = e;
      return rest;
    };
    await old.table('exercises').bulkPut([
      std('sit-up'),
      std('run'),
      { ...std('plank'), extras: ['backpack'] },
      // Hatte schon vorher einen Vorschlag: hier ist „keiner“ eine eigene Wahl.
      std('push-up'),
      { ...std('pull-up'), extras: ['vest'], bwTotals: { heavy: 100, moderate: 80 } },
    ]);
    await old.table('bodyweights').put({ date: '2026-12-19', kg: 80 });
    const entry = (load: object) => ({
      id: 'e',
      exerciseId: 'pull-up',
      name: 'Pull-up',
      measure: 'reps',
      dose: { mode: 'fixed', value: 5 },
      load,
    });
    const entries = [
      entry({ range: 'Moderate', kind: 'bodyweight', total: 80 }),
      entry({ range: 'Heavy', kind: 'bodyweight', total: 100 }),
      entry({ kind: 'added', kg: 10, total: 90 }),
      entry({ range: 'Heavy', kind: 'added', kg: 20, total: 100 }),
      entry({ range: 'Heavy', kind: 'added', kg: 15, total: 95 }),
    ];
    const module = { id: 'm', role: 'Hauptteil', title: '', format: { kind: 'amrap', durationSec: 600 }, transition: { kind: 'direct' } };
    const modules = [{ ...module, entries }];
    await old.table('workouts').put({ id: 'w1', name: 'BW', modules, status: 'saved', updatedAt: 1, v: 1 });
    await old.table('plans').put({ id: 'p1', date: '2026-12-20', workout: { id: 'w1', name: 'BW', modules } });
    old.close();
    const db = new WorkoutDb(name);
    const byId = new Map((await loadExercises(db)).map((e) => [e.id, e]));
    expect(['sit-up', 'plank', 'push-up'].map((id) => byId.get(id)?.extras)).toEqual([['vest', 'carry'], ['backpack'], undefined]);
    expect(byId.get('pull-up')?.bwTotals).toEqual({ heavy: 100 });
    const totals = [undefined, 100, undefined, 100, undefined];
    expect((await db.workouts.get('w1'))?.modules[0]?.entries.map((e) => e.load?.total)).toEqual(totals);
    expect((await db.plans.get('p1'))?.workout.modules[0]?.entries.map((e) => e.load?.total)).toEqual(totals);
  });

  it('Update auf v12/v13 (E-159, E-160): Tempo je Messart, Messarten werden Tempi, der Schalter fällt weg', async () => {
    const name = `test-${++n}`;
    const old = new Dexie(name);
    old.version(11).stores({ ...V6, gear: 'id' });
    // Alte Form: Messarten statt Tempi (bis v12).
    const std = (id: string, measures: string[]) => {
      const e = START_EXERCISES.find((x) => x.id === id);
      if (!e) throw new Error(`${id} fehlt`);
      const { tempi: _, ...rest } = e;
      return { ...rest, measures };
    };
    await old.table('exercises').bulkPut([
      { ...std('kb-swing', ['reps']), withWeights: true, tempo: 4.5, tempoByRange: { heavy: 2.5 } },
      { ...std('row', ['calories', 'meters']), withWeights: false, tempo: 3.5 },
      { ...std('plank', ['seconds']), withWeights: false, tempo: 10 },
      { ...std('pull-up', ['meters', 'reps']), id: 'own', name: 'Own', source: 'own', withWeights: true, tempo: 20 },
      { ...std('run', ['meters']), tempo: 30 },
    ]);
    old.close();
    const byId = new Map((await loadExercises(new WorkoutDb(name))).map((e) => [e.id, e]));
    const startRow = START_EXERCISES.find((e) => e.id === 'row')?.tempo;
    expect(byId.get('kb-swing')).toMatchObject({ tempo: { reps: 4.5 }, tempoByRange: { reps: { heavy: 2.5 } } });
    expect(byId.get('row')?.tempo).toEqual({ calories: 3.5, meters: startRow?.meters });
    expect(byId.get('plank')?.tempo).toEqual({});
    expect(byId.get('own')?.tempo).toEqual({ meters: 20 });
    expect(byId.get('kb-swing')).not.toHaveProperty('withWeights');
    // v13 (E-160): Messarten werden Tempi, Meter je nach Gerät, Zeit fällt weg.
    expect(byId.get('kb-swing')?.tempi).toEqual(['reps']);
    expect(byId.get('row')?.tempi).toEqual(['calories', 'split500']);
    expect(byId.get('plank')?.tempi).toEqual([]);
    expect(byId.get('own')?.tempi).toEqual(['meters', 'reps']);
    expect(byId.get('run')).toMatchObject({ tempi: ['pace'], tempo: { meters: 30 } });
  });

  it('Update auf v14 (E-166): Startübungen bekommen ihr Equipment, geänderte bleiben', async () => {
    const name = `test-${++n}`;
    const old = new Dexie(name);
    old.version(13).stores({ ...V6, gear: 'id' });
    const std = (id: string) => {
      const e = START_EXERCISES.find((x) => x.id === id);
      if (!e) throw new Error(`${id} fehlt`);
      const { second: _, equipment: __, extras: ___, ...rest } = e;
      return rest;
    };
    await old
      .table('exercises')
      .bulkPut([
        { ...std('bench-press'), equipment: 'barbell' },
        { ...std('back-squat'), equipment: 'dumbbell' },
        std('bulgarian-split-squat'),
        { ...std('med-ball-slam'), equipment: 'medBall' },
      ]);
    old.close();
    const byId = new Map((await loadExercises(new WorkoutDb(name))).map((e) => [e.id, e]));
    expect(byId.get('bench-press')).toMatchObject({ equipment: 'barbell', second: 'bench' });
    expect(byId.get('back-squat')).toMatchObject({ equipment: 'dumbbell' });
    expect(byId.get('back-squat')?.second).toBeUndefined();
    expect(byId.get('bulgarian-split-squat')).toMatchObject({ equipment: 'bench', extras: ['vest', 'carry'] });
    expect(byId.get('med-ball-slam')?.equipment).toBe('slamBall');
  });

  it('Update auf v15 (E-168): die Wahl je Ort fällt weg', async () => {
    const name = `test-${++n}`;
    const old = new Dexie(name);
    old.version(14).stores({ ...V6, gear: 'id' });
    const swing = START_EXERCISES.find((x) => x.id === 'kb-swing');
    if (!swing) throw new Error('kb-swing fehlt');
    await old.table('exercises').put({ ...swing, gearAt: { home: 'none' } });
    old.close();
    const db = new WorkoutDb(name);
    await loadExercises(db);
    expect(await db.table('exercises').get('kb-swing')).not.toHaveProperty('gearAt');
  });

  it('Update auf v16 (E-169): Startübungen bekommen ihren Body Focus und gelten nicht als geändert', async () => {
    const name = `test-${++n}`;
    const old = new Dexie(name);
    old.version(15).stores({ ...V6, gear: 'id' });
    const clean = START_EXERCISES.find((x) => x.id === 'power-clean');
    if (!clean) throw new Error('power-clean fehlt');
    const { focus: _, ...before } = clean;
    await old.table('exercises').put(before);
    old.close();
    const [e] = await loadExercises(new WorkoutDb(name));
    expect(e?.focus).toEqual(['full']);
    expect(e && isChanged(e, clean)).toBe(false);
  });

  it('Update auf v22 (E-193): Body Focus wird eine Liste, unveränderte Startübungen bekommen ihre weiteren', async () => {
    const name = `test-${++n}`;
    const old = new Dexie(name);
    old.version(21).stores({ ...V6, gear: 'id' });
    const stored = (id: string, focus: string) => ({ ...START_EXERCISES.find((x) => x.id === id), focus });
    await old.table('exercises').bulkPut([stored('push-press', 'upper'), stored('power-clean', 'lower'), stored('kb-swing', 'full')]);
    old.close();
    const all = new Map((await loadExercises(new WorkoutDb(name))).map((e) => [e.id, e]));
    expect(all.get('push-press')?.focus).toEqual(['upper', 'lower']);
    expect(all.get('power-clean')?.focus).toEqual(['lower']);
    expect(all.get('kb-swing')?.focus).toEqual(['full']);
  });

  it('Update auf v17 (E-171): „Meine Übungen“ fällt weg', async () => {
    const name = `test-${++n}`;
    const old = new Dexie(name);
    old.version(16).stores({ ...V6, gear: 'id' });
    const swing = START_EXERCISES.find((x) => x.id === 'kb-swing');
    if (!swing) throw new Error('kb-swing fehlt');
    await old.table('exercises').put({ ...swing, mine: true, cue: 'eigener Hinweis' });
    old.close();
    const db = new WorkoutDb(name);
    const [e] = await loadExercises(db);
    expect(e?.cue).toBe('eigener Hinweis');
    expect(await db.table('exercises').get('kb-swing')).not.toHaveProperty('mine');
  });

  it('eine eigene Übung mit dem Namen einer neuen Standardübung bleibt allein (E-166)', async () => {
    const db = fresh();
    const push = START_EXERCISES.find((e) => e.name === 'Sled Push');
    if (!push) throw new Error('Sled Push fehlt');
    await saveExercise(db, { ...push, id: 'mine', source: 'own', name: 'sled push' });
    expect(await addMissingStandard(db)).toBe(START_EXERCISES.length - 1);
    expect((await loadExercises(db)).filter((e) => e.name.toLowerCase() === 'sled push').map((e) => e.id)).toEqual(['mine']);
  });

  it('B-062, E-176: v11 ergänzt die Gesamtlast, behalten wird sie nur bei Lasten aus einem Bereich', async () => {
    const name = `test-${++n}`;
    const old = new Dexie(name);
    old.version(10).stores({ ...V6, gear: 'id' });
    const pull = START_EXERCISES.find((x) => x.id === 'pull-up');
    if (!pull) throw new Error('fehlt');
    await old.table('exercises').put({ ...pull, bwWeights: { heavy: 20 } });
    await old.table('bodyweights').put({ date: '2026-12-19', kg: 80 });
    const entry = {
      id: 'e',
      exerciseId: 'pull-up',
      name: 'Pull-up',
      measure: 'reps',
      dose: { mode: 'fixed', value: 5 },
      load: { kind: 'added', kg: 10 },
    };
    const modules = [
      {
        id: 'm',
        role: 'Hauptteil',
        title: '',
        format: { kind: 'amrap', durationSec: 600 },
        entries: [entry, { ...entry, id: 'f', load: { range: 'Heavy', kind: 'added', kg: 20 } }],
        transition: { kind: 'direct' },
      },
    ];
    await old.table('workouts').put({ id: 'w1', name: 'BW', modules, status: 'saved', updatedAt: 1, v: 1 });
    await old.table('plans').put({ id: 'p1', date: '2026-12-20', workout: { id: 'w1', name: 'BW', modules } });
    old.close();
    const db = new WorkoutDb(name);
    const loads = [
      { kind: 'added', kg: 10 },
      { range: 'Heavy', kind: 'added', kg: 20, total: 100, fromRange: true },
    ];
    expect((await db.workouts.get('w1'))?.modules[0]?.entries.map((e) => e.load)).toEqual(loads);
    expect((await db.plans.get('p1'))?.workout.modules[0]?.entries.map((e) => e.load)).toEqual(loads);
  });

  it('Update auf v21 (E-189): was dem Steckbrief entspricht, folgt ihm; von Hand Eingetragenes bleibt fest', async () => {
    const name = `test-${++n}`;
    const old = new Dexie(name);
    old.version(20).stores({ ...V6, gear: 'id' });
    const swing = START_EXERCISES.find((e) => e.id === 'kb-swing');
    await old.table('exercises').put({ ...swing, weights: { moderate: 24, light: 16 } });
    const loads = [
      { range: 'Light', kg: 16 },
      { range: 'Light', kg: 15, want: 16 },
      { range: 'Heavy' },
      { range: 'Light', kg: 20 },
      { range: 'Light', kg: 16, count: 2 },
      { kg: 16 },
    ];
    const entries = loads.map((load, i) => ({
      id: `e${i}`,
      exerciseId: 'kb-swing',
      name: 'KB Swing',
      measure: 'reps',
      dose: { mode: 'fixed', value: 15 },
      load,
    }));
    const module = { id: 'm', role: 'Hauptteil', title: '', format: { kind: 'amrap', durationSec: 600 }, transition: { kind: 'direct' } };
    const modules = [{ ...module, entries }];
    await old.table('workouts').put({ id: 'w1', name: 'KB', modules, status: 'saved', updatedAt: 1, v: 1 });
    await old.table('plans').put({ id: 'p1', date: '2026-12-24', workout: { id: 'w1', name: 'KB', modules }, createdAt: 1, v: 1 });
    // Plan eines Beispiels: Übungen nur beim Namen bekannt, ohne Last (B-124).
    const pull = { id: 'p', name: 'Pull-up', measure: 'reps', dose: { mode: 'fixed', value: 5 } };
    const sample = { id: 'sample-x', name: 'Beispiel', modules: [{ ...module, entries: [pull] }] };
    await old.table('plans').put({ id: 'p2', date: '2026-12-25', workout: sample, createdAt: 1, v: 1 });
    old.close();
    const db = new WorkoutDb(name);
    const follows = [true, true, true, undefined, undefined, undefined];
    expect((await db.workouts.get('w1'))?.modules[0]?.entries.map((e) => e.load?.fromRange)).toEqual(follows);
    expect((await db.plans.get('p1'))?.workout.modules[0]?.entries.map((e) => e.load?.fromRange)).toEqual(follows);
    const linked = (await db.plans.get('p2'))?.workout.modules[0]?.entries[0];
    expect(linked).toMatchObject({ exerciseId: 'pull-up' });
    expect(linked).not.toHaveProperty('load');
  });

  it('Update auf v23 (E-204): volle Muster bleiben gleichwertig, kleine Faktoren fallen weg, der Body Focus bleibt', async () => {
    const name = `test-${++n}`;
    const old = new Dexie(name);
    old.version(22).stores({ ...V6, gear: 'id' });
    const half = (pattern: string) => ({ pattern, factor: 0.5 });
    const full = (pattern: string) => ({ pattern, factor: 1 });
    const put = (id: string, primary: string | undefined, secondary: object[], more: object = {}) => {
      const { patterns: _, focus: __, ...e } = START_EXERCISES.find((x) => x.id === id) ?? { ...START_EXERCISES[0], id };
      return { ...e, ...(primary ? { primary } : {}), secondary, ...more };
    };
    await old
      .table('exercises')
      .bulkPut([
        put('kb-swing', 'hinge', [half('core')]),
        put('wall-ball', 'squat', [half('pushV')]),
        put('burpee', 'pushH', [full('jump'), half('squat')]),
        put('bent-over-row', 'pullH', [half('hinge')], { focus: ['upper'] }),
        put('row', undefined, [], { focus: ['full'] }),
        put('eigene', 'core', [half('pullV'), full('hinge')], { source: 'own' }),
      ]);
    old.close();
    const db = new WorkoutDb(name);
    const after = new Map((await loadExercises(db)).map((e) => [e.id, e]));
    // Unveränderte Startübungen sind danach wieder genau der Startbestand.
    for (const id of ['kb-swing', 'wall-ball', 'burpee', 'bent-over-row', 'row'])
      expect(after.get(id)).toEqual(START_EXERCISES.find((e) => e.id === id));
    expect(after.get('eigene')).toMatchObject({ patterns: ['hinge', 'core'], focus: ['core', 'upper', 'lower'] });
    expect(after.get('eigene')).not.toHaveProperty('primary');
    expect(after.get('eigene')).not.toHaveProperty('secondary');
  });

  it('Update auf v24 (E-245, B-193): Bar Facing Burpee braucht eine Barbell, eigenes Equipment bleibt', async () => {
    const standard = START_EXERCISES.find((e) => e.id === 'bar-facing-burpee');
    if (!standard) throw new Error('bar-facing-burpee fehlt');
    const { second: _, ...before } = standard;
    const upgraded = async (e: object) => {
      const name = `test-${++n}`;
      const old = new Dexie(name);
      old.version(23).stores({ ...V6, gear: 'id' });
      await old.table('exercises').bulkPut([e, { ...before, id: 'eigene', name: 'Eigene' }]);
      old.close();
      return new Map((await loadExercises(new WorkoutDb(name))).map((x) => [x.id, x]));
    };
    const updated = await upgraded(before);
    expect(updated.get('bar-facing-burpee')).toEqual(standard);
    expect(updated.get('eigene')?.second).toBeUndefined();
    expect((await upgraded({ ...before, equipment: 'dumbbell' })).get('bar-facing-burpee')?.second).toBeUndefined();
  });

  it('Update auf v25 (E-251): neue Start-Tempi, ein selbst eingestelltes bleibt', async () => {
    const start = byId(START_EXERCISES);
    const name = `test-${++n}`;
    const old = new Dexie(name);
    old.version(24).stores({ ...V6, gear: 'id' });
    const put = (id: string, tempo: Exercise['tempo'], more = {}) => ({ ...start.get(id), tempo, ...more });
    await old
      .table('exercises')
      .bulkPut([
        put('air-squat', { reps: 5 }),
        put('burpee-box-jump-over', { reps: 1.2 }),
        put('push-up', { reps: 7 }),
        put('kb-swing', { reps: 4 }, { tempoByRange: { reps: { heavy: 3.5 } } }),
        put('row', { calories: 3, meters: 41 }),
        put('run', { meters: 35 }),
        put('air-squat', { reps: 5 }, { id: 'eigene', name: 'Eigene', source: 'own' }),
      ]);
    old.close();
    const after = byId(await loadExercises(new WorkoutDb(name)));
    // Unveränderte Startübungen sind danach wieder genau der Startbestand.
    for (const id of ['air-squat', 'burpee-box-jump-over', 'run']) expect(after.get(id)).toEqual(start.get(id));
    expect(after.get('push-up')?.tempo).toEqual({ reps: 7 });
    expect(after.get('kb-swing')).toMatchObject({ tempo: start.get('kb-swing')?.tempo, tempoByRange: { reps: { heavy: 3.5 } } });
    expect(after.get('row')?.tempo).toEqual({ calories: start.get('row')?.tempo.calories, meters: 41 });
    expect(after.get('eigene')?.tempo).toEqual({ reps: 5 });
  });

  it('Update auf v28 (E-304): Standardübungen bekommen ihre Kategorien, Eigenes bleibt', async () => {
    const start = byId(START_EXERCISES);
    const name = `test-${++n}`;
    const old = new Dexie(name);
    old.version(27).stores({ ...V6, collections: 'id', modules: 'id' });
    const { categories, ...swing } = start.get('kb-swing') as Exercise;
    await old.table('exercises').bulkPut([
      { ...swing, cue: 'Eigener Hinweis' },
      { ...swing, id: 'eigene', name: 'Eigene', source: 'own' },
    ]);
    old.close();
    const after = byId(await loadExercises(new WorkoutDb(name)));
    expect(categories).toBeDefined();
    expect(after.get('kb-swing')).toEqual({ ...swing, categories, cue: 'Eigener Hinweis' });
    expect(after.get('eigene')?.categories).toBeUndefined();
  });

  it('Update auf v29 (E-305): Beispiele bekommen Beschreibung, Bewegungsstandard und Video, der Rest bleibt', async () => {
    const start = byId(START_EXERCISES);
    const name = `test-${++n}`;
    const old = new Dexie(name);
    old.version(28).stores({ ...V6, collections: 'id', modules: 'id' });
    const { description, standard, video, ...swing } = start.get('kb-swing') as Exercise;
    const own = { ...swing, id: 'eigene', name: 'Eigene', source: 'own' };
    await old.table('exercises').bulkPut([{ ...swing, cue: 'Eigener Hinweis' }, own, start.get('back-squat')]);
    old.close();
    const after = byId(await loadExercises(new WorkoutDb(name)));
    expect(description && standard && video).toBeTruthy();
    expect(after.get('kb-swing')).toEqual({ ...swing, description, standard, video, cue: 'Eigener Hinweis' });
    expect(after.get('eigene')).toEqual(own);
    expect(after.get('back-squat')).toEqual(start.get('back-squat'));
  });

  it('Update auf v20 (B-101): Pläne bekommen den Ort ihres Originals zurück, ein eigener bleibt', async () => {
    const name = `test-${++n}`;
    const old = new Dexie(name);
    old.version(19).stores({ ...V6, gear: 'id' });
    const w = { id: 'w1', name: 'Test', modules: [] };
    await old.table('workouts').put({ ...w, place: 'gym', status: 'saved', updatedAt: 1, v: 1 });
    const plan = (id: string, workout: object) => ({ id, date: '2026-12-20', workout, createdAt: 1, v: 1 });
    await old.table('plans').bulkPut([plan('a', w), plan('b', { ...w, place: 'box' }), plan('c', { ...w, id: 'fremd' })]);
    old.close();
    const db = new WorkoutDb(name);
    const places = (await loadPlans(db)).map((p) => [p.id, p.workout.place]);
    expect(places).toEqual([
      ['a', 'gym'],
      ['b', 'box'],
      ['c', undefined],
    ]);
  });

  it('E-183: ein geänderter Plan rechnet mit dem gespeicherten Stand, ein entfernter kommt nicht wieder', async () => {
    const db = fresh();
    const p = { id: 'p1', date: '2026-12-20', workout: { id: 'w1', name: 'Test', modules: [] }, createdAt: 1, v: 1 } as const;
    await savePlan(db, p);
    await Promise.all([
      updatePlan(db, 'p1', (x) => ({ ...x, date: '2026-12-21' })),
      updatePlan(db, 'p1', (x) => ({ ...x, workout: { ...x.workout, name: 'Kurz' } })),
    ]);
    expect(await loadPlans(db)).toEqual([{ ...p, date: '2026-12-21', workout: { ...p.workout, name: 'Kurz' } }]);
    await deletePlan(db, 'p1');
    await expect(updatePlan(db, 'p1', (x) => x)).rejects.toThrow();
    expect(await loadPlans(db)).toEqual([]);
  });

  it('B-060: schnelle Änderungen an einer Übung rechnen mit dem gespeicherten Stand', async () => {
    const db = fresh();
    await addMissingStandard(db);
    await Promise.all([
      updateExercise(db, 'pull-up', (e) => ({ ...e, bodyPct: 90 })),
      updateExercise(db, 'pull-up', (e) => ({ ...e, extras: ['band'] })),
    ]);
    expect((await loadExercises(db)).find((e) => e.id === 'pull-up')).toMatchObject({ bodyPct: 90, extras: ['band'] });
    await expect(updateExercise(db, 'weg', (e) => e)).rejects.toThrow(/nicht gefunden/);
  });

  it('Körpergewicht: ein Wert je Tag, späterer Eintrag am selben Tag ersetzt', async () => {
    const db = fresh();
    await saveBodyweight(db, { date: '2026-12-16', kg: 80.2 });
    await saveBodyweight(db, { date: '2026-12-16', kg: 80 });
    expect((await loadEquipment(db)).bodyweights).toEqual([{ date: '2026-12-16', kg: 80 }]);
    await expect(saveBodyweight(db, { date: '16.12.', kg: 80 })).rejects.toThrow(/ungültig/);
  });
});
