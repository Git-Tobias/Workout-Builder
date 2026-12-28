import { describe, expect, it } from 'vitest';
import type { Exercise } from '../../src/core/library/exercise';
import type { Entry, Load, Module, Workout } from '../../src/core/timer/model';
import { newModule, newWorkout } from '../../src/core/workout/edit';
import {
  draftOf,
  e1rmHints,
  inputOf,
  maxRepsAt,
  offerFor,
  type RateItem,
  type ReviewDraft,
  ReviewInputSchema,
  ReviewSchema,
  rateItems as rateReached,
  reviewOf,
  targetRpe,
  verdictOf,
  withAccepted,
} from '../../src/core/workout/review';

// Testwerte allgemein, keine echten Lasten (E-007).
const base: Exercise = {
  id: 'x',
  name: 'X',
  patterns: ['squat'],
  tempi: ['reps'],
  equipment: 'barbell',
  equipmentCount: 1,
  unilateral: false,
  tempo: { reps: 3 },
  source: 'standard',
  v: 1,
};
const squat: Exercise = { ...base, id: 'front-squat', name: 'Front Squat', oneRm: { kg: 100, date: '2026-01-01' } };
const swing: Exercise = { ...base, id: 'kb-swing', name: 'KB Swing', patterns: ['hinge'], equipment: 'kettlebell' };
const { equipment: _, ...bodyweight } = base;
const pushup: Exercise = { ...bodyweight, id: 'push-up', name: 'Push-up', patterns: ['pushH'] };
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
/** Ergebnis der ersten `n` Module: Bei vorzeitigem Ende fehlen die übrigen. */
const ran = (n: number) =>
  Array.from({ length: n }, (_, moduleIndex) => ({
    moduleIndex,
    startMs: 0,
    endMs: 60_000,
    splitsMs: [],
    rounds: 1,
    capped: false,
    skipped: false,
  }));
/** Ganzes Workout gemacht. */
const rateItems = (w: Workout, l: ReadonlyMap<string, Exercise>, bw?: number) => rateReached(w, ran(w.modules.length), l, bw);

describe('Danach: Übungen mit Gewicht', () => {
  it('jede Übung bekommt eine Zeile (E-288), gleiche Übung + gleiches Gewicht nur einmal', () => {
    const w = wo(
      mod('amrap', [
        entry(swing, 'a', { dose: { mode: 'fixed', value: 10 }, load: { range: 'Moderate', kg: 24 } }),
        entry(pushup, 'b'),
        entry(swing, 'c', { dose: { mode: 'fixed', value: 15 }, load: { range: 'Light', kg: 12 } }),
      ]),
      mod('amrap', [entry(swing, 'd', { dose: { mode: 'fixed', value: 10 }, load: { range: 'Moderate', kg: 24 } })]),
    );
    const items = rateItems(w, lib);
    expect(items.map((i) => `${i.name} ${i.load.kg} ${i.range}`)).toEqual([
      'KB Swing 24 moderate',
      'Push-up undefined heavy',
      'KB Swing 12 light',
    ]);
    expect(items.map((i) => i.entryIds)).toEqual([['a', 'd'], ['b'], ['c']]);
    expect(items[1]).toMatchObject({ targetRpe: 7, verdictOnly: true });
    expect(items[0]?.reps).toEqual([10, 10]);
  });

  it('nach vorzeitigem Ende nur, was dran war (B-157)', () => {
    const at = (kg: number) => ({ load: { range: 'Moderate' as const, kg } });
    const w = wo(mod('amrap', [entry(swing, 'a', at(24))]), mod('amrap', [entry(squat, 'b', at(60)), entry(swing, 'c', at(24))]));
    const seen = (n: number) => rateReached(w, ran(n), lib).map((i) => [i.name, i.reps.length]);
    expect(seen(1)).toEqual([['KB Swing', 1]]);
    expect(seen(2)).toEqual([
      ['KB Swing', 2],
      ['Front Squat', 1],
    ]);
    expect(seen(0)).toEqual([]);
  });

  it('Schema liefert alle Wdh je Satz', () => {
    const w = wo(mod('forTime', [entry(squat, 'a', { dose: { mode: 'schema', factor: 1 }, load: { range: 'Heavy', kg: 60 } })], [5, 3, 1]));
    expect(rateItems(w, lib)[0]?.reps).toEqual([5, 3, 1]);
  });
});

