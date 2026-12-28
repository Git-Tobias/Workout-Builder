import 'fake-indexeddb/auto';
import { describe, expect, it, vi } from 'vitest';
import { deleteModule, loadModules, saveModule, WorkoutDb } from '../../src/adapters/db';
import { newModule } from '../../src/core/workout/edit';
import { toSaved } from '../../src/core/workout/saved-module';

let n = 0;
const fresh = () => new WorkoutDb(`module-${++n}`);
const saved = (id: string, name: string) => toSaved(id, newModule(`m-${id}`, 'Warm-up'), name);

describe('Gespeicherte Module in der Datenbank (E-285)', () => {
  it('stehen nach Name da, gleiche Kennung ersetzt, Gelöschtes ist weg', async () => {
    const db = fresh();
    for (const [id, name] of [
      ['1', 'Rudern'],
      ['2', 'Ärmel hoch'],
    ] as const)
      await saveModule(db, saved(id, name));
    expect((await loadModules(db)).map((m) => m.module.title)).toEqual(['Ärmel hoch', 'Rudern']);
    await saveModule(db, saved('1', 'Laufen'));
    expect((await loadModules(db)).map((m) => m.module.title)).toEqual(['Ärmel hoch', 'Laufen']);
    await deleteModule(db, '2');
    expect((await loadModules(db)).map((m) => m.id)).toEqual(['1']);
  });

  it('Ungültiges kommt nicht hinein, Unlesbares wird gemeldet und bleibt', async () => {
    const db = fresh();
    await expect(saveModule(db, saved('1', ''))).rejects.toThrow(/ungültig/);
    db.onUnreadable = vi.fn();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    await db.modules.put({ id: 'kaputt' } as never);
    expect(await loadModules(db)).toEqual([]);
    expect(db.onUnreadable).toHaveBeenCalledWith('modules', 1);
    expect(await db.modules.get('kaputt')).toEqual({ id: 'kaputt' });
  });
});
