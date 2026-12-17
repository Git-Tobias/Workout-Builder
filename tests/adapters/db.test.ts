import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { addMissingStandard, loadExercises, saveExercise, WorkoutDb } from '../../src/adapters/db';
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
