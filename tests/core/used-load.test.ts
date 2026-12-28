import { describe, expect, it } from 'vitest';
import type { Exercise } from '../../src/core/library/exercise';
import type { Entry, Load, Workout } from '../../src/core/timer/model';
import { newModule, newWorkout } from '../../src/core/workout/edit';
import { exerciseHistory } from '../../src/core/workout/exercise-history';
import { bestIds, type HistoryEntry, parseHistoryEntry } from '../../src/core/workout/history';
import { draftOf, e1rmHints, inputOf, offerFor, type RateItem, type Review, ratedRows, rateItems } from '../../src/core/workout/review';
import { adjustKey, type UsedLoad } from '../../src/core/workout/used-load';
import { kgLabel } from '../../src/i18n/de';

// Echtes Gewicht nach dem Workout (E-213, B-165). Testwerte allgemein (E-007).
const base = {
  patterns: ['squat'],
  tempi: ['reps'],
  equipmentCount: 1,
  unilateral: false,
  tempo: { reps: 3 },
  source: 'standard',
  v: 1,
} as const;
const squat = {
  ...base,
  id: 'front-squat',
  name: 'Front Squat',
  equipment: 'barbell',
  oneRm: { kg: 70, date: '2026-01-01' },
} as unknown as Exercise;
const pull = { ...base, id: 'pull-up', name: 'Pull-up', extras: ['vest', 'band'] } as unknown as Exercise;
const lib = new Map([squat, pull].map((e) => [e.id, e]));
const STEPS = [40, 50, 52.5, 57.5, 60, 62.5];

const entry = (ex: Exercise, id: string, load?: Load): Entry => ({
  id,
  exerciseId: ex.id,
  name: ex.name,
  measure: 'reps',
  dose: { mode: 'fixed', value: 5 },
  ...(load ? { load } : {}),
});
const heavy: Load = { range: 'Heavy', kg: 60 };
const wo = (...modules: Entry[][]): Workout => ({
  ...newWorkout('w', 'x', 0),
  modules: modules.map((entries, i) => ({ ...newModule(`m${i}`, 'Hauptteil', 'amrap'), entries })),
});
const ran = (n: number) =>
  Array.from({ length: n }, (_, moduleIndex) => ({
    moduleIndex,
    startMs: 0,
    endMs: 60_000,
    splitsMs: [],
    rounds: 5,
    capped: false,
    skipped: false,
  }));
const row = (w: Workout, loads: Record<string, UsedLoad>, bw?: number, n = w.modules.length) => {
  const [it] = rateItems(w, ran(n), lib, bw, { loads });
  if (!it) throw new Error('keine Zeile');
  return it;
};
const offer = (it: RateItem, ist: number) => offerFor(it, ist, STEPS);

describe('Danach mit dem echten Gewicht (B-165)', () => {
  const w = wo([entry(squat, 'a', heavy)]);
  const at50 = row(w, { [adjustKey(0, 'a')]: { kg: 50 } });

  it('Zeile zeigt das genutzte Gewicht, Schlüssel und Ziel-RPE bleiben die des Plans', () => {
    expect(at50).toMatchObject({ load: { kg: 50, range: 'Heavy' }, kg: 50, moved: 50, planned: 60 });
    expect([at50.key, at50.targetRpe]).toEqual([row(w, {}).key, row(w, {}).targetRpe]);
  });

  it('schlägt nach 50 statt 60 kg nie mehr als 60 kg vor', () => {
    const target = at50.targetRpe;
    expect(offer(at50, target - 1)).toMatchObject({ from: 60, to: 52.5, direction: 'down' });
    expect(offer(at50, target)).toMatchObject({ from: 60, to: 50, direction: 'down' });
    expect(offer(at50, target + 1)).toMatchObject({ from: 60, to: 40, direction: 'down' });
  });

  it('schwerer als geplant und passt: steigern; führt es zum Plan zurück, kein Angebot', () => {
    const at = row(w, { [adjustKey(0, 'a')]: { kg: 62.5 } });
    expect(offer(at, at.targetRpe)).toMatchObject({ from: 60, to: 62.5, direction: 'up' });
    expect(offer(at, at.targetRpe + 1)).toBeUndefined();
    const plan = row(w, {});
    expect(offer(plan, plan.targetRpe)).toBeUndefined();
  });

  it('1RM-Hinweis rechnet mit dem echten Gewicht', () => {
    const hint = (it: RateItem) => e1rmHints([it], { rpe: { [it.key]: 8 } }, lib)[0]?.to;
    // 5 Wdh @8 = 85 %: 65 kg → 76,5 → 75; 50 kg → unter 70.
    expect(hint(row(w, { [adjustKey(0, 'a')]: { kg: 65 } }))).toBe(75);
    expect(hint(at50)).toBeUndefined();
  });

  it('verschiedene Lasten in zwei Modulen: beide sichtbar, kein Angebot, kein 1RM-Hinweis', () => {
    const two = wo([entry(squat, 'a', heavy)], [entry(squat, 'b', heavy)]);
    const it = row(two, { [adjustKey(1, 'b')]: { kg: 50 } });
    expect([it.load, ...(it.also ?? [])].map((l) => l.kg)).toEqual([60, 50]);
    expect(offer(it, 10)).toBeUndefined();
    expect(e1rmHints([it], { rpe: { [it.key]: 5 } }, lib)).toEqual([]);
    // Das zweite Modul kam nicht dran: nur 60 kg.
    expect(row(two, {}, undefined, 1).also).toBeUndefined();
  });

  it('zweimal nur BW, einmal mit Band: Die Zeile nennt beide Lasten', () => {
    const it = row(wo([entry(pull, 'a')], [entry(pull, 'b')]), { [adjustKey(1, 'b')]: { kind: 'assist', kg: 20 } }, 80);
    expect([it.load, ...(it.also ?? [])].map(kgLabel)).toEqual(['BW', 'BW − 20 kg']);
    expect(rateItems(wo([entry(pull, 'a')]), ran(1), lib, 80)[0]?.also).toBeUndefined();
  });

  it('ohne geplantes Gewicht: Zeile ja, Angebot nein', () => {
    const it = row(wo([entry(squat, 'a')]), { [adjustKey(0, 'a')]: { kg: 40 } });
    expect(it).toMatchObject({ kg: 40, verdictOnly: true });
    expect(offer(it, 10)).toBeUndefined();
  });

  it('Körpergewicht: Weste statt BW, Band statt Weste', () => {
    const planned = wo([entry(pull, 'a', { range: 'Heavy', kind: 'added', kg: 10, via: 'vest' })]);
    const it = row(planned, { [adjustKey(0, 'a')]: { kind: 'assist', kg: 20 } }, 80);
    expect(it).toMatchObject({ kg: -20, moved: 60, planned: 10, load: { kind: 'assist', kg: 20 } });
    expect(it.load.via).toBeUndefined();
    expect(offerFor(it, it.targetRpe, [-20, 0, 10])).toMatchObject({ from: 10, to: -20, direction: 'down' });
    // Ohne Körpergewicht im Profil ließe sich die neue Gesamtlast nicht speichern: kein Angebot (B-166), nur BW geht immer.
    expect(offerFor(row(planned, { [adjustKey(0, 'a')]: { kind: 'added', kg: 5 } }), 7)).toBeUndefined();
    expect(offerFor(row(planned, { [adjustKey(0, 'a')]: { kind: 'bodyweight' } }), 7)).toMatchObject({ from: 10, to: 0 });
    // Zusatz weggelassen: Die Zeile bleibt, auch ohne 1RM.
    expect(row(planned, { [adjustKey(0, 'a')]: { kind: 'bodyweight' } }, 80)).toMatchObject({ kg: 0, moved: 80 });
  });
});

