import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import {
  addMissingStandard,
  loadCollections,
  loadEquipment,
  loadExercises,
  loadGoals,
  loadHistory,
  loadModules,
  loadPlans,
  loadWorkouts,
  saveBodyweight,
  saveCollection,
  saveExercise,
  saveGoals,
  saveModule,
  savePlace,
  savePlan,
  saveWorkout,
  WorkoutDb,
} from '../../src/adapters/db';
import { addTestData, removeTestData, testDataDate } from '../../src/adapters/test-data';
import { testData } from '../../src/app/test-data/build';
import { newPlace } from '../../src/core/equipment/catalog';
import { newModule, newWorkout } from '../../src/core/workout/edit';
import { planWorkout } from '../../src/core/workout/plan';
import { toSaved } from '../../src/core/workout/saved-module';

// Testdaten (E-241), Sätze aus docs/spezifikation/profil.md.
const TODAY = '2026-12-25';
let n = 0;
async function fresh() {
  const db = new WorkoutDb(`testdaten-${++n}`);
  await addMissingStandard(db);
  return db;
}
async function all(db: WorkoutDb) {
  const { locations, bodyweights } = await loadEquipment(db);
  const rows = { workouts: await loadWorkouts(db), plans: await loadPlans(db), history: await loadHistory(db), goals: await loadGoals(db) };
  return {
    ...rows,
    collections: await loadCollections(db),
    modules: await loadModules(db),
    locations,
    bodyweights,
    exercises: await loadExercises(db),
  };
}
async function load(db: WorkoutDb) {
  const rows = testData({ today: TODAY, exercises: await loadExercises(db), bodyweight: undefined, holdPrepSec: 3 });
  await addTestData(db, TODAY, rows);
  return rows;
}

describe('Testdaten in der Datenbank', () => {
  it('kommen auf einmal und gehen ganz wieder, auch Geändertes', async () => {
    const db = await fresh();
    const before = await all(db);
    expect(await testDataDate(db)).toBeUndefined();
    const rows = await load(db);
    expect(await testDataDate(db)).toBe(TODAY);
    const now = await all(db);
    expect(now.workouts).toHaveLength(rows.workouts.length);
    expect(now.history).toHaveLength(rows.history.length);
    expect(now.plans).toHaveLength(rows.plans.length);
    expect(now.collections).toEqual([...rows.collections].sort((a, b) => a.name.localeCompare(b.name, 'de')));
    expect(now.modules).toHaveLength(rows.modules.length);
    expect([now.goals.length, now.locations.length, now.bodyweights.length]).toEqual([8, 3, 4]);
    const first = now.workouts[0];
    if (!first) throw new Error('leer');
    await saveWorkout(db, { ...first, name: 'Umbenannt' });
    // Ein Test-Workout, das man selbst eingeplant hat, geht mit.
    await savePlan(db, planWorkout(first, TODAY, 'mein-plan', 1));
    await removeTestData(db);
    expect(await all(db)).toEqual(before);
    expect(await testDataDate(db)).toBeUndefined();
  });

  it('lassen Eigenes, wie es ist', async () => {
    const db = await fresh();
    const mine = { ...newWorkout('meins', 'Meins', 1), status: 'saved' as const };
    await saveWorkout(db, mine);
    await savePlan(db, planWorkout(mine, TODAY, 'mein-plan', 1));
    await savePlace(db, newPlace('mein-ort', 'Keller'));
    await saveBodyweight(db, { date: '2026-12-01', kg: 70 });
    await saveGoals(db, [{ week: '2026-12-21', atp: 'Meine Woche', patterns: {}, v: 1 }]);
    const swing = (await loadExercises(db)).find((e) => e.id === 'kb-swing');
    if (!swing) throw new Error('KB Swing fehlt');
    await saveExercise(db, { ...swing, weights: { heavy: 40, moderate: 36, light: 32, volume: 28 } });
    await saveCollection(db, { id: 'meine', name: 'tests', workouts: ['meins'], v: 1 });
    await saveModule(db, toSaved('meins', newModule('m', 'Warm-up'), 'ganzer körper'));
    const before = await all(db);
    await load(db);
    const now = await all(db);
    // Den Namen gibt es schon: Die eigene Sammlung bleibt allein. Ein Test-Workout darin geht mit.
    expect(now.collections.map((c) => c.name)).toEqual(['Hyrox-Vorbereitung', 'tests', 'Urlaub']);
    expect(now.modules.filter((m) => m.module.title.toLowerCase() === 'ganzer körper').map((m) => m.id)).toEqual(['meins']);
    await saveCollection(db, { id: 'meine', name: 'tests', workouts: ['meins', 'test-w-park'], v: 1 });
    expect(now.bodyweights).toEqual(before.bodyweights);
    expect(now.goals.find((g) => g.week === '2026-12-21')?.atp).toBe('Meine Woche');
    expect(now.exercises.find((e) => e.id === 'kb-swing')?.weights?.heavy).toBe(40);
    await removeTestData(db);
    expect(await all(db)).toEqual(before);
  });

  it('zweimal geladen, zum Beispiel in zwei Fenstern, gehen sie trotzdem ganz wieder', async () => {
    const db = await fresh();
    const before = await all(db);
    await Promise.all([load(db), load(db)]);
    await removeTestData(db);
    expect(await all(db)).toEqual(before);
  });
});
