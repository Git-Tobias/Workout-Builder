import { describe, expect, it } from 'vitest';
import { sameContent } from '../../src/core/same';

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
