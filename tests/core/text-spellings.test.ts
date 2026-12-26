import { describe, expect, it } from 'vitest';
import { findExercise } from '../../src/core/library/match';
import { START_EXERCISES } from '../../src/core/library/start-exercises';
import type { Entry, Format } from '../../src/core/timer/model';
import { newWorkout } from '../../src/core/workout/edit';
import { parseStoredWorkout } from '../../src/core/workout/schema';
import { type ParsedText, parseWorkoutText } from '../../src/core/workout/text';

// „Als Text“ mit Workouts, wie sie im Netz und am Whiteboard stehen (E-246, B-204 bis B-206).
let n = 0;
const read = (...lines: string[]): ParsedText =>
  parseWorkoutText(lines.join('\n'), { exercises: START_EXERCISES, equipLabel: () => undefined, newId: () => `i${n++}` });

/** „21-15-9 Thruster 43“, „400m Run“, „2x24kg“: kurz, was angekommen ist. */
const short = (e: Entry): string => {
  const amount = e.dose.mode === 'fixed' ? `${e.dose.value}` : e.dose.mode === 'schema' ? 'Schema' : 'max';
  const unit = { reps: '', calories: 'cal', meters: 'm', seconds: 's' }[e.measure];
  const load = e.load?.kg ? ` ${(e.load.count ?? 1) > 1 ? `${e.load.count}x` : ''}${e.load.kg}kg` : '';
  return `${amount}${unit} ${e.name}${load}`;
};
const entries = (r: ParsedText) => r.modules.map((m) => m.entries.map(short));
const clean = { unknown: [], unread: [] };

describe('Workouts aus dem Netz (B-204)', () => {
  it('Fran, Schema in eigener Zeile, Pfund und Männer/Frauen', () => {
    const r = read('Fran', '21-15-9 reps for time of:', '95/65-lb. thrusters', 'Pull-ups');
    expect(r).toMatchObject({ name: 'Fran', ...clean });
    expect(r.modules[0]).toMatchObject({ format: { kind: 'forTime', rounds: 3 }, schema: [21, 15, 9] });
    expect(entries(r)).toEqual([['Schema Thruster 43kg', 'Schema Pull-up']]);
  });
  it('Cindy in ganzen Sätzen', () => {
    const r = read('Cindy', 'Complete as many rounds as possible in 20 minutes of:', '5 pull-ups', '10 push-ups', '15 air squats');
    expect(r).toMatchObject({ name: 'Cindy', ...clean });
    expect(r.modules.map((m) => m.format)).toEqual([{ kind: 'amrap', durationSec: 1200 }]);
    expect(entries(r)).toEqual([['5 Pull-up', '10 Push-up', '15 Air Squat']]);
  });
  it('Helen mit Metern vor und hinter dem Namen, Cap und Rundenpause in eigener Zeile', () => {
    const r = read(
      'Helen (3 rounds for time)',
      '400-meter run',
      '21 KB Swings 24/16 kg',
      'Pull-ups x 12',
      'Rest 1 min between rounds',
      'Time cap: 15 minutes',
    );
    expect(r).toMatchObject({ name: 'Helen', ...clean });
    expect(r.modules.map((m) => m.format)).toEqual([{ kind: 'forTime', rounds: 3, capSec: 900, roundRestSec: 60 }]);
    expect(entries(r)).toEqual([['400m Run', '21 KB Swing 24kg', '12 Pull-up']]);
  });
  it('Buy-in und Cash-out mit nummerierter Liste, langer Strich aus dem PDF', () => {
    const r = read('Buy-in: 1 mile Run', '21–15–9', '1. Thruster 43 kg', '2) Pull-up', 'Cash-out:', '50 Double Unders');
    expect(r.modules.map((m) => [m.role, m.schema?.join('-')])).toEqual([
      ['Buy-in', undefined],
      ['Hauptteil', '21-15-9'],
      ['Buy-out', undefined],
    ]);
    expect(entries(r)).toEqual([['1600m Run'], ['Schema Thruster 43kg', 'Schema Pull-up'], ['50 Double Under']]);
    expect(r).toMatchObject(clean);
  });
});

