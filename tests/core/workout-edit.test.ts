import { describe, expect, it } from 'vitest';
import { newGear, newLocation } from '../../src/core/equipment/location';
import type { Exercise } from '../../src/core/library/exercise';
import type { Module } from '../../src/core/timer/model';
import {
  canShareCap,
  entryFrom,
  linkExercises,
  mapModule,
  moduleSec,
  move,
  newModule,
  newWorkout,
  patternReps,
  problems,
  withFormat,
  workoutSec,
} from '../../src/core/workout/edit';
import { StoredWorkoutSchema } from '../../src/core/workout/schema';

const ex = (over: Partial<Exercise> = {}): Exercise => ({
  id: 'kb-swing',
  name: 'KB Swing',
  primary: 'hinge',
  secondary: [{ pattern: 'core', factor: 0.5 }],
  measures: ['reps'],
  equipment: 'kettlebell',
  equipmentCount: 1,
  withWeights: true,
  unilateral: false,
  tempo: 5,
  weights: { heavy: 32, moderate: 22, light: 16 },
  mine: true,
  source: 'standard',
  v: 1,
  ...over,
});

const home = {
  ...newLocation('l', 'Home'),
  gear: [{ ...newGear('g', 'kettlebell'), load: { kind: 'fixed' as const, items: [16, 20, 24].map((kg) => ({ kg, count: 1 })) } }],
};

describe('Editor: Einträge vorbelegen', () => {
  it('Dosis aus der Messart, Last aus dem Bereich der Wdh, gerundet auf den Ort', () => {
    const e = entryFrom(ex(), 'e1', newModule('m'), home, 'Kettlebell');
    expect(e).toMatchObject({ exerciseId: 'kb-swing', measure: 'reps', dose: { mode: 'fixed', value: 10 }, equipment: 'Kettlebell' });
    // 10 Wdh → Moderate 22 kg → am Ort abgerundet 20 kg.
    expect(e.load).toEqual({ range: 'Moderate', kg: 20 });
    expect(entryFrom(ex(), 'e1', newModule('m'), undefined, undefined).load).toEqual({ range: 'Moderate', kg: 22 });
  });
  it('mit Schema folgt der Eintrag dem Schema, Bereich nach Ø Wdh (21-15-9 → 15 → Light)', () => {
    const m: Module = { ...newModule('m', 'Hauptteil', 'forTime'), schema: [21, 15, 9] };
    const e = entryFrom(ex(), 'e1', m, undefined, undefined);
    expect(e.dose).toEqual({ mode: 'schema', factor: 1 });
    expect(e.load?.range).toBe('Light');
  });
  it('ohne Arbeitsgewichte keine Last; einseitig mit Seitenablauf; Zeit-Übung 30 s', () => {
    const plank = entryFrom(
      ex({ withWeights: false, measures: ['seconds'], unilateral: true, sides: 'sequential' }),
      'e',
      newModule('m'),
      home,
      undefined,
    );
    expect(plank.load).toBeUndefined();
    expect(plank.sides).toBe('sequential');
    expect(plank.dose).toEqual({ mode: 'fixed', value: 30 });
  });
});

describe('Editor: verändern und prüfen', () => {
  it('Format wechseln behält Übungen und Schema, Pause leert sie', () => {
    const m: Module = {
      ...newModule('m', 'Hauptteil', 'forTime'),
      schema: [21, 15, 9],
      entries: [entryFrom(ex(), 'e', newModule('x'), undefined, undefined)],
    };
    expect(withFormat(m, 'amrap')).toMatchObject({ format: { kind: 'amrap' }, schema: [21, 15, 9] });
    expect(withFormat(m, 'amrap').entries).toHaveLength(1);
    const rest = withFormat(m, 'rest');
    expect(rest.entries).toEqual([]);
    expect(rest.schema).toBeUndefined();
  });
  it('verschiebt innerhalb der Grenzen', () => {
    expect(move([1, 2, 3], 0, 1)).toEqual([2, 1, 3]);
    expect(move([1, 2, 3], 2, 1)).toEqual([1, 2, 3]);
    expect(move([1, 2, 3], 0, -1)).toEqual([1, 2, 3]);
  });
  it('meldet, was zum Starten fehlt', () => {
    let w = newWorkout('w', 'm1', 0);
    expect(problems(w).map((p) => p.kind)).toEqual(['noName']);
    w = { ...w, name: 'Test', modules: [newModule('a', 'Hauptteil', 'forTime'), newModule('b', 'Finisher', 'amrapUntilCap')] };
    expect(problems(w).map((p) => p.kind)).toEqual(['noEntries', 'noCap']);
    w = mapModule(w, 'a', (m) => ({
      ...m,
      format: { kind: 'forTime', rounds: 3, capSec: 900 },
      entries: [{ id: 'e', name: 'X', measure: 'reps', dose: { mode: 'schema', factor: 1 } }],
    }));
    expect(canShareCap(w, 1)).toBe(true);
    expect(problems(w).map((p) => p.kind)).toEqual(['schemaWithoutSchema']);
    expect(StoredWorkoutSchema.safeParse(w).success).toBe(true);
  });
});