describe('Ziel-RPE', () => {
  it('ohne 1RM @7, mit 1RM aus der Nuzzo-Tabelle', () => {
    expect(targetRpe(swing, 24, 10)).toBe(7);
    // 85 % → Max ≈ 7,15 Wdh; 5 Wdh → RIR ≈ 2 → @8.
    expect(targetRpe(squat, 85, 5)).toBe(8);
    // 60 % → ≈ 19,5 Wdh; 5 Wdh → weit weg vom Versagen → untere Grenze @5.
    expect(targetRpe(squat, 60, 5)).toBe(5);
    // Ohne bewegte Last (kein Körpergewicht im Profil) der Standard.
    expect(targetRpe(squat, undefined, 5)).toBe(7);
  });

  it('Max-Wdh werden zwischen den Stufen gemittelt', () => {
    expect(maxRepsAt(100)).toBe(1);
    expect(maxRepsAt(86.25)).toBeCloseTo((7.15 + 6.045) / 2);
    expect(maxRepsAt(10)).toBeCloseTo(35.75);
  });
});

describe('zu leicht / passt / zu schwer', () => {
  it('ab einer ganzen Stufe Abstand', () => {
    expect(verdictOf(6, { key: 'squat|external|60', targetRpe: 7 })).toBe('light');
    expect(verdictOf(7, { key: 'squat|external|60', targetRpe: 7 })).toBe('ok');
    expect(verdictOf(8, { key: 'squat|external|60', targetRpe: 7 })).toBe('heavy');
  });
});

const item = ({ kg = 24, ...over }: Partial<RateItem> = {}): RateItem => ({
  key: 'k',
  exerciseId: 'kb-swing',
  entryIds: ['a'],
  name: 'KB Swing',
  range: 'moderate',
  load: { kg },
  kg,
  moved: kg,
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

  it('kein Angebot am Ende der Ausstattung', () => {
    expect(offerFor(item(), 'light', [16, 24])).toBeUndefined();
    expect(offerFor(item({ kg: 2.5 }), 'heavy', undefined, 2.5)).toBeUndefined();
    // B-027: Kettlebell ohne Ausstattung am Ort: kein „24 → 26,5 kg“, so eine KB gibt es nicht.
    expect(offerFor(item(), 'light')).toBeUndefined();
  });
});

describe('e1RM-Prüfung', () => {
  const sq = (over: Partial<RateItem> = {}) =>
    item({ key: 's', exerciseId: 'front-squat', name: 'Front Squat', range: 'heavy', kg: 90, reps: [5], ...over });

  it('nur nach oben, aus Wdh + RIR, auf 2,5 kg abgerundet', () => {
    // 5 Wdh @8 → 7 Wdh → 85 % → 90 / 0,85 = 105,9 → 105.
    expect(e1rmHints([sq()], { rpe: { s: 8 } }, lib)).toEqual([{ exerciseId: 'front-squat', from: 100, to: 105, reps: 5, rpe: 8 }]);
    // 80 kg reicht nicht über 100.
    expect(e1rmHints([sq({ kg: 80 })], { rpe: { s: 8 } }, lib)).toEqual([]);
  });

  it('ohne Ist-RPE RIR 0, Singles nur mit RPE, über 12 Wdh nie', () => {
    // 5 Wdh ohne RPE → 85 % … 87,5 %: 90 / 0,875 = 102,8 → 102,5.
    expect(e1rmHints([sq()], { rpe: {} }, lib)[0]?.to).toBe(102.5);
    expect(e1rmHints([sq({ reps: [1] })], { rpe: {} }, lib)).toEqual([]);
    expect(e1rmHints([sq({ reps: [15], kg: 99 })], { rpe: { s: 5 } }, lib)).toEqual([]);
  });

  it('kleinste Wdh-Zahl zählt, ohne 1RM keine Prüfung', () => {
    // 5-3-1 @9: kleinste ist 1 (mit RPE erlaubt) → 2 Wdh → 97,5 % → 92,3 → 92,5, nicht über 100.
    expect(e1rmHints([sq({ reps: [5, 3, 1] })], { rpe: { s: 9 } }, lib)).toEqual([]);
    expect(e1rmHints([item({ kg: 99 })], { rpe: { k: 6 } }, lib)).toEqual([]);
  });
});

