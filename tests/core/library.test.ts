import { describe, expect, it } from 'vitest';
import { type Exercise, ExerciseSchema, extrasOf, loadKindOf, parseExercise, targetKindsOf } from '../../src/core/library/exercise';
import { filterExercises, NO_FILTER } from '../../src/core/library/filter';
import { START_EXERCISES } from '../../src/core/library/start-exercises';

const ex = (over: Partial<Exercise>): Exercise => ({
  id: 'x',
  name: 'X',
  secondary: [],
  tempi: ['reps'],
  equipmentCount: 1,
  unilateral: false,
  tempo: { reps: 3 },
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

describe('Das Gerät entscheidet über Last und Zusatz (E-159)', () => {
  const byId = (id: string) => {
    const e = START_EXERCISES.find((x) => x.id === id);
    if (!e) throw new Error(`${id} fehlt`);
    return e;
  };
  it('Gewicht → Arbeitsgewichte, Körpergewicht → Zusatz, Ergometer → nur Tempo', () => {
    expect(['kb-swing', 'wall-ball', 'deadlift'].map((id) => loadKindOf(byId(id)))).toEqual(['weights', 'weights', 'weights']);
    expect(['pull-up', 'push-up', 'run', 'double-under'].map((id) => loadKindOf(byId(id)))).toEqual(['body', 'body', 'body', 'body']);
    expect(['airbike', 'row', 'skierg', 'bikeerg'].map((id) => loadKindOf(byId(id)))).toEqual(['none', 'none', 'none', 'none']);
  });
  it('Zusatz nur bei Körpergewicht, auch wenn am Ergometer einer gespeichert ist', () => {
    expect(extrasOf({ ...byId('airbike'), extras: ['vest'] })).toEqual([]);
    expect(extrasOf({ ...byId('kb-swing'), extras: ['vest'] })).toEqual([]);
    expect(extrasOf(byId('pull-up'))).toEqual(['dipBelt', 'vest', 'band']);
  });
  it('Startübungen: Tempo je Messart, Sekunden ohne Tempo', () => {
    expect(byId('row').tempo).toEqual({ calories: 3, meters: 35 });
    expect(byId('plank').tempo).toEqual({});
    expect(byId('kb-swing').tempo).toEqual({ reps: 4 });
  });
});

describe('Ziel-Tempo im Eintrag (E-160)', () => {
  it('bietet die Tempi außer Wdh an', () => {
    expect(targetKindsOf(ex({ tempi: ['reps', 'calories', 'split500'] }))).toEqual(['calories', 'split500']);
  });
  it('B-066: ein gespeichertes Ziel bleibt wählbar, auch wenn die Übung das Tempo nicht mehr hat oder fehlt', () => {
    expect(targetKindsOf(ex({ tempi: ['reps'] }), 'split500')).toEqual(['split500']);
    expect(targetKindsOf(undefined, 'pace')).toEqual(['pace']);
    expect(targetKindsOf(undefined)).toEqual([]);
  });
});

describe('Prüfung beim Einlesen', () => {
  it('weist Unsinn mit lesbarer Meldung zurück', () => {
    const r = parseExercise({ ...ex({}), tempo: { reps: -1 }, tempi: ['pace', 'split500'] });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/tempo|tempi/);
  });
});

describe('Suche und Filter', () => {
  const all = [
    ex({ id: 'a', name: 'Pull-up', primary: 'pullV', mine: true }),
    ex({ id: 'b', name: 'KB Swing', primary: 'hinge', secondary: [{ pattern: 'core', factor: 0.5 }], aliases: ['Kettlebell Swing'] }),
    ex({ id: 'c', name: 'Row', tempi: ['calories'] }),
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
