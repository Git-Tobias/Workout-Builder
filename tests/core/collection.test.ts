import { describe, expect, it } from 'vitest';
import { type Collection, nameProblem, parseCollection, withMember } from '../../src/core/workout/collection';

// Eigene Sammlungen (E-272), Sätze aus docs/spezifikation/start.md.
const trip: Collection = { id: 'c1', name: 'Urlaub', workouts: ['a', 'b'], v: 1 };

describe('Eigene Sammlungen (E-272)', () => {
  it('ein Workout kommt höchstens einmal hinein und geht ganz wieder heraus', () => {
    expect(withMember(trip, 'c', true).workouts).toEqual(['a', 'b', 'c']);
    expect(withMember(trip, 'a', true).workouts).toEqual(['b', 'a']);
    expect(withMember(trip, 'a', false).workouts).toEqual(['b']);
    expect(withMember(trip, 'fehlt', false)).toEqual(trip);
  });

  it('Name: 1 bis 40 Zeichen, jeder nur einmal, Groß und Klein egal', () => {
    const taken = ['The Girls', 'Urlaub'];
    expect(nameProblem('Tests', taken)).toBeUndefined();
    expect(nameProblem('x'.repeat(40), taken)).toBeUndefined();
    for (const bad of ['', '   ', 'x'.repeat(41)]) expect(nameProblem(bad, taken)).toBe('invalid');
    for (const same of ['urlaub', ' Urlaub ', 'the girls']) expect(nameProblem(same, taken)).toBe('taken');
  });

  it('Unlesbares wird erkannt', () => {
    expect(parseCollection(trip)).toEqual({ ok: true, value: trip });
    for (const bad of [{ ...trip, name: '' }, { ...trip, workouts: undefined }, { ...trip, workouts: [1] }, null])
      expect(parseCollection(bad).ok).toBe(false);
  });
});
