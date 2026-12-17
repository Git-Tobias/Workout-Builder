import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import {
  addMissingStandard,
  deleteLocation,
  loadEquipment,
  loadExercises,
  saveBodyweight,
  saveExercise,
  saveLocation,
  setActiveLocation,
  WorkoutDb,
} from '../../src/adapters/db';
import { newLocation } from '../../src/core/equipment/location';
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
    await saveLocation(db, newLocation('a', 'Home Gym'));
    await saveLocation(db, newLocation('b', 'Box'));
    await setActiveLocation(db, 'a');
    await db.locations.put({ id: 'kaputt' } as never);
    let data = await loadEquipment(db);
    expect(data.locations.map((l) => l.name)).toEqual(['Box', 'Home Gym']);
    expect(data.activeId).toBe('a');
    await expect(saveLocation(db, { ...newLocation('c', 'X'), name: '' })).rejects.toThrow(/ungültig/);
    // Wird der aktive Ort gelöscht, rückt ein anderer nach; ohne Orte gibt es keinen aktiven.
    await deleteLocation(db, 'a');
    data = await loadEquipment(db);
    expect(data.activeId).toBeDefined();
    expect(data.activeId).not.toBe('a');
    await db.locations.clear();
    await deleteLocation(db, data.activeId ?? '');
    expect((await loadEquipment(db)).activeId).toBeUndefined();
  });
  it('Körpergewicht: ein Wert je Tag, späterer Eintrag am selben Tag ersetzt', async () => {
    const db = fresh();
    await saveBodyweight(db, { date: '2026-12-16', kg: 80.2 });
    await saveBodyweight(db, { date: '2026-12-16', kg: 80 });
    expect((await loadEquipment(db)).bodyweights).toEqual([{ date: '2026-12-16', kg: 80 }]);
    await expect(saveBodyweight(db, { date: '16.12.', kg: 80 })).rejects.toThrow(/ungültig/);
  });
});