describe('Bewertung lesen', () => {
  it('Werte geprüft; Sterne fehlen nur bei Nachgetragenem, das regelt reviewOf (E-215)', () => {
    expect(ReviewSchema.safeParse({ stars: 4, rpe: { a: 8 }, extraReps: { '0': 12 } }).success).toBe(true);
    expect(ReviewSchema.safeParse({ rpe: {}, extraReps: {} }).success).toBe(true);
    expect(ReviewSchema.safeParse({ stars: 4, rpe: { a: 11 }, extraReps: {} }).success).toBe(false);
    expect(ReviewSchema.safeParse({ stars: 6, rpe: {}, extraReps: {} }).success).toBe(false);
  });
});

describe('Übernehmen', () => {
  it('setzt nur angenommene Werte der eigenen Übung', () => {
    const ex = { ...squat, weights: { heavy: 80, moderate: 60 } };
    const up = { exerciseId: 'front-squat', range: 'heavy' as const, from: 80, to: 82.5, direction: 'up' as const };
    const other = { ...up, exerciseId: 'kb-swing', range: 'moderate' as const };
    const hint = { exerciseId: 'front-squat', from: 100, to: 105, reps: 5 };
    const out = withAccepted(ex, { offers: [up, other], oneRms: [hint], maxReps: [] }, '2026-12-17');
    expect(out.weights).toEqual({ heavy: 82.5, moderate: 60 });
    expect(out.oneRm).toEqual({ kg: 105, date: '2026-12-17' });
    expect(withAccepted(ex, { offers: [], oneRms: [], maxReps: [] }, '2026-12-17')).toBe(ex);
  });
});