describe('Editor: Bilanz', () => {
  const byId = new Map([['kb-swing', ex()]]);
  it('feste Formate rechnen genau, For Time aus Tempo mit 40 % Pause, gedeckelt', () => {
    expect(moduleSec(newModule('m', 'Buy-in', 'intervals'), byId)).toBe(8 * 30 - 10);
    expect(moduleSec(newModule('m', 'Hauptteil', 'everyX'), byId)).toBe(600);
    const ft: Module = {
      ...newModule('m', 'Hauptteil', 'forTime'),
      entries: [{ id: 'e', exerciseId: 'kb-swing', name: 'KB Swing', measure: 'reps', dose: { mode: 'fixed', value: 30 } }],
    };
    // 3 Runden × 30 Wdh bei 5 Wdh je 10 s = 180 s Arbeit → 300 s mit Pausenanteil.
    expect(moduleSec(ft, byId)).toBeCloseTo(300);
    expect(moduleSec({ ...ft, format: { kind: 'forTime', rounds: 3, capSec: 240 } }, byId)).toBe(240);
  });
  it('Restzeit-AMRAP füllt das Cap, Übergänge zählen', () => {
    const ft: Module = {
      ...newModule('a', 'Hauptteil', 'forTime'),
      format: { kind: 'forTime', rounds: 1, capSec: 900 },
      transition: { kind: 'rest', sec: 60 },
      entries: [{ id: 'e', exerciseId: 'kb-swing', name: 'KB Swing', measure: 'reps', dose: { mode: 'fixed', value: 60 } }],
    };
    const w = { ...newWorkout('w', 'x', 0), name: 'T', modules: [ft, newModule('b', 'Finisher', 'amrapUntilCap')] };
    expect(workoutSec(w, byId)).toBe(900 + 60);
  });
  it('Wdh je Muster mit Nebenmuster-Faktor, AMRAP-Runden geschätzt', () => {
    const m: Module = {
      ...newModule('m', 'Hauptteil', 'forTime'),
      format: { kind: 'forTime', rounds: 2 },
      entries: [{ id: 'e', exerciseId: 'kb-swing', name: 'KB Swing', measure: 'reps', dose: { mode: 'fixed', value: 15 } }],
    };
    const w = { ...newWorkout('w', 'x', 0), modules: [m] };
    expect(Object.fromEntries(patternReps(w, byId))).toEqual({ hinge: 30, core: 15 });
    // AMRAP 5 min, eine Runde 15 Wdh = 30 s Arbeit = 50 s → 6 Runden.
    const a = { ...m, format: { kind: 'amrap' as const, durationSec: 300 } };
    expect(patternReps({ ...w, modules: [a] }, byId).get('hinge')).toBe(90);
  });
});

describe('Editor: Beispiele verknüpfen', () => {
  it('findet Übungen über Name und Alias, unbekannte bleiben ohne Verknüpfung', () => {
    const w = {
      ...newWorkout('w', 'm', 0),
      modules: [
        {
          ...newModule('m'),
          entries: [
            { id: 'a', name: 'KB swing', measure: 'reps' as const, dose: { mode: 'max' as const } },
            { id: 'b', name: 'Russian KB Swing', measure: 'reps' as const, dose: { mode: 'max' as const } },
            { id: 'c', name: 'Unbekannt', measure: 'reps' as const, dose: { mode: 'max' as const } },
          ],
        },
      ],
    };
    const linked = linkExercises(w, [ex({ aliases: ['Russian KB Swing'] })]);
    expect(linked.modules[0]?.entries.map((e) => e.exerciseId)).toEqual(['kb-swing', 'kb-swing', undefined]);
  });
});
