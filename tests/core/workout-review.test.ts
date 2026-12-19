import { describe, expect, it } from 'vitest';
import type { Exercise } from '../../src/core/library/exercise';
import type { Entry, Module } from '../../src/core/timer/model';
import { newModule, newWorkout } from '../../src/core/workout/edit';
import {
  e1rmHints,
  maxRepsAt,
  offerFor,
  type RateItem,
  ReviewSchema,
  rateItems,
  targetRpe,
  verdictOf,
  withAccepted,
} from '../../src/core/workout/review';

// Testwerte allgemein, keine echten Lasten (E-007).
const base: Exercise = {
  id: 'x',
  name: 'X',
  primary: 'squat',
  secondary: [],
  measures: ['reps'],
  equipment: 'barbell',
  equipmentCount: 1,
  unilateral: false,
  tempo: { reps: 3 },
  mine: true,
  source: 'standard',
  v: 1,
};
const squat: Exercise = { ...base, id: 'front-squat', name: 'Front Squat', oneRm: { kg: 100, date: '2026-01-01' } };
const swing: Exercise = { ...base, id: 'kb-swing', name: 'KB Swing', primary: 'hinge', equipment: 'kettlebell' };
const { equipment: _, ...bodyweight } = base;
const pushup: Exercise = { ...bodyweight, id: 'push-up', name: 'Push-up', primary: 'pushH' };
const lib = new Map([squat, swing, pushup].map((e) => [e.id, e]));

const entry = (ex: Exercise, id: string, over: Partial<Entry> = {}): Entry => ({
  id,
  exerciseId: ex.id,
  name: ex.name,
  measure: 'reps',
  dose: { mode: 'fixed', value: 5 },
  ...over,
});
const mod = (kind: 'amrap' | 'forTime', entries: Entry[], schema?: number[]): Module => ({
  ...newModule(`m${entries.length}`, 'Hauptteil', kind),
  entries,
  ...(schema ? { schema } : {}),
});
const wo = (...modules: Module[]) => ({ ...newWorkout('w', 'x', 0), name: 'T', modules });

describe('Danach: Übungen mit Gewicht', () => {
  it('nur Übungen mit Arbeitsgewicht und Last, gleiche Übung + gleiches Gewicht nur einmal', () => {
    const w = wo(
      mod('amrap', [
        entry(swing, 'a', { dose: { mode: 'fixed', value: 10 }, load: { range: 'Moderate', kg: 24 } }),
        entry(pushup, 'b'),
        entry(swing, 'c', { dose: { mode: 'fixed', value: 15 }, load: { range: 'Light', kg: 12 } }),
      ]),
      mod('amrap', [entry(swing, 'd', { dose: { mode: 'fixed', value: 10 }, load: { range: 'Moderate', kg: 24 } })]),
    );
    const items = rateItems(w, lib);
    expect(items.map((i) => `${i.name} ${i.load.kg} ${i.range}`)).toEqual(['KB Swing 24 moderate', 'KB Swing 12 light']);
    expect(items[0]?.reps).toEqual([10, 10]);
  });

  it('Schema liefert alle Wdh je Satz', () => {
    const w = wo(mod('forTime', [entry(squat, 'a', { dose: { mode: 'schema', factor: 1 }, load: { range: 'Heavy', kg: 60 } })], [5, 3, 1]));
    expect(rateItems(w, lib)[0]?.reps).toEqual([5, 3, 1]);
  });
});

describe('Ziel-RPE', () => {
  it('ohne 1RM @7, mit 1RM aus der Nuzzo-Tabelle', () => {
    expect(targetRpe(swing, { kg: 24 }, 10)).toBe(7);
    // 85 % → Max ≈ 7,15 Wdh; 5 Wdh → RIR ≈ 2 → @8.
    expect(targetRpe(squat, { kg: 85 }, 5)).toBe(8);
    // 60 % → ≈ 19,5 Wdh; 5 Wdh → weit weg vom Versagen → untere Grenze @5.
    expect(targetRpe(squat, { kg: 60 }, 5)).toBe(5);
    // Weste/Band: kein Rechnen aus dem 1RM.
    expect(targetRpe(squat, { kg: 85, kind: 'added' }, 5)).toBe(7);
  });

  it('Max-Wdh werden zwischen den Stufen gemittelt', () => {
    expect(maxRepsAt(100)).toBe(1);
    expect(maxRepsAt(86.25)).toBeCloseTo((7.15 + 6.045) / 2);
    expect(maxRepsAt(10)).toBeCloseTo(35.75);
  });
});

describe('zu leicht / passt / zu schwer', () => {
  it('ab einer ganzen Stufe Abstand', () => {
    expect(verdictOf(6, 7)).toBe('light');
    expect(verdictOf(7, 7)).toBe('ok');
    expect(verdictOf(8, 7)).toBe('heavy');
  });
});

const item = (over: Partial<RateItem> = {}): RateItem => ({
  key: 'k',
  exerciseId: 'kb-swing',
  name: 'KB Swing',
  range: 'moderate',
  load: { kg: 24 },
  reps: [10],
  targetRpe: 7,
  ...over,
});

