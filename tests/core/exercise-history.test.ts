import { describe, expect, it } from 'vitest';
import type { Entry, Load, Module, Workout } from '../../src/core/timer/model';
import { exerciseHistory } from '../../src/core/workout/exercise-history';
import type { HistoryEntry } from '../../src/core/workout/history';
import type { Review } from '../../src/core/workout/review';
import { kgLabel } from '../../src/i18n/de';

// Sätze aus docs/spezifikation/verlauf.md, „Verlauf einer Übung“ (E-181).
const ex = (exerciseId: string, load?: Load): Entry => ({
  id: `${exerciseId}-${load?.kg ?? 0}`,
  exerciseId,
  name: exerciseId,
  measure: 'reps',
  dose: { mode: 'fixed', value: 5 },
  ...(load ? { load } : {}),
});
const mod = (...entries: Entry[]): Module => ({
  id: 'm',
  role: 'Hauptteil',
  title: '',
  format: { kind: 'amrap', durationSec: 600 },
  entries,
  transition: { kind: 'direct' },
});
/** Gemachtes Workout; `done` = so viele Module waren dran. */
const time = (id: string, modules: Module[], rpe: Review['rpe'] = {}, done = modules.length): HistoryEntry => {
  const workout: Workout = { id: 'w', name: 'Test', modules };
  const results = modules
    .slice(0, done)
    .map((_, moduleIndex) => ({ moduleIndex, startMs: 0, endMs: 1000, splitsMs: [], rounds: 1, capped: false, skipped: false }));
  const review: Review = { stars: 4, scale: 'rx', rpe, extraReps: {} };
  return { id, workoutId: 'w', date: '2026-12-01', endedAt: 1, grossMs: 1000, results, workout, review, v: 1 };
};
const seen = (entries: HistoryEntry[], id: string) =>
  exerciseHistory(entries, id).map((t) => [t.entry.id, ...t.sets.map((s) => [kgLabel(s.load), s.load.range, s.rpe])]);

describe('Verlauf einer Übung', () => {
  it('nennt je Mal Last, Bereich und RPE; Male ohne die Übung fehlen', () => {
    const list = [
      time('a', [mod(ex('squat', { kg: 60, range: 'Heavy' }))], { 'squat|external|60': 8 }),
      time('b', [mod(ex('row'))]),
      time('c', [mod(ex('squat', { kg: 16, count: 2 }))]),
    ];
    expect(seen(list, 'squat')).toEqual([
      ['a', ['60 kg', 'Heavy', 8]],
      ['c', ['2 × 16 kg', undefined, undefined]],
    ]);
  });
  it('zählt nur Module, die dran waren', () => {
    const w = [mod(ex('row')), mod(ex('squat', { kg: 60 }))];
    expect(seen([time('a', w, {}, 1)], 'squat')).toEqual([]);
    expect(seen([time('a', w, {}, 1)], 'row')).toEqual([['a']]);
  });
  it('mehrere Lasten in der Reihenfolge des Workouts, gleiche nur einmal', () => {
    const w = [mod(ex('squat', { kg: 60 }), ex('squat', { kg: 40 })), mod(ex('squat', { kg: 60 }))];
    expect(seen([time('a', w, { 'squat|external|40': 6 })], 'squat')).toEqual([
      ['a', ['60 kg', undefined, undefined], ['40 kg', undefined, 6]],
    ]);
  });
  it('B-100: ein und zwei Geräte mit gleichem Gewicht sind verschiedene Lasten, die RPE gilt für beide', () => {
    const w = [mod(ex('press', { kg: 16 }), ex('press', { kg: 16, count: 2 }))];
    expect(seen([time('a', w, { 'press|external|16': 8 })], 'press')).toEqual([
      ['a', ['16 kg', undefined, 8], ['2 × 16 kg', undefined, 8]],
    ]);
  });
  it('ohne Last bleibt es leer; neben Malen mit Zusatz oder mit RPE steht „BW“', () => {
    const bare = time('a', [mod(ex('pull-up'))]);
    expect(seen([bare], 'pull-up')).toEqual([['a']]);
    const added = time('b', [mod(ex('pull-up', { kind: 'added', kg: 10 }))], { 'pull-up|added|10': 9 });
    expect(seen([bare, added], 'pull-up')).toEqual([
      ['a', ['BW', undefined, undefined]],
      ['b', ['BW + 10 kg', undefined, 9]],
    ]);
    const rated = time('c', [mod(ex('pull-up'))], { 'pull-up|bodyweight|0': 7 });
    expect(seen([rated], 'pull-up')).toEqual([['c', ['BW', undefined, 7]]]);
  });
  it('fehlte der Zusatz am Ort, war es „BW“ mit der RPE dazu', () => {
    const w = [mod(ex('pull-up', { kind: 'added', want: 13, range: 'Heavy' }))];
    expect(seen([time('a', w, { 'pull-up|bodyweight|0': 6 })], 'pull-up')).toEqual([['a', ['BW', 'Heavy', 6]]]);
  });
});
