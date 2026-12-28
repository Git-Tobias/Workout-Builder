import { describe, expect, it } from 'vitest';
import type { Format, Module } from '../../src/core/timer/model';
import { newModule, newWorkout } from '../../src/core/workout/edit';
import {
  canSave,
  findNamed,
  groupByRole,
  insertModule,
  parseSavedModule,
  roleOf,
  type SavedModule,
  toSaved,
} from '../../src/core/workout/saved-module';
import type { StoredWorkout } from '../../src/core/workout/schema';

// Gespeicherte Module (E-285), Sätze aus docs/spezifikation/bibliothek.md „Module speichern“.
const entry = { id: 'e1', name: 'Air Squat', measure: 'reps', dose: { mode: 'fixed', value: 10 }, note: 'tief' } as const;
const mod = (id: string, role = 'Hauptteil', over: Partial<Module> = {}): Module => ({ ...newModule(id, role), entries: [entry], ...over });
const workout = (...modules: Module[]): StoredWorkout => ({ ...newWorkout('w', 'x', 1), modules });
const rest = newModule('p', '', 'rest');
const untilCap = (id: string) => mod(id, 'Hauptteil', { format: { kind: 'amrapUntilCap' } });
let n = 0;
const newId = () => `neu-${++n}`;
/** Kennungen nach dem Einsetzen, die Kopie heißt „neu“. */
const placedIn = (w: StoredWorkout, m: Module) => {
  const r = insertModule(w, m, newId);
  return r.workout.modules.map((x) => (x.id === r.id ? 'neu' : x.id)).join(' ');
};

describe('Module speichern', () => {
  it('geht für jede Rolle und jeden Timer mit Übungen, nicht bei Pause, leer und „AMRAP in der Restzeit“', () => {
    const formats: Format[] = [
      { kind: 'forTime', rounds: 3 },
      { kind: 'amrap', durationSec: 600 },
      { kind: 'everyX', intervalSec: 60, rounds: 10 },
      { kind: 'intervals', workSec: 20, restSec: 10, rounds: 8, skipLastRest: true },
    ];
    for (const format of formats) expect(canSave(mod('a', 'Finisher', { format })), format.kind).toBe(true);
    for (const m of [rest, newModule('leer'), untilCap('u')]) expect(canSave(m), m.format.kind).toBe(false);
  });

  it('nimmt alles mit, nur nicht den Übergang; der Name ist der eigene Titel', () => {
    const m = mod('a', 'Warm-up', { title: 'alt', schema: [21, 15, 9], transition: { kind: 'rest', sec: 60 } });
    const s = toSaved('s', m, ' Ganzer Körper ');
    expect(s).toEqual({ id: 's', module: { ...m, title: 'Ganzer Körper', transition: { kind: 'direct' } }, v: 1 });
    expect(parseSavedModule(s)).toEqual({ ok: true, value: s });
    for (const name of ['', ' ', 'x'.repeat(61)]) expect(parseSavedModule(toSaved('s', m, name)).ok).toBe(false);
  });

  it('gleicher Name heißt gleich, egal wie groß geschrieben', () => {
    const list = [toSaved('1', mod('a'), 'Ganzer Körper')];
    expect(findNamed(list, ' ganzer körper ')?.id).toBe('1');
    expect(findNamed(list, 'Ganzer')).toBeUndefined();
  });

  it('steht nach Rolle da, leere Gruppen fehlen, unbekannte Rollen unter Hauptteil', () => {
    const list: SavedModule[] = [
      toSaved('1', mod('a', 'Cool-down'), 'A'),
      toSaved('2', mod('b', 'Timer'), 'B'),
      toSaved('3', mod('c', 'Warm-up'), 'C'),
      toSaved('4', mod('d'), 'D'),
    ];
    expect(groupByRole(list).map((g) => [g.role, g.list.map((s) => s.id).join()])).toEqual([
      ['Warm-up', '3'],
      ['Hauptteil', '2,4'],
      ['Cool-down', '1'],
    ]);
    expect(roleOf(rest)).toBe('Hauptteil');
  });
});

describe('Module einsetzen', () => {
  it('kommt als Kopie mit neuen Kennungen, das Gespeicherte bleibt', () => {
    const m = mod('a', 'Warm-up', { title: 'Ganzer Körper' });
    const { workout: w, id } = insertModule(workout(mod('b')), m, newId);
    const copy = w.modules[0];
    expect(copy).toEqual({ ...m, id, entries: [{ ...entry, id: copy?.entries[0]?.id }] });
    expect([copy?.id, copy?.entries[0]?.id]).not.toContain('a');
    expect(copy?.entries[0]?.id).not.toBe('e1');
  });

  it('nach der Rolle an der passenden Stelle', () => {
    const w = workout(mod('warm', 'Warm-up'), mod('eins'), rest, mod('zwei'), mod('fin', 'Finisher'), mod('cool', 'Cool-down'));
    expect(placedIn(w, mod('a', 'Warm-up'))).toBe('warm neu eins p zwei fin cool');
    expect(placedIn(w, mod('a', 'Buy-in'))).toBe('warm neu eins p zwei fin cool');
    expect(placedIn(w, mod('a'))).toBe('warm eins p zwei neu fin cool');
    expect(placedIn(w, mod('a', 'Buy-out'))).toBe('warm eins p zwei fin neu cool');
    expect(placedIn(w, mod('a', 'Cool-down'))).toBe('warm eins p zwei fin cool neu');
    expect(placedIn(workout(mod('b')), mod('a', 'Warm-up'))).toBe('neu b');
    expect(placedIn(workout(), mod('a'))).toBe('neu');
  });

  it('nie zwischen ein Modul und seinen „AMRAP in der Restzeit“', () => {
    const buyIn = mod('in', 'Buy-in', { format: { kind: 'forTime', rounds: 1, capSec: 600 } });
    expect(placedIn(workout(buyIn, untilCap('u')), mod('a', 'Buy-in'))).toBe('in u neu');
  });

  it('ein unberührtes leeres Modul macht nur einem Hauptteil Platz', () => {
    const fresh = newWorkout('w', 'leer', 1);
    expect(placedIn(fresh, mod('a'))).toBe('neu');
    expect(placedIn(fresh, mod('a', 'Warm-up'))).toBe('neu leer');
    expect(placedIn(workout(mod('warm', 'Warm-up'), newModule('leer'), mod('cool', 'Cool-down')), mod('a'))).toBe('warm neu cool');
    // Ein leeres mit eigenem Timer ist gewollt und bleibt.
    expect(placedIn(workout({ ...newModule('uhr'), format: { kind: 'amrap', durationSec: 300 } }), mod('a'))).toBe('uhr neu');
  });
});
