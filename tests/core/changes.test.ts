// Entwicklung eines Workouts (E-297), Sätze aus docs/spezifikation/verlauf.md.
import { describe, expect, it } from 'vitest';
import { fromPace, paceUnit } from '../../src/core/rules/pace';
import { splitSides } from '../../src/core/timer/dose';
import type { Entry, Module, Target, Workout } from '../../src/core/timer/model';
import { backTo, changesBetween } from '../../src/core/workout/changes';
import { HL, NEXT } from '../../src/i18n/de';

const entry = (id: string, value: number, over: Partial<Entry> = {}): Entry => ({
  id,
  exerciseId: id,
  name: id,
  measure: 'reps',
  dose: { mode: 'fixed', value },
  ...over,
});
const wo = (entries: Entry[], over: Partial<Module> = {}): Workout => ({
  id: 'w',
  name: 'Test',
  modules: [
    { id: 'm', role: 'Hauptteil', title: '', format: { kind: 'forTime', rounds: 4 }, entries, transition: { kind: 'direct' }, ...over },
  ],
});
const text = (a: Workout, b: Workout) => HL.changes(changesBetween(a, b));
const pace = (sec: number): Target => ({ kind: 'pace', per10: fromPace(paceUnit('pace'), sec) });
const rounds = (n: number) => ({ format: { kind: 'forTime', rounds: n } as const });

describe('Was sich geändert hat', () => {
  const swing = entry('KB Swing', 10, { load: { kg: 24 } });
  it.each([
    ['Wdh und Runden', wo([swing]), wo([entry('KB Swing', 11, { load: { kg: 24 } })], rounds(5)), '4 → 5 Runden · KB Swing 10 → 11 Wdh'],
    [
      'alles einer Übung zusammen',
      wo([entry('KB Swing', 12, { load: { kg: 24 } })]),
      wo([entry('KB Swing', 8, { load: { kg: 28 } })]),
      'KB Swing 12 → 8 Wdh, 24 → 28 kg',
    ],
    ['Gewicht dazu', wo([entry('Lunge', 10)]), wo([entry('Lunge', 10, { load: { kg: 16, count: 2 } })]), 'Lunge ohne Last → 2 × 16 kg'],
    [
      'Tempo',
      wo([entry('Run', 1000, { measure: 'meters', target: pace(270) })]),
      wo([entry('Run', 1000, { measure: 'meters', target: pace(265) })]),
      'Run 4:30 → 4:25 min/km',
    ],
    [
      'erstes Ziel-Tempo',
      wo([entry('Run', 1000, { measure: 'meters' })]),
      wo([entry('Run', 1000, { measure: 'meters', target: pace(285) })]),
      'Run frei → 4:45 min/km',
    ],
    ['Schema', wo([], { schema: [21, 15, 9] }), wo([], { schema: [24, 18, 12] }), '21-15-9 → 24-18-12'],
    [
      'EMOM mit Schema: Dort sind die Runden frei (B-298)',
      wo([], { schema: [5, 4, 3], format: { kind: 'everyX', intervalSec: 60, rounds: 3 } }),
      wo([], { schema: [5, 4, 3], format: { kind: 'everyX', intervalSec: 60, rounds: 6 } }),
      '3 → 6 Runden',
    ],
    ['nichts', wo([swing]), wo([swing]), ''],
    ['eine Übung mehr', wo([swing]), wo([swing, entry('Burpee', 5)]), 'Aufbau geändert'],
    ['anderes Cap', wo([swing]), wo([swing], { format: { kind: 'forTime', rounds: 4, capSec: 600 } }), 'Aufbau geändert'],
    ['Pause zum nächsten Modul (B-296)', wo([swing]), wo([swing], { transition: { kind: 'rest', sec: 60 } }), 'Aufbau geändert'],
    ['andere Rolle', wo([swing]), wo([swing], { role: 'Finisher' }), 'Aufbau geändert'],
    [
      'anderer Seitenablauf',
      wo([entry('KB Press', 8, { sides: 'alternating' })]),
      wo([entry('KB Press', 8, { sides: 'perRound' })]),
      'Aufbau geändert',
    ],
    [
      'Wdh und eine Übung mehr',
      wo([swing]),
      wo([{ ...swing, dose: { mode: 'fixed', value: 12 } }, entry('Burpee', 5)]),
      'KB Swing 10 → 12 Wdh · Aufbau geändert',
    ],
  ])('%s', (_, a, b, expected) => {
    expect(text(a, b)).toBe(expected);
  });
  it('am Ort anders gerundet, andere Notiz, anderer Name oder andere Ziel-RPE ist keine Änderung', () => {
    const at = (kg: number, over: Partial<Entry> = {}) => wo([entry('Squat', 5, { load: { kg, want: 62.5 }, ...over })]);
    expect(text(at(60), at(62.5, { note: 'tief', cue: 'Brust hoch', prepSec: 3, rpe: 8 }))).toBe('');
  });
  it('„nacheinander“ ist eine Übung, ob geteilt wie im Verlauf oder nicht', () => {
    const at = (n: number) => wo([entry('KB Press', n, { sides: 'sequential' })]);
    expect(text(splitSides(at(8)), at(9))).toBe('KB Press 8 → 9 Wdh');
    expect(text(splitSides(at(8)), at(8))).toBe('');
  });
});

