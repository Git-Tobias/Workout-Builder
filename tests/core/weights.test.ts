import { describe, expect, it } from 'vitest';
import { parseDecimal, percentFor, roundDown, startWeights } from '../../src/core/rules/nuzzo';
import { rangeForReps } from '../../src/core/rules/ranges';
import { tempoFor } from '../../src/core/rules/tempo';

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

describe('Tempo je Bereich (E-099)', () => {
  it('leitet aus dem Standard ab, eigene Werte gehen vor', () => {
    expect(tempoFor(4, undefined, 'light')).toBe(4);
    expect(tempoFor(4, undefined, 'heavy')).toBe(3);
    expect(tempoFor(4, undefined, 'moderate')).toBe(3.5);
    expect(tempoFor(4, undefined, 'volume')).toBe(4);
    expect(tempoFor(4, { heavy: 2.5 }, 'heavy')).toBe(2.5);
    expect(tempoFor(0.5, undefined, 'heavy')).toBe(0.5);
  });
});
