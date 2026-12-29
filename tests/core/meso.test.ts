import { describe, expect, it } from 'vitest';
import { parseWeekGoals } from '../../src/core/calendar/goals';
import { defaultMicros, lastName, MAX_NAME, MAX_NUMBER, MAX_WEEKS, nextNumber, nextStart, weekNames } from '../../src/core/calendar/meso';

const named = (...all: [week: string, atp?: string][]) => all.map(([week, atp]) => ({ week, ...(atp ? { atp } : {}) }));

describe('Mesozyklus anlegen (E-310, docs/spezifikation/kalender.md)', () => {
  it('nennt Mesozyklus, Woche darin und Mikrozyklus, auch über den Jahreswechsel', () => {
    const names = weekNames({ start: '2026-12-21', name: 'Base', number: 3, micros: defaultMicros('Base', 4) });
    expect([...names]).toEqual([
      ['2026-12-21', 'Base 3 · W1 · Build'],
      ['2026-12-28', 'Base 3 · W2 · Build'],
      ['2027-01-04', 'Base 3 · W3 · Build'],
      ['2027-01-11', 'Base 3 · W4 · Deload'],
    ]);
    expect([...weekNames({ start: '2026-12-21', name: 'Hyrox', number: 0, micros: ['Race'] }).values()]).toEqual(['Hyrox · W1 · Race']);
  });

  it('schlägt je Woche einen Mikrozyklus vor', () => {
    expect(defaultMicros('Peak', 3)).toEqual(['Peak', 'Peak', 'Taper']);
    expect(defaultMicros('Transition', 2)).toEqual(['Transition', 'Transition']);
    expect(defaultMicros('Hyrox', 2)).toEqual(['Build', 'Deload']);
    // Eine einzelne Woche ist keine leichte.
    expect(defaultMicros('Base', 1)).toEqual(['Build']);
  });

  it('zählt den letzten Mesozyklus dieses Namens weiter', () => {
    const weeks = named(
      ['2026-12-14', 'Base 2 · W4 · Deload'],
      ['2026-10-05', 'Build 4 · W1 · Build'],
      ['2026-09-07', 'Transition · W1 · Transition'],
      ['2026-12-28', 'Base 7 · W1 · Build'],
    );
    expect(lastName('2026-12-21', weeks)).toBe('Base');
    // Was danach kommt, zählt nicht.
    expect(nextNumber('Base', '2026-12-21', weeks)).toBe(3);
    expect(nextNumber('Build', '2026-12-21', weeks)).toBe(5);
    expect(nextNumber('Peak', '2026-12-21', weeks)).toBe(1);
    expect(nextNumber('Transition', '2026-12-21', weeks)).toBe(0);
    expect(nextNumber('Hyrox', '2026-12-21', weeks)).toBe(0);
    expect(nextNumber('Base', '2026-12-21', named(['2026-12-14', 'Base 20 · W4']))).toBe(MAX_NUMBER);
  });

  it('eine Zahl über 20 gehört zum eigenen Namen, nicht zur Nummer (B-308)', () => {
    const weeks = named(['2026-12-14', 'Hyrox 2027 · W4 · Deload']);
    expect(lastName('2026-12-21', weeks)).toBe('Hyrox 2027');
    expect(nextNumber('Hyrox 2027', '2026-12-21', weeks)).toBe(0);
    expect(nextNumber('Hyrox 2027', '2026-12-21', named(['2026-12-14', 'Hyrox 2027 2 · W4 · Deload']))).toBe(3);
  });

  it('beginnt ohne Vorgänger bei „Base 1“; frei Geschriebenes gehört zu keinem Mesozyklus', () => {
    const weeks = named(['2026-12-14', 'Urlaub'], ['2026-12-07']);
    expect(lastName('2026-12-21', weeks)).toBe('Base');
    expect(nextNumber('Base', '2026-12-21', weeks)).toBe(1);
  });

  it('beginnt hinter der letzten benannten Woche, frühestens in dieser', () => {
    expect(nextStart('2026-12-21', [])).toBe('2026-12-21');
    expect(nextStart('2026-12-21', named(['2026-12-07', 'Base 2 · W4 · Deload']))).toBe('2026-12-21');
    expect(nextStart('2026-12-21', named(['2026-12-28', 'Base 3 · W2'], ['2026-12-21', 'Base 3 · W1'], ['2027-02-01']))).toBe('2027-01-04');
  });

  it('auch der längste Name passt in die Wochenziele', () => {
    const micros = Array.from({ length: MAX_WEEKS }, () => 'Transition' as const);
    for (const [week, atp] of weekNames({ start: '2026-12-21', name: 'x'.repeat(MAX_NAME), number: MAX_NUMBER, micros }))
      expect(parseWeekGoals({ week, atp, patterns: {}, v: 1 }).ok).toBe(true);
  });
});