describe('Kopf eines Moduls (E-246)', () => {
  const FORMATS: readonly [string, Format][] = [
    ['12-minute AMRAP', { kind: 'amrap', durationSec: 720 }],
    ['AMRAP: 20 min', { kind: 'amrap', durationSec: 1200 }],
    ['AMRAP in 12 minutes of:', { kind: 'amrap', durationSec: 720 }],
    ['Every 2 min for 20 min', { kind: 'everyX', intervalSec: 120, rounds: 10 }],
    ['Alle 2 Minuten, 10 Runden', { kind: 'everyX', intervalSec: 120, rounds: 10 }],
    ['Every 90 sec for 12 min', { kind: 'everyX', intervalSec: 90, rounds: 8 }],
    ['Every 3 min x 5 rounds', { kind: 'everyX', intervalSec: 180, rounds: 5 }],
    ['Every minute on the minute for 10 minutes:', { kind: 'everyX', intervalSec: 60, rounds: 10 }],
    ['E3MOM for 5 rounds', { kind: 'everyX', intervalSec: 180, rounds: 5 }],
    ['EMOM 10 Runden', { kind: 'everyX', intervalSec: 60, rounds: 10 }],
    ['3 Runden auf Zeit', { kind: 'forTime', rounds: 3 }],
    ['5 rds for time of:', { kind: 'forTime', rounds: 5 }],
    ['5 Rounds For Time (20 min cap)', { kind: 'forTime', rounds: 5, capSec: 1200 }],
    ['5 RFT, TC 15', { kind: 'forTime', rounds: 5, capSec: 900 }],
    ['5 RFT, 1 min rest between rounds', { kind: 'forTime', rounds: 5, roundRestSec: 60 }],
    ['30 sec on, 30 sec off x 10', { kind: 'intervals', rounds: 10, workSec: 30, restSec: 30, skipLastRest: true }],
    ['40s Arbeit 20s Pause x 5', { kind: 'intervals', rounds: 5, workSec: 40, restSec: 20, skipLastRest: true }],
  ];
  it.each(FORMATS)('%s', (head, format) => {
    const r = read(head, '10 Push-up');
    expect(r.modules.map((m) => m.format)).toEqual([format]);
    expect(entries(r)).toEqual([['10 Push-up']]);
    expect(r).toMatchObject(clean);
  });
  it('Rolle, Schema und Timer in eigenen Zeilen ergeben ein Modul, in jeder Reihenfolge', () => {
    for (const head of [
      ['Finisher', '21-15-9', 'For Time'],
      ['Finisher', 'For Time', '21-15-9'],
      ['Finisher: For Time', '21-15-9'],
    ]) {
      const r = read(...head, 'Burpees');
      expect(r.modules).toHaveLength(1);
      expect(r.modules[0]).toMatchObject({ role: 'Finisher', format: { kind: 'forTime', rounds: 3 }, schema: [21, 15, 9] });
    }
  });
  it('Cap und Rundenpause in eigener Zeile: auch in Klammern, mit 0 gibt es keine (B-111)', () => {
    const format = (line: string) => read('5 Runden For Time', '10 Burpees', line).modules.map((m) => m.format);
    expect(format('(20 min cap)')).toEqual([{ kind: 'forTime', rounds: 5, capSec: 1200 }]);
    expect(format('(1 min rest between rounds)')).toEqual([{ kind: 'forTime', rounds: 5, roundRestSec: 60 }]);
    for (const line of ['Cap 0', 'Time Cap: 0:00', 'Rest 0 between rounds'])
      expect(format(line), line).toEqual([{ kind: 'forTime', rounds: 5 }]);
  });
  it('Pause mit der Zeit vorn ist ein Pausen-Modul', () => {
    expect(read('AMRAP 5', '10 Burpees', '2 min rest', 'AMRAP 5', '10 Thrusters').modules.map((m) => m.format)).toEqual([
      { kind: 'amrap', durationSec: 300 },
      { kind: 'rest', durationSec: 120 },
      { kind: 'amrap', durationSec: 300 },
    ]);
  });
  it('Name und Timer in einer Zeile; „Monday AMRAP“ und „Open 24.1“ bleiben Namen', () => {
    expect(read('Cindy – AMRAP 20', '5 Pull-ups')).toMatchObject({ name: 'Cindy', modules: [{ format: { durationSec: 1200 } }] });
    expect(read('Fran 21-15-9', 'Pull-up')).toMatchObject({ name: 'Fran', modules: [{ schema: [21, 15, 9] }] });
    expect(read('Monday AMRAP', 'AMRAP 20', '5 Pull-ups')).toMatchObject({
      name: 'Monday AMRAP',
      modules: [{ format: { durationSec: 1200 } }],
    });
    expect(read('Open 24.1', 'For Time', 'Burpees').name).toBe('Open 24.1');
  });
  it('Eine Übung mit Menge ist nicht der Name', () => {
    const r = read('KB Swing x 15', 'Burpee x 10');
    expect(r.name).toBeUndefined();
    expect(entries(r)).toEqual([['15 KB Swing', '10 Burpee']]);
  });
});

