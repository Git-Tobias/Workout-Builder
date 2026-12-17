import { describe, expect, it } from 'vitest';
import { type Exercise, ExerciseSchema, parseExercise } from '../../src/core/library/exercise';
import { filterExercises, NO_FILTER } from '../../src/core/library/filter';
import { START_EXERCISES } from '../../src/core/library/start-exercises';

const ex = (over: Partial<Exercise>): Exercise => ({
  id: 'x',
  name: 'X',
  secondary: [],
  measures: ['reps'],
  equipmentCount: 1,
  withWeights: false,
  unilateral: false,
  tempo: 3,
  mine: false,
  source: 'standard',
  v: 1,
  ...over,
});

describe('Startbibliothek (M2.1)', () => {
  it('besteht aus gültigen Steckbriefen mit eindeutigen Kennungen und Namen', () => {
    for (const e of START_EXERCISES) expect(ExerciseSchema.safeParse(e).success, e.name).toBe(true);
    expect(new Set(START_EXERCISES.map((e) => e.id)).size).toBe(START_EXERCISES.length);
    expect(new Set(START_EXERCISES.map((e) => e.name.toLowerCase())).size).toBe(START_EXERCISES.length);
    expect(START_EXERCISES.length).toBeGreaterThanOrEqual(60);
  });
  it('gibt jeder Übung außer Ergometern ein Hauptmuster (E-027)', () => {
    const ergs = START_EXERCISES.filter((e) => !e.primary).map((e) => e.equipment);
    expect(ergs.sort()).toEqual(['airbike', 'bikeErg', 'rower', 'skiErg']);
  });
  it('hat Seitenablauf genau bei einseitigen Übungen (E-127)', () => {
    for (const e of START_EXERCISES) expect(e.unilateral, e.name).toBe(e.sides !== undefined);
  });
  it('setzt Double als Anzahl 2 am selben Gerät, nicht als eigenes Gerät (E-127)', () => {
    const d = START_EXERCISES.find((e) => e.id === 'double-kb-swing');
    expect(d).toMatchObject({ equipment: 'kettlebell', equipmentCount: 2 });
  });
});

describe('Prüfung beim Einlesen', () => {
  it('weist Unsinn mit lesbarer Meldung zurück', () => {
    const r = parseExercise({ ...ex({}), tempo: -1, measures: [] });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/tempo|measures/);
  });
});

describe('Suche und Filter', () => {
  const all = [
    ex({ id: 'a', name: 'Pull-up', primary: 'pullV', mine: true }),
    ex({ id: 'b', name: 'KB Swing', primary: 'hinge', secondary: [{ pattern: 'core', factor: 0.5 }], aliases: ['Kettlebell Swing'] }),
    ex({ id: 'c', name: 'Row', measures: ['calories'] }),
    ex({ id: 'd', name: 'American KB Swing', primary: 'hinge' }),
  ];
  const names = (f: Partial<typeof NO_FILTER>) => filterExercises(all, { ...NO_FILTER, ...f }).map((e) => e.name);
  it('findet ohne Bindestrich und über Aliase', () => {
    expect(names({ query: 'pullup' })).toEqual(['Pull-up']);
    expect(names({ query: 'kettlebell' })).toEqual(['KB Swing']);
  });
  it('setzt Treffer am Namensanfang nach vorn', () => {
    expect(names({ query: 'kb' })).toEqual(['KB Swing', 'American KB Swing']);
  });
  it('filtert nach Haupt- und Nebenmuster und nach „Meine Übungen“', () => {
    expect(names({ families: ['core'] })).toEqual(['KB Swing']);
    expect(names({ families: ['pull'] })).toEqual(['Pull-up']);
    expect(names({ mine: true })).toEqual(['Pull-up']);
  });
});
