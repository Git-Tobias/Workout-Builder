import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { describe, expect, it } from 'vitest';
import {
  addMissingStandard,
  deleteLocation,
  loadEquipment,
  loadExercises,
  saveBodyweight,
  saveEquipment,
  saveExercise,
  savePlace,
  setActiveLocation,
  WorkoutDb,
} from '../../src/adapters/db';
import { builtinDef, newPlace } from '../../src/core/equipment/catalog';
import { BUILTIN, newGear } from '../../src/core/equipment/location';
import { START_EXERCISES } from '../../src/core/library/start-exercises';

let n = 0;
const fresh = () => new WorkoutDb(`test-${++n}`);

describe('Lokale Datenbank', () => {
  it('legt die Startbibliothek an und ergänzt später nur Fehlendes', async () => {
    const db = fresh();
    expect(await addMissingStandard(db)).toBe(START_EXERCISES.length);
    const swing = (await loadExercises(db)).find((e) => e.id === 'kb-swing');
    if (!swing) throw new Error('KB Swing fehlt');
    // Eigene Änderung bleibt nach einem Update der Startbibliothek erhalten.
    await saveExercise(db, { ...swing, tempo: 5, cue: 'eigener Hinweis' });
    expect(await addMissingStandard(db)).toBe(0);
    expect((await loadExercises(db)).find((e) => e.id === 'kb-swing')).toMatchObject({ tempo: 5, cue: 'eigener Hinweis' });
  });
  it('lässt ungültige Einträge beim Lesen aus und speichert nichts Ungültiges', async () => {
    const db = fresh();
    await db.exercises.put({ id: 'kaputt' } as never);
    expect(await loadExercises(db)).toEqual([]);
    const first = START_EXERCISES[0];
    if (!first) throw new Error('leer');
    await expect(saveExercise(db, { ...first, name: '' })).rejects.toThrow(/ungültig/);
  });
});

describe('Ausstattung in der Datenbank (M2.3b)', () => {
  it('speichert Orte geprüft, liest Ungültiges nicht ein und hält den aktiven Ort gültig', async () => {
    const db = fresh();
    await savePlace(db, newPlace('a', 'Home Gym'));
    await savePlace(db, newPlace('b', 'Box'));
    await setActiveLocation(db, 'a');
    await db.locations.put({ id: 'kaputt' } as never);
    let data = await loadEquipment(db);
    expect(data.locations.map((l) => l.name)).toEqual(['Box', 'Home Gym']);
    expect(data.activeId).toBe('a');
    await expect(savePlace(db, { ...newPlace('c', 'X'), name: '' })).rejects.toThrow(/ungültig/);
    await expect(savePlace(db, { ...newPlace('c', 'X'), rules: [['nur-eins']] })).rejects.toThrow(/ungültig/);
    // Wird der aktive Ort gelöscht, rückt ein anderer nach; ohne Orte gibt es keinen aktiven.
    await deleteLocation(db, 'a');
    data = await loadEquipment(db);
    expect(data.activeId).toBeDefined();
    expect(data.activeId).not.toBe('a');
    await db.locations.clear();
    await deleteLocation(db, data.activeId ?? '');
    expect((await loadEquipment(db)).activeId).toBeUndefined();
  });
  it('übernimmt alte Orte beim Update in Katalog und Orte (E-151)', async () => {
    const name = `test-${++n}`;
    const old = new Dexie(name);
    old.version(6).stores({
      exercises: 'id, name',
      locations: 'id',
      bodyweights: 'date',
      settings: 'key',
      workouts: 'id, updatedAt',
      history: 'id, workoutId, endedAt',
      plans: 'id, date',
      goals: 'week',
    });
    const run = START_EXERCISES.find((e) => e.id === 'run');
    if (!run) throw new Error('Run fehlt');
    const { equipment: _, ...oldRun } = run;
    await old.table('exercises').put(oldRun);
    const kb = { ...newGear('g', 'kettlebell'), load: { kind: 'fixed' as const, items: [{ kg: 16, count: 2 }] } };
    await old.table('locations').put({ id: 'h', name: 'Home Gym', plates: [{ kg: 5, count: 2 }], gear: [kb], v: 1 });
    old.close();
    const data = await loadEquipment(new WorkoutDb(name));
    expect(data.defs).toHaveLength(BUILTIN.length);
    expect(data.places[0]?.gear.map((g) => g.gear)).toEqual(['eq-kettlebell', 'eq-plates']);
    expect(data.locations[0]?.plates).toEqual([{ kg: 5, count: 2 }]);
    expect(data.locations[0]?.gear[0]?.load).toEqual(kb.load);
    expect((await loadExercises(new WorkoutDb(name))).find((e) => e.id === 'run')?.equipment).toBe('run');
    // Geändertes Eingebautes wird gespeichert und gewinnt über die Vorgabe.
    const db = new WorkoutDb(name);
    await saveEquipment(db, { defs: [{ ...builtinDef('rower'), hidden: true }] });
    expect((await loadEquipment(db)).defs.find((d) => d.id === 'eq-rower')?.hidden).toBe(true);
  });
  it('Körpergewicht: ein Wert je Tag, späterer Eintrag am selben Tag ersetzt', async () => {
    const db = fresh();
    await saveBodyweight(db, { date: '2026-12-16', kg: 80.2 });
    await saveBodyweight(db, { date: '2026-12-16', kg: 80 });
    expect((await loadEquipment(db)).bodyweights).toEqual([{ date: '2026-12-16', kg: 80 }]);
    await expect(saveBodyweight(db, { date: '16.12.', kg: 80 })).rejects.toThrow(/ungültig/);
  });
});
