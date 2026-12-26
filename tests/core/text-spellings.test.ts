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
    // B-224: Klammern, Doppelpunkt, Zahl und Einheit in anderer Reihenfolge.
    ['AMRAP (12 min)', { kind: 'amrap', durationSec: 720 }],
    ['AMRAP of 12 minutes', { kind: 'amrap', durationSec: 720 }],
    ["AMRAP 12'", { kind: 'amrap', durationSec: 720 }],
    ['AMRAP 1 h', { kind: 'amrap', durationSec: 3600 }],
    ['EMOM (12 min)', { kind: 'everyX', intervalSec: 60, rounds: 12 }],
    ['EMOM: 10 Runden', { kind: 'everyX', intervalSec: 60, rounds: 10 }],
    // Wie bei „EMOM 20“ sind es Minuten; mit „x“ und wenn es nicht aufgeht, Runden.
    ['E2MOM 20', { kind: 'everyX', intervalSec: 120, rounds: 10 }],
    ['E3MOM 15:', { kind: 'everyX', intervalSec: 180, rounds: 5 }],
    ['E2MOM x 20', { kind: 'everyX', intervalSec: 120, rounds: 20 }],
    ['E2MOM 5', { kind: 'everyX', intervalSec: 120, rounds: 5 }],
    ['E2MOM', { kind: 'everyX', intervalSec: 120, rounds: 10 }],
    ['E1:30MOM', { kind: 'everyX', intervalSec: 90, rounds: 10 }],
    ['Jede Minute 10 Runden', { kind: 'everyX', intervalSec: 60, rounds: 10 }],
    ['A) EMOM 10', { kind: 'everyX', intervalSec: 60, rounds: 10 }],
    ['Alle 2 min:', { kind: 'everyX', intervalSec: 120, rounds: 10 }],
    ['Every 2 minutes for 5 sets', { kind: 'everyX', intervalSec: 120, rounds: 5 }],
    ['Every 1:30 x 8', { kind: 'everyX', intervalSec: 90, rounds: 8 }],
    ['RFT', { kind: 'forTime', rounds: 1 }],
    ['RFT 3', { kind: 'forTime', rounds: 3 }],
    ['RFT: 3', { kind: 'forTime', rounds: 3 }],
    ['RFT x 3', { kind: 'forTime', rounds: 3 }],
    ['3RFT', { kind: 'forTime', rounds: 3 }],
    ['For time - 3 rounds', { kind: 'forTime', rounds: 3 }],
    ['Rounds for time', { kind: 'forTime', rounds: 1 }],
    ['Runden auf Zeit:', { kind: 'forTime', rounds: 1 }],
    ['For time: 3 rounds', { kind: 'forTime', rounds: 3 }],
    ['For Time, 3 Runden', { kind: 'forTime', rounds: 3 }],
    ['3 Sätze', { kind: 'forTime', rounds: 3 }],
    ['3 sets for time', { kind: 'forTime', rounds: 3 }],
    ['5 rounds, each for time, of:', { kind: 'forTime', rounds: 5 }],
    // Eine Zeit allein neben For Time ist das Cap.
    ['RFT 20 min', { kind: 'forTime', rounds: 1, capSec: 1200 }],
    ["RFT 20'", { kind: 'forTime', rounds: 1, capSec: 1200 }],
    ['20 min RFT', { kind: 'forTime', rounds: 1, capSec: 1200 }],
    ['20:00 for time', { kind: 'forTime', rounds: 1, capSec: 1200 }],
    ['20 Minuten auf Zeit', { kind: 'forTime', rounds: 1, capSec: 1200 }],
    ['For Time 20:00', { kind: 'forTime', rounds: 1, capSec: 1200 }],
    ['For Time (20 min)', { kind: 'forTime', rounds: 1, capSec: 1200 }],
    ['For time in 20 min', { kind: 'forTime', rounds: 1, capSec: 1200 }],
    ['For Time with a 20 min cap', { kind: 'forTime', rounds: 1, capSec: 1200 }],
    ['For Time, time cap of 20 min', { kind: 'forTime', rounds: 1, capSec: 1200 }],
    ['3 RFT 20 min', { kind: 'forTime', rounds: 3, capSec: 1200 }],
    ['3 RFT / 20 min', { kind: 'forTime', rounds: 3, capSec: 1200 }],
    ['3 rounds for time, 20 min', { kind: 'forTime', rounds: 3, capSec: 1200 }],
    ['For Time 3 Runden, 20 min', { kind: 'forTime', rounds: 3, capSec: 1200 }],
    ['4 Runden, 2 min Pause', { kind: 'forTime', rounds: 4, roundRestSec: 120 }],
    ['4 Runden mit jeweils 90 s Pause', { kind: 'forTime', rounds: 4, roundRestSec: 90 }],
    ['4 Runden mit 2 min Pause zwischen den Runden', { kind: 'forTime', rounds: 4, roundRestSec: 120 }],
    ['5 RFT, 1:30 rest, 20 min cap', { kind: 'forTime', rounds: 5, roundRestSec: 90, capSec: 1200 }],
    ['5 x 3:00/1:00', { kind: 'intervals', rounds: 5, workSec: 180, restSec: 60, skipLastRest: true }],
    ['5 x 3 min / 1 min', { kind: 'intervals', rounds: 5, workSec: 180, restSec: 60, skipLastRest: true }],
    ['5 Runden 3/1 min', { kind: 'intervals', rounds: 5, workSec: 180, restSec: 60, skipLastRest: true }],
    ['5 x 1 min/30 s', { kind: 'intervals', rounds: 5, workSec: 60, restSec: 30, skipLastRest: true }],
    ['5 x 60 s / 30 s Pause', { kind: 'intervals', rounds: 5, workSec: 60, restSec: 30, skipLastRest: true }],
    ['5 x 3 min, 1 min Pause', { kind: 'intervals', rounds: 5, workSec: 180, restSec: 60, skipLastRest: true }],
    ['5 x 3 min mit 1 min Pause', { kind: 'intervals', rounds: 5, workSec: 180, restSec: 60, skipLastRest: true }],
    ['10 x 1 min on 1 min off', { kind: 'intervals', rounds: 10, workSec: 60, restSec: 60, skipLastRest: true }],
    ['4 x 4 min on, 2 min off', { kind: 'intervals', rounds: 4, workSec: 240, restSec: 120, skipLastRest: true }],
    ['3 min Arbeit, 1 min Pause, 5 Runden', { kind: 'intervals', rounds: 5, workSec: 180, restSec: 60, skipLastRest: true }],
    // Reihum, also 3 × 5 Intervalle.
    ['3 Runden, 5 Stationen, 40/20 s', { kind: 'intervals', rounds: 15, workSec: 40, restSec: 20, skipLastRest: true }],
    ['30 on 30 off x 8', { kind: 'intervals', rounds: 8, workSec: 30, restSec: 30, skipLastRest: true }],
    ['Tabata: 6 Runden', { kind: 'intervals', rounds: 6, workSec: 20, restSec: 10, skipLastRest: true }],
    ['Tabata x 4', { kind: 'intervals', rounds: 4, workSec: 20, restSec: 10, skipLastRest: true }],
    ['Tabata 8 × 20/10', { kind: 'intervals', rounds: 8, workSec: 20, restSec: 10, skipLastRest: true }],
    ['Tabata 20/10', { kind: 'intervals', rounds: 8, workSec: 20, restSec: 10, skipLastRest: true }],
    // Die Anzahl hinter dem Timer, gleich wie sie dasteht (B-225).
    ...['Tabata x 4 Runden', 'Tabata 4x', 'Tabata (4 rounds)', 'Tabata for 4 rounds:', 'Tabata, 4 mal', 'Tabata 2 min'].map(
      (head): [string, Format] => [head, { kind: 'intervals', rounds: 4, workSec: 20, restSec: 10, skipLastRest: true }],
    ),
    ...['EMOM x 10 mal', 'EMOM 10 times', 'EMOM – 10 rounds', 'EMOM (10 Sätze)', 'EMOM, 10 Runden'].map((head): [string, Format] => [
      head,
      { kind: 'everyX', intervalSec: 60, rounds: 10 },
    ]),
    ...['For Time x 3', 'For Time x 3 Runden', 'For Time 3 mal', '3x:', '3 mal:'].map((head): [string, Format] => [
      head,
      { kind: 'forTime', rounds: 3 },
    ]),
    ...['Alle 90 s, 8 mal', 'Alle 90 s (8 Runden)', 'Every 90 s x 8 times'].map((head): [string, Format] => [
      head,
      { kind: 'everyX', intervalSec: 90, rounds: 8 },
    ]),
    ...['40/20 (5 Runden)', '40/20 - 5 rounds', '40/20 x 5 mal', '5 x 40/20 Runden', '5 Stationen à 40/20', '5 stations of 40/20'].map(
      (head): [string, Format] => [head, { kind: 'intervals', rounds: 5, workSec: 40, restSec: 20, skipLastRest: true }],
    ),
    ...['5 Stationen 40/20, 3 Runden', '5 Stationen, 40 s Arbeit, 20 s Pause, 3 Runden', '3 Runden: 5 Stationen (40/20)'].map(
      (head): [string, Format] => [head, { kind: 'intervals', rounds: 15, workSec: 40, restSec: 20, skipLastRest: true }],
    ),
  ];
  it.each(FORMATS)('%s', (head, format) => {
    const r = read(head, '10 Push-up');
    expect(r.modules.map((m) => m.format)).toEqual([format]);
    expect(entries(r)).toEqual([['10 Push-up']]);
    expect(r).toMatchObject(clean);
  });
  it('„s“ ist nur allein eine Sekunde: „AMRAP 10 Sit-ups“ dauert 10 min (B-225)', () => {
    const r = read('AMRAP 10 Sit-ups');
    expect(r.modules[0]?.format).toEqual({ kind: 'amrap', durationSec: 600 });
    expect(entries(r)).toEqual([['10 Sit-up']]);
    expect(read('For Time, Cap 10', '10 Sit-ups').modules[0]?.format).toMatchObject({ capSec: 600 });
    expect(entries(read('For Time, Cap 10 Sit-ups'))).toEqual([['10 Sit-up']]);
    expect(read('AMRAP 90 s', '10 Sit-ups').modules[0]?.format).toEqual({ kind: 'amrap', durationSec: 90 });
  });
  it('Zählwörter sind nie eine Übung; eine Anzahl, die zu keinem Timer passt, wird gemeldet (B-225)', () => {
    for (const [head, left] of [
      ['AMRAP 10, 3 Runden', '3 Runden'],
      ['EMOM x 10 for 3 sets', 'for 3 sets'],
      ['AMRAP 10 (3 mal)', '3 mal'],
    ] as const) {
      const r = read(head, '10 Push-up');
      expect(entries(r)).toEqual([['10 Push-up']]);
      expect(r.unread.map((u) => u.text)).toEqual([left]);
    }
    for (const head of ['EMOM Runden', 'AMRAP Minuten']) expect(entries(read(head, '10 Push-up'))).toEqual([['10 Push-up']]);
  });
  it('Steht der Timer vor dem Doppelpunkt, ist er keine Rolle; ein eigenes Wort schon', () => {
    expect(read('EMOM: 10 Runden', '10 Push-up').modules[0]?.role).toBe('Hauptteil');
    expect(read('Kraftausdauer: EMOM 10', '10 Push-up').modules[0]?.role).toBe('Kraftausdauer');
  });
  it('Übung direkt hinter dem Timer, auch mit „of“; eine Zeit vor der Übung ist deren Menge, kein Cap', () => {
    expect(read('5 rounds of 10 KB Swings and 5 Burpees')).toMatchObject({
      modules: [{ format: { kind: 'forTime', rounds: 5 } }],
      ...clean,
    });
    expect(entries(read('5 rounds of 10 KB Swings and 5 Burpees'))).toEqual([['10 KB Swing', '5 Burpee']]);
    expect(read('For Time 20 min: 50 Burpees').modules[0]?.format).toEqual({ kind: 'forTime', rounds: 1, capSec: 1200 });
    expect(entries(read('5 Runden à 10 Burpees'))).toEqual([['10 Burpee']]);
    const plank = read('For Time: 1 min Plank, 50 Burpees');
    expect(plank.modules[0]?.format).toEqual({ kind: 'forTime', rounds: 1 });
    expect(entries(plank)).toEqual([['60s Plank', '50 Burpee']]);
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
  it('„For Time“ und die Runden in zwei Zeilen sind ein Modul, das Cap bleibt', () => {
    for (const head of [
      ['For Time (20 min cap)', '5 rounds of:'],
      ['5 Runden', 'For Time, Cap 20'],
    ])
      expect(read(...head, '10 Burpees').modules, head.join()).toMatchObject([
        { format: { kind: 'forTime', rounds: 5, capSec: 1200 }, entries: [{ name: 'Burpee' }] },
      ]);
    // Mit eigener Rolle ist es ein zweites Modul.
    expect(read('For Time', 'Finisher: 3 Runden', '10 Burpees').modules).toHaveLength(2);
  });
  it('Pause als letzte Zeile im Absatz der Runden liegt zwischen ihnen; ohne Leerzeile vor einem Timer ist sie ein Modul', () => {
    const lines = ['3 Runden', '1 min Wall Ball', '1 min Row', '1 min rest'];
    expect(read(...lines).modules.map((m) => m.format)).toEqual([{ kind: 'forTime', rounds: 3, roundRestSec: 60 }]);
    expect(read(...lines, 'AMRAP 5', '10 Burpees').modules.map((m) => m.format.kind)).toEqual(['forTime', 'rest', 'amrap']);
    // Ein Absatz ist ein Modul: Die Leerzeile kommt erst nach der Pause.
    expect(read(...lines, '', 'AMRAP 5', '10 Burpees').modules.map((m) => m.format)).toEqual([
      { kind: 'forTime', rounds: 3, roundRestSec: 60 },
      { kind: 'amrap', durationSec: 300 },
    ]);
    expect(read(...lines, 'Cap 20').modules.map((m) => m.format)).toEqual([{ kind: 'forTime', rounds: 3, capSec: 1200, roundRestSec: 60 }]);
    const more = read(...lines, '10 Burpees');
    expect(more.modules.map((m) => m.format.kind)).toEqual(['forTime', 'rest']);
    expect(more.unread).toEqual([{ line: 5, text: '10 Burpees' }]);
    // So schreibt die App selbst: Nach einer Leerzeile ist die Pause ein eigenes Modul.
    expect(read('3 Runden', '10 Burpees', '', 'Pause 1').modules.map((m) => m.format.kind)).toEqual(['forTime', 'rest']);
  });
  it('„Death By Burpees“ ist ein EMOM, jede Minute eine Wdh mehr', () => {
    const r = read('Death By Burpees');
    expect(r.modules).toMatchObject([{ format: { kind: 'everyX', intervalSec: 60, rounds: 20 }, entries: [{ name: 'Burpee' }] }]);
    expect(r.modules[0]?.schema).toEqual(Array.from({ length: 20 }, (_, i) => i + 1));
    expect(r).toMatchObject(clean);
  });
  it('EMOM im Wechsel: „ungerade … gerade …“, „Min 1: …“ und „im Wechsel“ (E-255)', () => {
    const turns = { kind: 'everyX', intervalSec: 60, rounds: 16, turns: true };
    const both = [['12 Wall Ball', '8 Pull-up']];
    for (const lines of [
      ['EMOM 16: ungerade 12 Wall Balls, gerade 8 Pull-ups'],
      ['EMOM 16', 'Ungerade: 12 Wall Balls', 'Gerade: 8 Pull-ups'],
      ['EMOM 16', 'ungerade Minuten 12 Wall Balls und gerade Minuten 8 Pull-ups'],
      ['EMOM 16', 'Odd: 12 Wall Balls', 'Even: 8 Pull-ups'],
      ['EMOM 16', 'Odd minutes - 12 Wall Balls', 'Even minutes - 8 Pull-ups'],
      ['EMOM 16', 'Min 1: 12 Wall Balls', 'Min 2: 8 Pull-ups'],
      ['EMOM 16', '- Minute 1: 12 Wall Balls', '- Minute 2: 8 Pull-ups'],
      ['EMOM 16', '1. Minute: 12 Wall Balls', '2. Minute: 8 Pull-ups'],
      ['EMOM 16', 'Min 1+3: 12 Wall Balls', 'Min 2+4: 8 Pull-ups'],
      ['EMOM 16', 'Min 1 und 3: 12 Wall Balls', 'Min 2 und 4: 8 Pull-ups'],
      ['EMOM 16', 'Odd:', '12 Wall Balls', 'Even:', '8 Pull-ups'],
      ['EMOM 16', 'Even: 8 Pull-ups', 'Odd: 12 Wall Balls'],
      ['EMOM 16: Min 2 8 Pull-ups, Min 1 12 Wall Balls'],
      ['EMOM 16 im Wechsel', '12 Wall Balls', '8 Pull-ups'],
      ['EMOM 16, abwechselnd:', '12 Wall Balls', '8 Pull-ups'],
      ['Alternating EMOM 16', '12 Wall Balls', '8 Pull-ups'],
      ['16 min EMOM (alternating)', '12 Wall Balls', '8 Pull-ups'],
    ]) {
      const r = read(...lines);
      expect(
        r.modules.map((m) => m.format),
        lines.join(),
      ).toEqual([turns]);
      expect(entries(r), lines.join()).toEqual(both);
      expect(r, lines.join()).toMatchObject(clean);
    }
  });
  it('EMOM im Wechsel: Was in kein Fenster passt, wird gemeldet; ohne Fenster bleibt es bei allen Übungen', () => {
    const r = read('EMOM 12', 'Min 1: 12 cal Row', 'Min 2: 10 KB Swings + 5 Burpees', 'Min 3: Rest', 'Min 4: 1 min Plank');
    expect(entries(r)).toEqual([['12cal Row', '60s Plank']]);
    expect(r.unread).toEqual([
      { line: 3, text: 'Min 2: 10 KB Swings + 5 Burpees' },
      { line: 4, text: 'Min 3: Rest' },
    ]);
    expect(read('EMOM 12', '10 KB Snatch alternating', '5 Burpees').modules.map((m) => m.format)).toEqual([
      { kind: 'everyX', intervalSec: 60, rounds: 12 },
    ]);
    const under = read('EMOM 12', 'Min 1:', '12 cal Row', '5 Burpees', 'Min 2: 1 min Plank');
    expect(entries(under)).toEqual([['12cal Row', '60s Plank']]);
    expect(under.unread).toEqual([{ line: 4, text: '5 Burpees' }]);
    // Beim AMRAP gibt es keine Fenster.
    expect(read('AMRAP 12', 'Min 1: 12 cal Row').unknown).toHaveLength(1);
  });
  it('EMOM im Wechsel: Die Nummern der Fenster zählen, nicht die Reihenfolge der Zeilen', () => {
    const [row, burpees] = ['12cal Row', '10 Burpee'];
    for (const [lines, expected] of [
      [
        ['EMOM 12', 'Min 1+2: 12 cal Row', 'Min 3: 10 Burpees'],
        [row, row, burpees],
      ],
      [
        ['EMOM 12', 'Min 3: 10 Burpees', 'Min 1/2: 12 cal Row'],
        [row, row, burpees],
      ],
      [
        ['EMOM 5', 'Min 1, 3, 5: 12 cal Row', 'Min 2, 4: 10 Burpees'],
        [row, burpees],
      ],
      [
        ['EMOM 10', 'Min 1, 3, 5: 12 cal Row', 'Min 2, 4: 10 Burpees'],
        [row, burpees, row, burpees, row],
      ],
    ] as const) {
      const r = read(...lines);
      expect(entries(r), lines.join()).toEqual([expected]);
      expect(r, lines.join()).toMatchObject(clean);
    }
    expect(read('EMOM 12', 'Min 1+2: 12 Foo', 'Min 3: 10 Burpees').unknown).toHaveLength(1);
    // Fehlt ein Fenster oder ist eines doppelt belegt, geht es nicht reihum.
    for (const lines of [
      ['Min 1: 12 cal Row', 'Min 3: 10 Burpees'],
      ['Min 1: 12 cal Row', 'Min 1: 10 Burpees', 'Min 2: 8 Pull-ups'],
      ['Odd: 12 cal Row'],
      ['Min 50: 12 cal Row'],
    ]) {
      const r = read('EMOM 60', ...lines);
      expect(entries(r), lines.join()).toEqual([[]]);
      expect(r.unread, lines.join()).toEqual(lines.map((text, i) => ({ line: i + 2, text })));
    }
  });
  it('Strecken-Intervalle mit Pause sind Runden auf Zeit mit Pause dazwischen', () => {
    for (const line of ['5 x 500 m Row, 2 min Pause', '5x500m Row, Pause 2 min', '5 x 500 m Row with 2:00 rest']) {
      const r = read(line);
      expect(r.modules.map((m) => m.format)).toEqual([{ kind: 'forTime', rounds: 5, roundRestSec: 120 }]);
      expect(entries(r)).toEqual([['500m Row']]);
      expect(r).toMatchObject(clean);
    }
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
    ['15/10 Pull-ups', '15 Pull-up'],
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
  it('mehrere bekannte Übungen mit „und“, „and“ oder Komma; Wdh ohne Zahl sind die der Übung davor (B-224)', () => {
    expect(entries(read('AMRAP 10', '10 KB Swings und Burpees'))).toEqual([['10 KB Swing', '10 Burpee']]);
    expect(entries(read('AMRAP 10', '10 KB Swings, 5 Burpees and Pull-ups'))).toEqual([['10 KB Swing', '5 Burpee', '5 Pull-up']]);
    expect(entries(read('AMRAP 10', '400 m Run und 10 Burpees'))).toEqual([['400m Run', '10 Burpee']]);
    // Auch ohne genannte Einheit: Plank zählt Sekunden, Row Kalorien.
    expect(entries(read('AMRAP 10', '7 Burpees, Plank und Push-ups'))).toEqual([['7 Burpee', '30s Plank', '7 Push-up']]);
    expect(entries(read('AMRAP 10', '7 Row, Burpees'))).toEqual([['7cal Row', '10 Burpee']]);
    // Meter gelten nicht für Wdh; „Clean and Press“ ist eine Übung, Unbekanntes bleibt ganz.
    expect(entries(read('AMRAP 10', '400 m Run, Burpees'))[0]?.[1]).not.toContain('400');
    expect(entries(read('AMRAP 10', '10 KB Clean and Press und Pull-ups'))).toEqual([['10 KB Clean & Press', '10 Pull-up']]);
    expect(entries(read('AMRAP 10', '10 KB Clean & Press'))).toEqual([['10 KB Clean & Press']]);
    expect(entries(read('AMRAP 10', '10 KB Clean and Press and Pull-ups, 5 Burpees'))).toEqual([
      ['10 KB Clean & Press', '10 Pull-up', '5 Burpee'],
    ]);
    // Eine Last hinter dem Komma gehört zur Übung davor.
    expect(entries(read('AMRAP 10', '10 KB Swings, 24 kg und Burpees'))).toEqual([['10 KB Swing 24kg', '10 Burpee']]);
    expect(read('AMRAP 10', '10 Quatsch und Unsinn').unknown.map((u) => u.name)).toEqual(['Quatsch und Unsinn']);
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

describe('Schema mit Übungen in derselben Zeile (B-224)', () => {
  const KB = [['Schema KB Thruster', 'Schema Pull-up']];
  it.each([
    ['21-15-9 KB Thrusters und Pull-ups'],
    ['21-15-9 KB Thrusters\nPull-ups'],
    ['21-15-9\nKB Thrusters\nPull-ups'],
    ['For Time: 21-15-9 KB Thrusters, Pull-ups'],
    ['RFT 21-15-9\nKB Thrusters\nPull-ups'],
  ])('%s ist For Time', (text) => {
    const r = read(text);
    expect(r.modules).toHaveLength(1);
    expect(r.modules[0]).toMatchObject({ format: { kind: 'forTime', rounds: 3 }, schema: [21, 15, 9] });
    expect(entries(r)).toEqual(KB);
    expect(r).toMatchObject(clean);
  });
  it('Schema und Cap in einer Zeile sind For Time', () => {
    for (const head of ['21-15-9, 12 min Cap', '21-15-9 Cap 12', '21-15-9 reps (12 min cap)'])
      expect(read(head, 'Burpees').modules, head).toMatchObject([
        { format: { kind: 'forTime', rounds: 3, capSec: 720 }, schema: [21, 15, 9] },
      ]);
  });
  it('Name, Schema und Übungen in einer Zeile', () => {
    const r = read('Fran: 21-15-9 Thrusters and Pull-ups');
    expect(r).toMatchObject({ name: 'Fran', modules: [{ format: { kind: 'forTime', rounds: 3 }, schema: [21, 15, 9] }], ...clean });
    expect(entries(r)).toEqual([['Schema Thruster', 'Schema Pull-up']]);
  });
  it.each([
    ['10 bis 1: KB Swings und Burpees', [10, 9, 8, 7, 6, 5, 4, 3, 2, 1]],
    ['10 to 1 KB Swings and Burpees', [10, 9, 8, 7, 6, 5, 4, 3, 2, 1]],
    ['10-9-8-…-1 KB Swings, Burpees', [10, 9, 8, 7, 6, 5, 4, 3, 2, 1]],
    ['1 bis 5: KB Swings und Burpees', [1, 2, 3, 4, 5]],
    ['2-4-6-...-12 KB Swings und Burpees', [2, 4, 6, 8, 10, 12]],
    ['For Time 5 bis 1: KB Swings und Burpees', [5, 4, 3, 2, 1]],
    // Zwei Zahlen mit Strich bleiben zwei Stufen: So schreibt die App selbst.
    ['10-1 KB Swings und Burpees', [10, 1]],
  ])('%s', (line, schema) => {
    const r = read(line);
    expect(r.modules.map((m) => [m.format.kind, m.schema])).toEqual([['forTime', schema]]);
    expect(entries(r)).toEqual([['Schema KB Swing', 'Schema Burpee']]);
    expect(r).toMatchObject(clean);
  });
  it('„8 bis 10 Push-ups“ und „1-3 min Pause“ sind keine Leitern, es gilt die erste Zahl', () => {
    for (const line of ['8 bis 10 Push-ups', '8-10 Push-ups', '8 to 10 Push-ups']) {
      const r = read('AMRAP 10', line);
      expect(r.modules[0]?.schema).toBeUndefined();
      expect(entries(r)).toEqual([['8 Push-up']]);
      expect(r).toMatchObject(clean);
    }
    expect(entries(read('AMRAP 10', '200-400 m Run'))).toEqual([['200m Run']]);
    for (const line of ['1 bis 3 min Pause', '1-3 min Pause'])
      expect(read('AMRAP 10', '10 Push-ups', line, 'AMRAP 5').modules.map((m) => [m.format.kind, m.schema])).toEqual([
        ['amrap', undefined],
        ['rest', undefined],
        ['amrap', undefined],
      ]);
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
    for (let i = 0; i < 1000; i++) {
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
