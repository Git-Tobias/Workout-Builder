import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import {
  addMissingStandard,
  deleteCollection,
  deleteWorkout,
  loadCollections,
  loadExercises,
  loadWorkouts,
  resetStandardExercises,
  saveCollection,
  saveExercise,
  saveWorkout,
  updateCollection,
  WorkoutDb,
} from '../../src/adapters/db';
import { blankExercise } from '../../src/core/library/edit';
import type { Exercise } from '../../src/core/library/exercise';
import { START_EXERCISES } from '../../src/core/library/start-exercises';
import { type Collection, withMember } from '../../src/core/workout/collection';
import { newWorkout } from '../../src/core/workout/edit';

let n = 0;
const fresh = () => new WorkoutDb(`sammlungen-${++n}`);
const collection = (id: string, name: string, workouts: string[]): Collection => ({ id, name, workouts, v: 1 });

describe('Eigene Sammlungen in der Datenbank (E-272)', () => {
  it('stehen nach Name da; schnelle Änderungen überschreiben sich nicht', async () => {
    const db = fresh();
    await saveCollection(db, collection('1', 'Urlaub', []));
    await saveCollection(db, collection('2', 'Ärger', []));
    await Promise.all(['a', 'b', 'c'].map((w) => updateCollection(db, '1', (c) => withMember(c, w, true))));
    expect((await loadCollections(db)).map((c) => [c.name, c.workouts.length])).toEqual([
      ['Ärger', 0],
      ['Urlaub', 3],
    ]);
    await expect(updateCollection(db, 'fehlt', (c) => c)).rejects.toThrow(/nicht gefunden/);
    await expect(saveCollection(db, collection('3', '', []))).rejects.toThrow(/ungültig/);
  });

  it('gelöschtes Workout verschwindet aus allen, gelöschte Sammlung lässt die Workouts stehen', async () => {
    const db = fresh();
    for (const id of ['a', 'b']) await saveWorkout(db, newWorkout(id, 'm', 1));
    await saveCollection(db, collection('1', 'Urlaub', ['a', 'std-fran', 'b']));
    await saveCollection(db, collection('2', 'Tests', ['a']));
    // Unlesbares bleibt gespeichert, wie es ist (B-158), und hält nichts auf.
    await db.collections.put({ id: 'kaputt' } as never);
    await deleteWorkout(db, 'a');
    expect((await loadCollections(db)).map((c) => c.workouts)).toEqual([[], ['std-fran', 'b']]);
    expect(await db.collections.get('kaputt')).toEqual({ id: 'kaputt' });
    await deleteCollection(db, '1');
    expect((await loadWorkouts(db)).map((w) => w.id)).toEqual(['b']);
  });
});

describe('Alle Standardübungen zurücksetzen (E-273)', () => {
  it('Geändertes ist wieder Standard, Gewichte, 1RM und Tempo bleiben, Eigenes auch', async () => {
    const db = fresh();
    await addMissingStandard(db);
    const std = START_EXERCISES.find((e) => e.id === 'kb-swing') as Exercise;
    const mine = { ...blankExercise('meine'), name: 'Meine Übung', cue: 'bleibt' };
    const weights = { heavy: 40, moderate: 36 };
    await saveExercise(db, { ...std, name: 'Schwung', cue: 'anders', patterns: ['squat'], tempo: { reps: 5 }, weights });
    await saveExercise(db, mine);
    await resetStandardExercises(db);
    const now = await loadExercises(db);
    expect(now).toHaveLength(START_EXERCISES.length + 1);
    expect(now.find((e) => e.id === 'kb-swing')).toEqual({ ...std, tempo: { reps: 5 }, weights });
    expect(now.find((e) => e.id === 'meine')).toEqual(mine);
  });
});
