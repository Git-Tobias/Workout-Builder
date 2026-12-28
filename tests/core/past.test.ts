import { describe, expect, it } from 'vitest';
import { resetToStandard } from '../../src/core/library/edit';
import { type Exercise, parseExercise } from '../../src/core/library/exercise';
import { trendsOf, valuesOf, withoutPast, withRecord } from '../../src/core/library/past';
import { START_EXERCISES } from '../../src/core/library/start-exercises';
import { withAccepted } from '../../src/core/workout/review';

// 1RM und Max-Wdh im Verlauf (E-290), Sätze aus docs/spezifikation/bibliothek.md.
const start = (id: string) => START_EXERCISES.find((e) => e.id === id) as Exercise;
const squat = start('front-squat');
const kgs = (e: Exercise) => valuesOf(e, 'oneRm').map((x) => [x.value, x.date]);

describe('1RM und Max-Wdh im Verlauf', () => {
  it('ein neuer Wert schreibt den bisherigen in den Verlauf', () => {
    const e = withRecord(withRecord(squat, 'oneRm', 80, '2026-09-01'), 'oneRm', 85, '2026-12-01');
    expect(e.oneRm).toEqual({ kg: 85, date: '2026-12-01' });
    expect(kgs(e)).toEqual([
      [80, '2026-09-01'],
      [85, '2026-12-01'],
    ]);
    expect(parseExercise(e)).toMatchObject({ ok: true, value: e });
  });
  it('am selben Tag zählt nur die letzte Eingabe', () => {
    const typo = withRecord(withRecord(squat, 'oneRm', 80, '2026-09-01'), 'oneRm', 850, '2026-12-01');
    expect(kgs(withRecord(typo, 'oneRm', 85, '2026-12-01'))).toEqual([
      [80, '2026-09-01'],
      [85, '2026-12-01'],
    ]);
  });
  it('derselbe Wert ändert nichts; bestätigt nach zwölf Wochen, zählt er ab heute und der alte Tag bleibt stehen', () => {
    const e = withRecord(squat, 'oneRm', 80, '2026-09-01');
    expect(withRecord(e, 'oneRm', 80, '2026-09-20')).toBe(e);
    expect(kgs(withRecord(e, 'oneRm', 80, '2026-12-01'))).toEqual([
      [80, '2026-09-01'],
      [80, '2026-12-01'],
    ]);
  });
  it('entfernt: ein Wert von heute ist weg, ein älterer bleibt im Verlauf', () => {
    const e = withRecord(squat, 'oneRm', 80, '2026-09-01');
    expect(withRecord(e, 'oneRm', null, '2026-09-01')).toEqual({ ...squat });
    const later = withRecord(e, 'oneRm', null, '2026-12-01');
    expect(later).not.toHaveProperty('oneRm');
    expect(kgs(later)).toEqual([[80, '2026-09-01']]);
  });
  it('ein früherer Wert lässt sich löschen, der aktuelle bleibt', () => {
    const e = withRecord(withRecord(squat, 'oneRm', 800, '2026-09-01'), 'oneRm', 85, '2026-12-01');
    const out = withoutPast(e, 'oneRm', '2026-09-01');
    expect(kgs(out)).toEqual([[85, '2026-12-01']]);
    expect(out).not.toHaveProperty('pastOneRm');
  });
  it('ein Ergebnis von gestern rückt nicht hinter den Wert von heute', () => {
    const e = withRecord(withRecord(squat, 'oneRm', 80, '2026-09-01'), 'oneRm', 85, '2026-12-02');
    expect(kgs(withRecord(e, 'oneRm', 90, '2026-12-01'))).toEqual([
      [80, '2026-09-01'],
      [90, '2026-12-02'],
    ]);
  });
  it('gilt genauso für die Gesamtlast bei Körpergewicht und für Max-Wdh, und für Angenommenes nach dem Workout', () => {
    const pull = withRecord(withRecord(start('pull-up'), 'bwOneRm', 100, '2026-09-01'), 'maxReps', 10, '2026-09-01');
    const out = withAccepted(
      pull,
      {
        offers: [],
        oneRms: [{ exerciseId: 'pull-up', from: 100, to: 105, reps: 3 }],
        maxReps: [{ exerciseId: 'pull-up', from: 10, to: 12, total: 12, sets: 1 }],
      },
      '2026-12-01',
    );
    expect(valuesOf(out, 'bwOneRm').map((x) => x.value)).toEqual([100, 105]);
    expect(valuesOf(out, 'maxReps').map((x) => x.value)).toEqual([10, 12]);
    expect(valuesOf(out, 'oneRm')).toEqual([]);
  });
  it('der Steckbrief zeigt einen Verlauf ab zwei Werten, solange einer gilt; 1RM vor Max-Wdh', () => {
    const one = withRecord(withRecord(start('pull-up'), 'bwOneRm', 100, '2026-09-01'), 'maxReps', 10, '2026-09-01');
    expect(trendsOf(one)).toEqual([]);
    const reps = withRecord(one, 'maxReps', 12, '2026-12-01');
    expect(trendsOf(reps).map((t) => t.key)).toEqual(['maxReps']);
    const both = withRecord(reps, 'bwOneRm', 105, '2026-12-01');
    expect(trendsOf(both).map((t) => t.key)).toEqual(['bwOneRm', 'maxReps']);
    expect(trendsOf(withRecord(both, 'bwOneRm', null, '2026-12-20')).map((t) => t.key)).toEqual(['maxReps']);
  });
  it('ist persönlich: „Auf Standard zurücksetzen“ lässt den Verlauf stehen', () => {
    const e = withRecord(withRecord(squat, 'oneRm', 80, '2026-09-01'), 'oneRm', 85, '2026-12-01');
    expect(resetToStandard({ ...e, name: 'Anders' }, squat)).toEqual({ ...squat, oneRm: e.oneRm, pastOneRm: e.pastOneRm });
  });
});
