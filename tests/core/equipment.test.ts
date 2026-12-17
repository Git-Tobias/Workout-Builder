import { describe, expect, it } from 'vitest';
import { loadsOf, mergeWeights, parseWeights, range, roundAt, roundTo, totalLoad } from '../../src/core/equipment/loads';
import {
  copyLocation,
  type Gear,
  gearFor,
  LocationSchema,
  latestBodyweight,
  newGear,
  newLocation,
} from '../../src/core/equipment/location';

const home = () => ({
  ...newLocation('l1', 'Home Gym'),
  plates: [
    { kg: 1.25, count: 2 },
    { kg: 2.5, count: 2 },
    { kg: 5, count: 2 },
    { kg: 10, count: 4 },
    { kg: 20, count: 2 },
  ],
});

const kb = (): Gear => ({
  ...newGear('g1', 'kettlebell'),
  load: {
    kind: 'fixed',
    items: [
      { kg: 12, count: 1 },
      { kg: 16, count: 2 },
      { kg: 24, count: 2 },
      { kg: 28, count: 1 },
    ],
  },
});

describe('Ausstattung: mögliche Lasten', () => {
  it('feste Gewichte, bei Double nur mit genug Stück (E-127)', () => {
    expect(loadsOf(kb(), home())).toEqual([12, 16, 24, 28]);
    expect(loadsOf(kb(), home(), 2)).toEqual([16, 24]);
  });
  it('Scheiben auf zwei Seiten: Stange zählt mit, je Seite gleich beladen', () => {
    const bar = newGear('b', 'barbell');
    const loads = loadsOf(bar, home());
    expect(loads[0]).toBe(20);
    expect(range(loads)).toEqual({ min: 20, max: 20 + 1.25 * 2 + 2.5 * 2 + 5 * 2 + 10 * 4 + 20 * 2, step: 2.5 });
    expect(loads).toContain(62.5); // 20 + 2 × (20 + 1,25)
    expect(loads).not.toContain(21.25); // eine einzelne 1,25er geht nicht
  });
  it('Stapel auf einer Seite; Weste mit eigenen Einsätzen statt Scheiben des Ortes', () => {
    const pin = newGear('p', 'loadingPin');
    expect(loadsOf(pin, home()).slice(0, 3)).toEqual([2, 3.25, 4.5]);
    const vest = newGear('v', 'vest');
    expect(vest.load).toEqual({ kind: 'stack', base: 5, own: [] });
    expect(vest.portable).toBe(true);
    expect(
      loadsOf(
        {
          ...vest,
          load: {
            kind: 'stack',
            base: 5,
            own: [
              { kg: 1, count: 6 },
              { kg: 2.5, count: 2 },
              { kg: 4, count: 1 },
            ],
          },
        },
        home(),
      ).at(-1),
    ).toBe(20);
  });
  it('Bänder sind kombinierbar; ohne Gewicht gibt es keine Lasten', () => {
    expect(
      loadsOf(
        {
          ...newGear('x', 'band'),
          load: {
            kind: 'bands',
            items: [
              { kg: 10, count: 1 },
              { kg: 20, count: 1 },
            ],
          },
        },
        home(),
      ),
    ).toEqual([10, 20, 30]);
    expect(loadsOf(newGear('r', 'rower'), home())).toEqual([]);
  });
});

describe('Ausstattung: runden', () => {
  const loads = [12, 16, 24, 28];
  it('abrunden: schwerste ≤ Ziel, darunter die leichteste', () => {
    expect(roundTo(22, loads, 'down')).toBe(16);
    expect(roundTo(24, loads, 'down')).toBe(24);
    expect(roundTo(10, loads, 'down')).toBe(12);
    expect(roundTo(40, loads, 'down')).toBe(28);
  });
  it('nächstes: bei Gleichstand das leichtere', () => {
    expect(roundTo(22, loads, 'nearest')).toBe(24);
    expect(roundTo(20, loads, 'nearest')).toBe(16);
    expect(roundTo(20, [], 'nearest')).toBeUndefined();
  });
  it('Übung am Ort: Gerät der Übung mit seiner Regel, Double braucht zwei Stück', () => {
    const loc = { ...home(), gear: [kb()] };
    expect(roundAt(loc, 'kettlebell', 1, 22)).toBe(16);
    expect(roundAt(loc, 'kettlebell', 1, 26)).toBe(24);
    expect(roundAt(loc, 'kettlebell', 2, 30)).toBe(24);
    expect(roundAt({ ...loc, gear: [{ ...kb(), rounding: 'nearest' }] }, 'kettlebell', 1, 22)).toBe(24);
    expect(roundAt(loc, 'barbell', 1, 60)).toBeUndefined();
  });
  it('Gesamtlast mit Körpergewicht addiert oder unterstützt', () => {
    expect(totalLoad(15, 80, { share: 100, direction: 'adds' })).toBe(95);
    expect(totalLoad(15, 80, { share: 64, direction: 'adds' })).toBe(66.2);
    expect(totalLoad(20, 80, { share: 100, direction: 'assists' })).toBe(60);
  });
});

describe('Ausstattung: Schnelleingabe und Daten', () => {
  it('liest Listen, Bereiche und Dezimalkomma', () => {
    expect(parseWeights('12 16 24')).toEqual([12, 16, 24]);
    expect(parseWeights('12, 16; 22,5')).toEqual([12, 16, 22.5]);
    expect(parseWeights('8-32/4')).toEqual([8, 12, 16, 20, 24, 28, 32]);
    expect(parseWeights('5 – 10')).toEqual([5, 7.5, 10]);
    for (const bad of ['', 'abc', '10-5', '0', '1-1000/0,1']) expect(parseWeights(bad)).toBeUndefined();
  });
  it('fügt Gewichte sortiert hinzu und überschreibt die Anzahl vorhandener', () => {
    expect(mergeWeights([{ kg: 16, count: 1 }], [12, 16], 2)).toEqual([
      { kg: 12, count: 2 },
      { kg: 16, count: 2 },
    ]);
  });
  it('Gerät zur Übung, Kopie mit neuen Kennungen, neuestes Körpergewicht', () => {
    const loc = { ...home(), gear: [kb()] };
    expect(gearFor(loc, 'kettlebell')?.id).toBe('g1');
    expect(gearFor(loc, 'barbell')).toBeUndefined();
    let n = 0;
    const copy = copyLocation(loc, 'l2', 'Box', () => `c${++n}`);
    expect(copy.gear.map((g) => g.id)).toEqual(['c1']);
    expect(LocationSchema.safeParse(copy).success).toBe(true);
    expect(
      latestBodyweight([
        { date: '2026-12-07', kg: 80.6 },
        { date: '2026-12-14', kg: 80 },
      ])?.kg,
    ).toBe(80);
  });
  it('das Schema weist Unsinn zurück', () => {
    expect(LocationSchema.safeParse({ ...home(), plates: [{ kg: -1, count: 2 }] }).success).toBe(false);
    expect(LocationSchema.safeParse({ ...home(), gear: [{ ...kb(), load: { kind: 'magic' } }] }).success).toBe(false);
  });
});