describe('Verlauf mit dem echten Gewicht (E-213)', () => {
  const w = wo([entry(squat, 'a', heavy)]);
  const key = 'front-squat|external|60';
  const time = (id: string, rounds: number, review: Partial<Review> = {}): HistoryEntry => ({
    id,
    workoutId: 'w',
    date: '2026-12-01',
    endedAt: 1,
    grossMs: 1,
    results: ran(1).map((r) => ({ ...r, rounds })),
    workout: w,
    review: { stars: 4, rpe: {}, extraReps: {}, ...review },
    v: 1,
  });
  const loads = { [adjustKey(0, 'a')]: { kg: 50 } };

  it('Ergebnis und Steckbrief zeigen es samt RPE', () => {
    const e = time('a', 5, { loads, rpe: { [key]: 8 } });
    expect(parseHistoryEntry(e).ok).toBe(true);
    expect(ratedRows(w, e.results, e.review as Review).map((r) => [kgLabel(r.load), r.range, r.rpe])).toEqual([['50 kg', 'Heavy', 8]]);
    expect(exerciseHistory([e], 'front-squat')[0]?.sets.map((s) => [kgLabel(s.load), s.load.range, s.rpe])).toEqual([
      ['50 kg', 'Heavy', 8],
    ]);
  });

  it('„Bestes“ vergleicht nur Male, die gleich schwer zum Plan waren', () => {
    expect(bestIds([time('a', 5), time('b', 9, { loads })]).size).toBe(0);
    expect([...bestIds([time('a', 5, { loads }), time('b', 9, { loads })])]).toEqual(['b']);
    // Ältere Einträge mit „Scaled“ gelten weiter als leichter.
    expect([...bestIds([time('a', 5, { loads }), time('b', 9, { scale: 'scaled' })])]).toEqual(['b']);
  });

  it('„Heute schwerer“ und dann doch leichter eingetragen zählt als leichter (B-300)', () => {
    const harder = (e: HistoryEntry): HistoryEntry => ({ ...e, workout: { ...e.workout, today: 'heavier' } });
    expect([...bestIds([harder(time('a', 5)), harder(time('b', 9))])]).toEqual(['b']);
    expect(bestIds([harder(time('a', 5)), harder(time('b', 9, { loads }))]).size).toBe(0);
    expect([...bestIds([time('a', 5, { loads }), harder(time('b', 9, { loads }))])]).toEqual(['b']);
  });

  it('das echte Gewicht ersetzt die alte Angabe „Scaled“, sonst bleibt sie', () => {
    const old = draftOf({ stars: 4, scale: 'scaled', rpe: {}, extraReps: {} });
    expect(inputOf(old, {}).scale).toBe('scaled');
    expect(inputOf({ ...old, loads }, {})).not.toHaveProperty('scale');
    expect(inputOf({ ...old, loads }, {}).loads).toEqual(loads);
    expect(inputOf(draftOf(), {})).not.toHaveProperty('loads');
  });
});