describe('Zeile einer Übung (E-246, B-205)', () => {
  it.each([
    ['KB Swing 15 x 24 kg', '15 KB Swing 24kg'],
    ['KB Swing 24/16 kg', '10 KB Swing 24kg'],
    ['10 DB Snatch 2x22,5kg', '10 DB Snatch 2x22.5kg'],
    ['15/12 cal Airbike', '15cal Airbike'],
    ['KB Swing: 15', '15 KB Swing'],
    ['Run 400m', '400m Run'],
    ['1,5 km Run', '1500m Run'],
    ['2k Row', '2000m Row'],
    ['50 ft Handstand Walk', '15m Handstand Walk'],
    ['0:30 Plank', '30s Plank'],
    ['Plank 1 min', '60s Plank'],
    ["Farmer's Carry 40 m", '40m Farmer Carry'],
  ])('%s', (line, expected) => {
    const r = read('AMRAP 10', line);
    expect(entries(r)).toEqual([[expected]]);
    expect(r).toMatchObject(clean);
  });
  it('Seiten: „10/10“, „each arm“', () => {
    for (const line of ['10/10 DB Snatch', '10 DB Snatch each arm', '10 DB Snatch pro Seite'])
      expect(read('AMRAP 10', line).modules[0]?.entries[0]).toMatchObject({ name: 'DB Snatch', sides: 'sequential' });
  });
  it('mehrere Übungen in einer Zeile, auch hinter dem Timer; „Thruster, 10 Wdh, 40 kg“ ist eine', () => {
    const r = read('AMRAP 20: 15x KB Swing w/ 32kg, 10x Push-up + 200 m Run');
    expect(entries(r)).toEqual([['15 KB Swing 32kg', '10 Push-up', '200m Run']]);
    expect(entries(read('AMRAP 10', 'Thruster, 10 Wdh, 40 kg'))).toEqual([['10 Thruster 40kg']]);
  });
  it('eine Übung, deren Name auf eine Zahl endet, behält ihn', () => {
    const own = { ...START_EXERCISES[0], id: 'own', name: 'Sprint 100', aliases: [] } as (typeof START_EXERCISES)[number];
    const r = parseWorkoutText('AMRAP 10\n5x Sprint 100', { exercises: [own], equipLabel: () => undefined, newId: () => `i${n++}` });
    expect(r.modules[0]?.entries[0]).toMatchObject({ name: 'Sprint 100', dose: { value: 5 } });
  });
  it('„1-Arm“ und „One Arm“ heißen „Single Arm“, ein Apostroph stört nicht', () => {
    for (const name of ['1-Arm KB Row', 'One Arm KB Rows', "Single-Arm KB Row's"])
      expect(findExercise(name, START_EXERCISES)?.name).toBe('Single Arm KB Row');
    expect(entries(read('AMRAP 10', '12 1-Arm KB Rows'))).toEqual([['12 Single Arm KB Row']]);
  });
});

describe('Nichts fällt still weg (B-206)', () => {
  it('meldet Zeilen mit Zahlen, die nirgends hinpassen, und Übungen nach einer Pause', () => {
    const r = read('AMRAP', '20 min', '10 Burpees', '---', 'Cap 12', 'Pause 2', '10 Thrusters');
    expect(entries(r)).toEqual([['10 Burpee'], []]);
    expect(r.unread).toEqual([
      { line: 2, text: '20 min' },
      { line: 5, text: 'Cap 12' },
      { line: 7, text: '10 Thrusters' },
    ]);
  });
  it('ein Schema mit einer Stufe ist gelesen; eine Zahl, die nicht zum Timer passt, wird gemeldet', () => {
    expect(read('For Time 10', '- Pull-up')).toMatchObject({ modules: [{ schema: [10] }], unread: [] });
    expect(read('5 Runden For Time 10', '- 10x Push-up')).toMatchObject({
      modules: [{ format: { rounds: 5 } }],
      unread: [{ line: 1, text: '10' }],
    });
  });
  it('jede Mischung aus solchen Zeilen bleibt speicherbar, und jede Zeile mit Zahl kommt an oder wird gemeldet', () => {
    const LINES = [
      ...['# Montag', 'Hauptteil', 'Buy-in:', 'Cash-out', '21-15-9', '10-8-6-4-2 reps of:', '---', ''],
      ...['AMRAP 12', 'EMOM for 10 min', 'Every 2 min x 5', 'For Time', '3 RFT', 'Tabata', '30/30 x 4', 'Pause 1', '2 min rest'],
      ...['Cap 12', 'TC 20 min', 'Rest 1 min between rounds', '12:00', '(9/6)', 'x 5'],
      ...['10 Burpees', 'Run 400m', 'KB Swing 15 x 24 kg', '10/10 DB Snatch', '95-lb. thrusters', '10 Foo, 15 Bar', 'max Push-up'],
    ];
    let seed = 7;
    const pick = (): string => {
      seed = (seed * 48271) % 2147483647;
      return LINES[seed % LINES.length] ?? '';
    };
    for (let i = 0; i < 3000; i++) {
      const lines = Array.from({ length: 1 + (i % 9) }, pick);
      const r = read(...lines);
      const stored = parseStoredWorkout({ ...newWorkout('w', 'x', 0), name: r.name ?? 'T', modules: r.modules });
      expect(stored, lines.join('\n')).toBeDefined();
      const lost = new Set(r.unread.map((u) => u.line));
      const named = lines.map((l, k) =>
        lost.has(k + 1) ? 0 : l.includes('Foo') ? 2 : /Burpees|Run|Swing|Snatch|thrusters|Push/.test(l) ? 1 : 0,
      );
      expect(r.modules.flatMap((m) => m.entries).length, lines.join('\n')).toBe(named.reduce((s: number, x) => s + x, 0));
    }
  });
});
