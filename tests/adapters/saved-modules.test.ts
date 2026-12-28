import 'fake-indexeddb/auto';
import { describe, expect, it, vi } from 'vitest';
import { deleteModule, loadModules, renameModule, saveModule, WorkoutDb } from '../../src/adapters/db';
import { newModule } from '../../src/core/workout/edit';
import { toSaved } from '../../src/core/workout/saved-module';

let n = 0;
const fresh = () => new WorkoutDb(`module-${++n}`);
const saved = (id: string, name: string) => toSaved(id, newModule(`m-${id}`, 'Warm-up'), name);

describe('Gespeicherte Module in der Datenbank (E-285)', () => {
  it('stehen nach Name da, Gelöschtes ist weg', async () => {
    const db = fresh();
    for (const [id, name] of [
      ['1', 'Rudern'],
      ['2', 'Ärmel hoch'],
    ] as const)
      await saveModule(db, saved(id, name));
    expect((await loadModules(db)).map((m) => m.module.title)).toEqual(['Ärmel hoch', 'Rudern']);
    await deleteModule(db, '2');
    expect((await loadModules(db)).map((m) => m.id)).toEqual(['1']);
  });

  it('gleicher Name ersetzt, auch wenn zweimal zugleich gespeichert wird (B-257)', async () => {
    const db = fresh();
    await Promise.all([saveModule(db, saved('1', 'Rudern')), saveModule(db, saved('2', 'rudern'))]);
    const [only, ...more] = await loadModules(db);
    expect([only?.id, only?.module.title, more.length]).toEqual(['1', 'rudern', 0]);
    // Was vorher da war, kommt zurück; damit lässt es sich wiederherstellen.
    const was = await saveModule(db, saved('3', 'RUDERN'));
    expect(was).toEqual({ id: '1', before: only });
    if (was.before) await saveModule(db, was.before);
    expect(await loadModules(db)).toEqual([only]);
    expect(await saveModule(db, saved('4', 'Laufen'))).toEqual({ id: '4', before: undefined });
  });

  it('umbenennen rechnet mit dem gespeicherten Stand und legt Gelöschtes nicht wieder an', async () => {
    const db = fresh();
    await saveModule(db, saved('1', 'Rudern'));
    await renameModule(db, '1', ' Laufen ');
    expect((await loadModules(db)).map((m) => [m.id, m.module.title])).toEqual([['1', 'Laufen']]);
    // Auch aus zwei Fenstern zugleich trägt nur eines den Namen (B-257).
    await saveModule(db, saved('2', 'Seil'));
    const both = await Promise.allSettled(['1', '2'].map((id) => renameModule(db, id, 'Neu')));
    expect(both.map((r) => r.status)).toEqual(['fulfilled', 'rejected']);
    expect((await loadModules(db)).map((m) => m.module.title)).toEqual(['Neu', 'Seil']);
    await renameModule(db, '1', 'NEU');
    await deleteModule(db, '2');
    await deleteModule(db, '1');
    await expect(renameModule(db, '1', 'Rudern')).rejects.toThrow(/nicht gefunden/);
    expect(await loadModules(db)).toEqual([]);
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
