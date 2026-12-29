import { describe, expect, it } from 'vitest';
import { fitting } from '../../src/app/chart-labels';

// Zahlen über den Balken je Woche, Satz „Zahlen, die breiter sind als ihre Spalte“ in docs/spezifikation/kalender.md (B-328).
const shown = (labels: readonly (readonly [text: string, height: number])[], first?: number) =>
  fitting(
    labels.map(([text, height]) => ({ text, height })),
    { digits: 3, line: 15 },
    first,
  ).flatMap((ok, i) => (ok ? [i] : []));

describe('Zahlen über den Balken', () => {
  it('ein vierstelliger Wert blendet die anderen nicht mehr aus', () => {
    expect(
      shown([
        ['240', 20],
        ['300', 25],
        ['1.008', 84],
        ['736', 60],
      ]),
    ).toEqual([0, 1, 2, 3]);
  });
  it('eine breite Zahl steht nur, wo beide Nachbarn niedriger sind', () => {
    expect(
      shown([
        ['1.500', 60],
        ['2.100', 84],
        ['1.200', 48],
        ['1.100', 20],
        ['1.300', 52],
      ]),
    ).toEqual([1, 4]);
  });
  it('neben einer breiten Zahl auf gleicher Höhe fehlt die schmale', () => {
    expect(
      shown([
        ['990', 83],
        ['1.008', 84],
        ['900', 69],
      ]),
    ).toEqual([1, 2]);
  });
  it('die gewählte Woche hat Vorrang, auch vor der höchsten', () => {
    const labels = [
      ['1.500', 80],
      ['1.600', 84],
      ['1.400', 76],
    ] as const;
    expect(shown(labels)).toEqual([1]);
    expect(shown(labels, 2)).toEqual([2]);
  });
  it('Wochen ohne Zahl und ganz leere Diagramme', () => {
    expect(
      shown([
        ['', 0],
        ['5', 10],
      ]),
    ).toEqual([1]);
    expect(shown([])).toEqual([]);
    expect(
      shown(
        [
          ['', 0],
          ['1.200', 84],
        ],
        0,
      ),
    ).toEqual([1]);
  });
});
