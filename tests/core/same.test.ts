import { describe, expect, it } from 'vitest';
import { keepOld, sameContent } from '../../src/core/same';

// „Gibt es Ungespeichertes?“ (E-249), „vom Standard abgewichen“ (E-047), „Plan weicht vom Original ab“ (E-183).
describe('gleicher Inhalt', () => {
  it('die Reihenfolge der Felder zählt nicht, fehlend und undefined sind dasselbe', () => {
    expect(sameContent({ a: 1, b: { c: [1, 2], d: undefined } }, { b: { c: [1, 2] }, a: 1 })).toBe(true);
    expect(sameContent(undefined, undefined)).toBe(true);
  });
  it('Werte, Listen und ihre Reihenfolge zählen', () => {
    expect(sameContent({ a: 1 }, { a: '1' })).toBe(false);
    expect(sameContent([1, 2], [2, 1])).toBe(false);
    expect(sameContent({ a: 0 }, {})).toBe(false);
    expect(sameContent({ a: { b: 1 } }, { a: { b: 1, c: null } })).toBe(false);
    expect(sameContent(undefined, {})).toBe(false);
  });
  it('Text mit Klammern und Kommas täuscht nichts vor', () => {
    expect(sameContent({ a: 'x,b:1' }, { a: 'x', b: 1 })).toBe(false);
    expect(sameContent(['a,b'], ['a', 'b'])).toBe(false);
  });
});

describe('Unverändertes bleibt dasselbe Objekt (E-299)', () => {
  const list = () => [
    {
      id: 'b',
      modules: [
        { id: 'm1', rounds: 3 },
        { id: 'm2', rounds: 5 },
      ],
    },
    { id: 'a', modules: [{ id: 'm3', rounds: 1 }] },
  ];
  it('gleicher Inhalt: die alte Liste', () => {
    const was = list();
    expect(keepOld(was, list())).toBe(was);
  });
  it('eine Änderung, etwas Neues davor, etwas weg: Nur das Geänderte ist neu', () => {
    const was = list();
    const [b, a] = list();
    const now = [
      { id: 'c', modules: [] },
      { ...a },
      {
        ...b,
        modules: [
          { id: 'm1', rounds: 4 },
          { id: 'm2', rounds: 5 },
        ],
      },
    ];
    const kept = keepOld(was, now);
    expect(kept).toEqual(now);
    expect(kept[1]).toBe(was[1]);
    expect(kept[2]).not.toBe(was[0]);
    expect(kept[2]?.modules?.[1]).toBe(was[0]?.modules[1]);
    expect(keepOld(was, [a])).toEqual([a]);
  });
  it('je Tag und Woche, in Feldern, vom Leeren und ins Leere', () => {
    const was = { weights: [{ date: '2026-01-01', kg: 80 }], place: 'a' };
    const kept = keepOld(was, {
      weights: [
        { date: '2026-01-02', kg: 81 },
        { date: '2026-01-01', kg: 80 },
      ],
      place: undefined,
    });
    expect(kept).toEqual({
      weights: [
        { date: '2026-01-02', kg: 81 },
        { date: '2026-01-01', kg: 80 },
      ],
      place: undefined,
    });
    expect(kept.weights[1]).toBe(was.weights[0]);
    expect(keepOld([], [{ id: 'a' }])).toEqual([{ id: 'a' }]);
    expect(keepOld([{ id: 'a' }], undefined)).toBe(undefined);
  });
});