describe('Körpergewicht: Zusatz bewerten (E-177)', () => {
  const pull: Exercise = {
    ...base,
    id: 'pull-up',
    name: 'Pull-up',
    patterns: ['pullV'],
    equipment: 'pullupBar',
    extras: ['vest', 'band'],
    bwOneRm: { kg: 110, date: '2026-01-01' },
    bwTotals: { heavy: 100 },
  };
  const { bwOneRm: _r, ...plain } = pull;
  const libOf = (ex: Exercise) => new Map([[ex.id, ex]]);
  const rate = (ex: Exercise, load?: Load, bw: number | undefined = 80) =>
    rateItems(wo(mod('amrap', [entry(ex, 'a', load ? { load } : {})])), libOf(ex), bw);

  it('Zeile bei jedem Zusatz und nur mit BW, dort etwas zu steigern nur mit 1RM; die Gesamtlast zählt', () => {
    expect(rate(plain, { range: 'Heavy', kind: 'added', kg: 15, via: 'vest' })[0]).toMatchObject({
      kg: 15,
      moved: 95,
      range: 'heavy',
      targetRpe: 7,
    });
    expect(rate(plain, { kind: 'assist', kg: 20 })[0]).toMatchObject({ kg: -20, moved: 60 });
    expect(rate(plain)[0]).toMatchObject({ kg: 0, load: { kind: 'bodyweight' }, verdictOnly: true });
    expect(rate(pull)[0]).toMatchObject({ kg: 0, moved: 80, load: { kind: 'bodyweight' } });
    expect(rate(pull)[0]?.verdictOnly).toBeUndefined();
    // Zusatz fehlte am Ort: es war nur BW.
    expect(rate(plain, { kind: 'added', want: 13 })[0]).toMatchObject({ kg: 0, verdictOnly: true });
    // Genutzt wurden 11 kg, nicht das Ziel 13.
    expect(rate(plain, { kind: 'added', kg: 11, want: 13 })[0]?.kg).toBe(11);
  });
  it('Ziel-RPE aus Gesamtlast und 1RM; ohne Körpergewicht @7', () => {
    // 93,5 von 110 kg = 85 % → 5 Wdh → @8.
    expect(rate(pull, { kind: 'added', kg: 13.5 })[0]?.targetRpe).toBe(8);
    expect(rateItems(wo(mod('amrap', [entry(pull, 'a', { load: { kind: 'added', kg: 13.5 } })])), libOf(pull))[0]).toMatchObject({
      targetRpe: 7,
    });
  });
  it('Steigern über alle Stufen: weniger Hilfe → nur BW → Zusatzgewicht', () => {
    const steps = [-25, -10, 0, 10, 15];
    const at = (load?: Load) => rate(pull, load)[0] as RateItem;
    expect(offerFor(at({ kind: 'assist', kg: 25 }), 'light', steps)).toMatchObject({ from: -25, to: -10, direction: 'up' });
    expect(offerFor(at({ kind: 'assist', kg: 10 }), 'light', steps)).toMatchObject({ to: 0 });
    expect(offerFor(at(), 'light', steps)).toMatchObject({ from: 0, to: 10 });
    expect(offerFor(at({ kind: 'added', kg: 10 }), 'heavy', steps)).toMatchObject({ to: 0, direction: 'down' });
    expect(offerFor(at({ kind: 'added', kg: 15 }), 'light', steps)).toBeUndefined();
  });
  it('1RM-Hinweis als Gesamtlast, der Zusatz auf 2,5 kg abgerundet', () => {
    const [it] = rate(pull, { kind: 'added', kg: 20 }) as [RateItem];
    // 100 kg × 5 @8 → 85 % → 117,6 kg = BW + 37,6 → BW + 37,5 = 117,5 kg.
    expect(e1rmHints([it], { rpe: { [it.key]: 8 } }, libOf(pull), 80)).toEqual([
      { exerciseId: 'pull-up', from: 110, to: 117.5, reps: 5, rpe: 8 },
    ]);
    expect(e1rmHints(rate(plain, { kind: 'added', kg: 20 }), { rpe: {} }, libOf(plain), 80)).toEqual([]);
  });
  it('Übernehmen: Gesamtlast je Bereich, nur BW entfernt den Wert, 1RM im eigenen Feld', () => {
    const offer = (range: 'heavy' | 'moderate', to: number) => ({ exerciseId: 'pull-up', range, from: 20, to, direction: 'up' as const });
    const hint = { exerciseId: 'pull-up', from: 110, to: 117.5, reps: 5 };
    const up = withAccepted(
      pull,
      { offers: [offer('heavy', 22.5), offer('moderate', -10)], oneRms: [hint], maxReps: [] },
      '2026-12-22',
      80,
    );
    expect(up.bwTotals).toEqual({ heavy: 102.5, moderate: 70 });
    expect(up.bwOneRm).toEqual({ kg: 117.5, date: '2026-12-22' });
    expect(up).not.toHaveProperty('oneRm');
    expect(withAccepted(pull, { offers: [offer('heavy', 0)], oneRms: [], maxReps: [] }, '2026-12-22', 80)).not.toHaveProperty('bwTotals');
  });
});

describe('Eingaben vor dem Speichern sichern (E-206)', () => {
  const kept = (x: Partial<ReviewDraft>, fresh = {}) => {
    const input = { review: inputOf({ ...draftOf(), ...x }, fresh), offers: { a: true }, hints: { b: false } };
    return ReviewInputSchema.parse(JSON.parse(JSON.stringify(input)));
  };
  it('kommt vollständig zurück, auch ohne Sterne', () => {
    const x = {
      rounds: { 0: 3 },
      extraReps: { 0: 5 },
      times: { 1: 725_000 },
      adjust: { '0:a': -6 },
      rpe: { a: 7 },
      again: 'no',
      flow: 2,
      note: 'Beine schwer',
    } as const;
    const back = kept(x);
    expect(draftOf(back.review)).toEqual({ ...draftOf(), ...x });
    expect(back).toMatchObject({ offers: { a: true }, hints: { b: false } });
    expect(draftOf(kept({ stars: 4 }).review).stars).toBe(4);
  });
  it('behält bei Max die Schätzung, auch wenn sich das Tempo bis zum Bewerten ändert (B-136)', () => {
    const back = draftOf(kept({ stars: 4, adjust: { '0:a': -3 } }, { '0:a': 8 }).review);
    expect(reviewOf(back, undefined, { '0:a': 12 })).toMatchObject({ guesses: { '0:a': 8 }, adjust: { '0:a': -3 } });
  });
  it('unlesbare Eingaben fallen auf', () => {
    expect(ReviewInputSchema.safeParse({ review: { stars: 9 }, offers: {}, hints: {} }).success).toBe(false);
  });
});