describe('Steigern und Senken', () => {
  it('nächstes vorhandenes Gewicht am Ort, ohne Ausstattung ±2,5 kg', () => {
    expect(offerFor(item(), 'light', [12, 16, 24, 28, 32])).toMatchObject({ from: 24, to: 28, direction: 'up', range: 'moderate' });
    expect(offerFor(item(), 'heavy', [12, 16, 24, 28])).toMatchObject({ to: 16, direction: 'down' });
    expect(offerFor(item(), 'light', undefined, 2.5)).toMatchObject({ to: 26.5 });
    expect(offerFor(item(), 'ok', [28])).toBeUndefined();
  });

  it('kein Angebot am Ende der Ausstattung, Band umgekehrt', () => {
    expect(offerFor(item(), 'light', [16, 24])).toBeUndefined();
    expect(offerFor(item({ load: { kg: 2.5 } }), 'heavy', undefined, 2.5)).toBeUndefined();
    // B-027: Kettlebell ohne Ausstattung am Ort: kein „24 → 26,5 kg“, so eine KB gibt es nicht.
    expect(offerFor(item(), 'light')).toBeUndefined();
    // Band: zu leicht → weniger Hilfe → leichteres Band.
    expect(offerFor(item({ load: { kg: 20, kind: 'assist' } }), 'light', [10, 20, 30])).toMatchObject({ to: 10, direction: 'down' });
  });
});

describe('e1RM-Prüfung', () => {
  const sq = (over: Partial<RateItem> = {}) =>
    item({ key: 's', exerciseId: 'front-squat', name: 'Front Squat', range: 'heavy', load: { kg: 90 }, reps: [5], ...over });

  it('nur nach oben, aus Wdh + RIR, auf 2,5 kg abgerundet', () => {
    // 5 Wdh @8 → 7 Wdh → 85 % → 90 / 0,85 = 105,9 → 105.
    expect(e1rmHints([sq()], { rpe: { s: 8 } }, lib)).toEqual([{ exerciseId: 'front-squat', from: 100, to: 105, reps: 5, kg: 90, rpe: 8 }]);
    // 80 kg reicht nicht über 100.
    expect(e1rmHints([sq({ load: { kg: 80 } })], { rpe: { s: 8 } }, lib)).toEqual([]);
  });

  it('ohne Ist-RPE RIR 0, Singles nur mit RPE, über 12 Wdh nie', () => {
    // 5 Wdh ohne RPE → 85 % … 87,5 %: 90 / 0,875 = 102,8 → 102,5.
    expect(e1rmHints([sq()], { rpe: {} }, lib)[0]?.to).toBe(102.5);
    expect(e1rmHints([sq({ reps: [1] })], { rpe: {} }, lib)).toEqual([]);
    expect(e1rmHints([sq({ reps: [15], load: { kg: 99 } })], { rpe: { s: 5 } }, lib)).toEqual([]);
  });

  it('kleinste Wdh-Zahl zählt, ohne 1RM keine Prüfung, Weste nicht', () => {
    // 5-3-1 @9: kleinste ist 1 (mit RPE erlaubt) → 2 Wdh → 97,5 % → 92,3 → 92,5, nicht über 100.
    expect(e1rmHints([sq({ reps: [5, 3, 1] })], { rpe: { s: 9 } }, lib)).toEqual([]);
    expect(e1rmHints([item({ load: { kg: 99 } })], { rpe: { k: 6 } }, lib)).toEqual([]);
    expect(e1rmHints([sq({ load: { kg: 99, kind: 'added' } })], { rpe: { s: 6 } }, lib)).toEqual([]);
  });
});

describe('Bewertung lesen', () => {
  it('Sterne Pflicht, Werte geprüft', () => {
    expect(ReviewSchema.safeParse({ stars: 4, rpe: { a: 8 }, extraReps: { '0': 12 } }).success).toBe(true);
    expect(ReviewSchema.safeParse({ rpe: {}, extraReps: {} }).success).toBe(false);
    expect(ReviewSchema.safeParse({ stars: 4, rpe: { a: 11 }, extraReps: {} }).success).toBe(false);
    expect(ReviewSchema.safeParse({ stars: 6, rpe: {}, extraReps: {} }).success).toBe(false);
  });
});

describe('Übernehmen', () => {
  it('setzt nur angenommene Werte der eigenen Übung', () => {
    const ex = { ...squat, weights: { heavy: 80, moderate: 60 } };
    const up = { exerciseId: 'front-squat', range: 'heavy' as const, from: 80, to: 82.5, direction: 'up' as const };
    const other = { ...up, exerciseId: 'kb-swing', range: 'moderate' as const };
    const hint = { exerciseId: 'front-squat', from: 100, to: 105, reps: 5, kg: 90 };
    const out = withAccepted(ex, [up, other], hint, '2026-12-17');
    expect(out.weights).toEqual({ heavy: 82.5, moderate: 60 });
    expect(out.oneRm).toEqual({ kg: 105, date: '2026-12-17' });
    expect(withAccepted(ex, [], undefined, '2026-12-17')).toBe(ex);
  });
});