describe('Zurück auf einen Stand', () => {
  const range = (kg: number) => ({ range: 'Moderate', fromRange: true, kg }) as const;
  const then = wo([
    entry('KB Swing', 10, { load: { kg: 24 } }),
    entry('Squat', 5, { load: range(60) }),
    entry('Run', 400, { measure: 'meters' }),
    entry('KB Press', 8, { sides: 'sequential' }),
  ]);
  const now = wo(
    [
      entry('KB Swing', 8, { load: { kg: 28 }, note: 'neu' }),
      entry('Squat', 6, { load: range(70) }),
      entry('Run', 400, { measure: 'meters', target: pace(280) }),
      entry('KB Press', 9, { sides: 'sequential' }),
    ],
    rounds(6),
  );
  it('Mengen, Tempo, Runden und eigene Gewichte wie damals; Arbeitsgewicht und Notiz bleiben', () => {
    const back = backTo(now, splitSides(then));
    expect(back?.modules[0]?.format).toMatchObject({ rounds: 4 });
    expect(back?.modules[0]?.entries).toEqual([
      entry('KB Swing', 10, { load: { kg: 24 }, note: 'neu' }),
      entry('Squat', 5, { load: range(70) }),
      entry('Run', 400, { measure: 'meters' }),
      entry('KB Press', 8, { sides: 'sequential' }),
    ]);
    if (back)
      expect(HL.changes(changesBetween(back, now))).toBe(
        '4 → 6 Runden · KB Swing 10 → 8 Wdh, 24 → 28 kg · Squat 5 → 6 Wdh · Run frei → 4:40 min/km · KB Press 8 → 9 Wdh',
      );
  });
  it('Schema wie damals', () => {
    const at = (schema: number[]) => wo([], { schema, ...rounds(3) });
    expect(backTo(at([24, 18, 12]), at([21, 15, 9]))?.modules[0]?.schema).toEqual([21, 15, 9]);
  });
  it('Ziel-Tempo von damals löst eine Ziel-RPE ab (E-211)', () => {
    const at = (over: Partial<Entry>) => wo([entry('Run', 400, { measure: 'meters', ...over })]);
    const back = backTo(at({ rpe: 8 }), at({ target: pace(280) }));
    expect(back?.modules[0]?.entries[0]).toEqual(entry('Run', 400, { measure: 'meters', target: pace(280) }));
  });
  it('nichts zu tun: gleicher Stand, nur ein anderes Arbeitsgewicht oder ein anderer Aufbau', () => {
    expect(backTo(then, splitSides(then))).toBeUndefined();
    expect(backTo(wo([entry('Squat', 5, { load: range(70) })]), wo([entry('Squat', 5, { load: range(60) })]))).toBeUndefined();
    expect(backTo(wo([entry('Squat', 6)]), wo([entry('Squat', 5), entry('Burpee', 5)]))).toBeUndefined();
  });
});

it('Leiste nach dem Speichern', () => {
  expect(NEXT.changed(['KB Swing 11 Wdh', '5 Runden'], [])).toBe('Nächstes Mal: KB Swing 11\u00a0Wdh, 5\u00a0Runden');
  expect(NEXT.changed(['5 Runden'], ['2026-12-30'])).toBe('Nächstes Mal: 5\u00a0Runden, auch am 30.\u00a0Dez');
  expect(NEXT.changed(['a', 'b', 'c'], ['2026-12-30', '2027-01-02'])).toBe('3\u00a0Änderungen fürs nächste Mal, auch in 2\u00a0Plänen');
});
