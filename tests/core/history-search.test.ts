import { describe, expect, it } from 'vitest';
import { searchWords } from '../../src/core/library/filter';
import { hasWords, historyWords } from '../../src/core/workout/find';

// Suche im Verlauf (docs/spezifikation/verlauf.md, E-302).
const workout = {
  id: 'w',
  name: 'Montag kurz',
  modules: [
    {
      id: 'm',
      role: 'Hauptteil' as const,
      title: 'Buy-in Beine',
      format: { kind: 'amrap' as const, durationSec: 600 },
      entries: [
        { id: 'e', exerciseId: 'x', name: 'Alter Name', measure: 'reps' as const, dose: { mode: 'fixed' as const, value: 5 } },
        { id: 'f', name: 'Pull-up', measure: 'reps' as const, dose: { mode: 'fixed' as const, value: 5 } },
      ],
      transition: { kind: 'direct' as const },
    },
  ],
};
const review = { stars: 4, rpe: {}, extraReps: {}, note: 'Knie zwickt, ruhiger anfangen.' };
// Nur Name und weitere Namen zählen für die Suche.
const lib = new Map([['x', { id: 'x', name: 'Neuer Name', aliases: ['HSPU'] }]]) as unknown as Parameters<typeof historyWords>[1];
const finds = (query: string, e: Parameters<typeof historyWords>[0] = { workout, review }) =>
  hasWords(historyWords(e, lib), searchWords(query));

describe('Suche im Verlauf', () => {
  it('findet Name, Modultitel, Übung und Notiz, in jeder Schreibweise und Reihenfolge', () => {
    for (const q of ['montag', 'KURZ', 'beine', 'pullup', 'pull-up', 'knie', 'pullup montag', 'anfangen beine'])
      expect(finds(q), q).toBe(true);
  });

  it('findet Übungen unter dem Namen von damals, dem von heute und weiteren Namen', () => {
    for (const q of ['alter', 'neuer', 'hspu']) expect(finds(q), q).toBe(true);
  });

  it('verlangt jedes Suchwort und liest die Notiz wortweise', () => {
    for (const q of ['montag thruster', 'geranf', 'schulter']) expect(finds(q), q).toBe(false);
  });

  it('kommt ohne Notiz und ohne Module aus (freies Training)', () => {
    expect(finds('laufen', { workout: { ...workout, name: 'Laufen im Park', modules: [] } })).toBe(true);
    expect(finds('knie', { workout })).toBe(false);
  });
});
