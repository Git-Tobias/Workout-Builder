import { describe, expect, it } from 'vitest';
import { type Exercise, isOldOneRm, oneRmFrom } from '../../src/core/library/exercise';
import { parseDecimal, percentFor, roundDown, startWeights } from '../../src/core/rules/nuzzo';
import { rangeForReps } from '../../src/core/rules/ranges';
import { tempoAt, withTempo } from '../../src/core/rules/tempo';

describe('Arbeitsgewicht-Bereiche (E-071, E-126)', () => {
  it('trifft die Grenzen 6/7, 12/13, 19/20 und beginnt bei 1', () => {
    expect([1, 6, 7, 12, 13, 19, 20, 50].map(rangeForReps)).toEqual([
      'heavy',
      'heavy',
      'moderate',
      'moderate',
      'light',
      'light',
      'volume',
      'volume',
    ]);
  });
});

describe('Altes 1RM (E-109, E-258)', () => {
  const old = { kg: 100, date: '2026-09-17' };
  it('gilt zwölf Wochen, ab dem Tag danach ist es alt', () => {
    expect(isOldOneRm(old.date, '2026-12-10')).toBe(false);
    expect(isOldOneRm(old.date, '2026-12-11')).toBe(true);
  });
  it('derselbe Wert behält sein Datum; ein altes ist damit bestätigt, ein neuer Wert zählt ab heute', () => {
    expect(oneRmFrom(old, 100, '2026-10-01')).toBe(old);
    expect(oneRmFrom(old, 100, '2026-12-11')).toEqual({ kg: 100, date: '2026-12-11' });
    expect(oneRmFrom(old, 105, '2026-10-01')).toEqual({ kg: 105, date: '2026-10-01' });
    expect(oneRmFrom(undefined, 60, '2026-10-01')).toEqual({ kg: 60, date: '2026-10-01' });
  });
});

describe('Nuzzo-Tabelle wie im ATP (E-076)', () => {
  it('liefert die ATP-Beispiele „H: Intensität berechnet“', () => {
    expect(percentFor(8, 2)).toBe(77.5); // „8“ @8 → 77,5 %
    expect(percentFor(4, 0)).toBe(92.5); // „4–6“ @10, unterer Wert
    expect(percentFor(15, 2)).toBe(65); // „15–20“ @8, unterer Wert
    expect(percentFor(40, 0)).toBe(40); // darüber: unter 40 %
  });
  it('schlägt Startwerte je Bereich aus dem 1RM vor und rundet ab (E-073)', () => {
    expect(startWeights(100)).toEqual({ heavy: 85, moderate: 75, light: 65, volume: 52.5 });
    expect(startWeights(32)).toEqual({ heavy: 25, moderate: 22.5, light: 20, volume: 15 });
    expect(roundDown(22.49)).toBe(20);
    expect(roundDown(22.5)).toBe(22.5);
  });
  it('liest Kommazahlen und weist Unsinn ab', () => {
    expect(parseDecimal('22,5')).toBe(22.5);
    expect(parseDecimal(' 24 ')).toBe(24);
    expect(parseDecimal('2x')).toBeUndefined();
    expect(parseDecimal('')).toBeUndefined();
  });
});

describe('Tempo je Messart und Bereich (E-099, E-159)', () => {
  const t = (tempo: Exercise['tempo'], tempoByRange?: Exercise['tempoByRange']) => ({
    equipment: 'kettlebell' as const,
    tempo,
    ...(tempoByRange ? { tempoByRange } : {}),
  });
  it('leitet aus dem Grundtempo der Messart ab, eigene Werte gehen vor', () => {
    expect(tempoAt(t({ reps: 4 }), 'reps', 'light')).toBe(4);
    expect(tempoAt(t({ reps: 4 }), 'reps', 'heavy')).toBe(3);
    expect(tempoAt(t({ reps: 4 }), 'reps', 'moderate')).toBe(3.5);
    expect(tempoAt(t({ reps: 4 }), 'reps', 'volume')).toBe(4);
    expect(tempoAt(t({ reps: 4 }, { reps: { heavy: 2.5 } }), 'reps', 'heavy')).toBe(2.5);
    expect(tempoAt(t({ reps: 0.5 }), 'reps', 'heavy')).toBe(0.5);
  });
  it('jede Messart hat ihr eigenes Tempo, ohne Wert gilt der Vorschlag', () => {
    const row = t({ calories: 3, meters: 35 }, { calories: { heavy: 2 } });
    expect(tempoAt(row, 'meters')).toBe(35);
    expect(tempoAt(row, 'meters', 'heavy')).toBe(28);
    expect(tempoAt(row, 'calories', 'heavy')).toBe(2);
    expect(tempoAt(t({}), 'reps')).toBe(4);
    expect(tempoAt(t({}), 'meters')).toBe(35);
  });
  it('Körpergewicht: ohne Zusatz gleich schnell, mit Zusatz nie schneller als ohne (E-174)', () => {
    const run = { equipment: 'run' as const, tempo: { meters: 35 }, bwTotals: { heavy: 100, volume: 85 } };
    const at = (['heavy', 'moderate', 'light', 'volume'] as const).map((r) => tempoAt(run, 'meters', r));
    expect(at).toEqual([28, 35, 35, 35]);
    expect(tempoAt({ ...run, tempoByRange: { meters: { moderate: 30 } } }, 'meters', 'moderate')).toBe(30);
  });
  it('merkt nur ein vom Vorschlag abweichendes Tempo je Bereich', () => {
    const swing = t({ reps: 4 });
    const slow = withTempo(swing, 'reps', 'heavy', 2.5);
    expect(slow.tempoByRange).toEqual({ reps: { heavy: 2.5 } });
    expect(withTempo(slow, 'reps', 'heavy', 3)).not.toHaveProperty('tempoByRange');
    expect(withTempo(swing, 'meters', undefined, 40).tempo).toEqual({ reps: 4, meters: 40 });
  });
});
