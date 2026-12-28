// „Heute leichter oder schwerer“ (E-298), Sätze aus docs/spezifikation/start.md.
import { describe, expect, it } from 'vitest';
import { byId } from '../../src/core/library/exercise';
import { START_EXERCISES } from '../../src/core/library/start-exercises';
import type { Entry, Format, Load, Module, Workout } from '../../src/core/timer/model';
import { windowWork } from '../../src/core/workout/balance';
import { backTo, changesBetween } from '../../src/core/workout/changes';
import { bestIds, type HistoryEntry } from '../../src/core/workout/history';
import { timesInRow } from '../../src/core/workout/next';
import { rateItems } from '../../src/core/workout/review';
import { type Lever, varied } from '../../src/core/workout/variant';
import { HL, WAY } from '../../src/i18n/de';

const lib = byId(START_EXERCISES);
const entry = (id: string, value: number, load?: Load, over: Partial<Entry> = {}): Entry => ({
  id,
  exerciseId: id,
  name: lib.get(id)?.name ?? id,
  measure: 'reps',
  dose: { mode: 'fixed', value },
  ...(load ? { load } : {}),
  ...over,
});
const mod = (format: Format, entries: Entry[], over: Partial<Module> = {}): Module => ({
  id: over.role ?? 'm',
  role: 'Hauptteil',
  title: '',
  format,
  entries,
  transition: { kind: 'direct' },
  ...over,
});
const wo = (...modules: Module[]): Workout => ({ id: 'w', name: 'Test', modules });
const time = (rounds: number, over: object = {}): Format => ({ kind: 'forTime', rounds, ...over });
const KB = [16, 20, 24, 28, 32];
const swing = entry('kb-swing', 10, { range: 'Moderate', fromRange: true, kg: 24 });
const push = entry('push-up', 10);

/** Was sich ändert, als „5 → 4 Runden“; leer, wenn es den Weg nicht gibt. */
const way = (w: Workout, lever: Lever, up: boolean, over: { loads?: number[] | undefined; rested?: boolean } = {}) => {
  const loads = 'loads' in over ? over.loads : KB;
  const after = varied(w, lever, up, { lib, loadsFor: () => loads, rested: over.rested ?? false });
  return after ? HL.changes(changesBetween(w, after)) : '';
};

describe('Kürzer und länger', () => {
  it.each<[string, Format, string, string, string]>([
    ['For Time', time(5), '5 → 4 Runden', '5 → 6 Runden', '5 → 2 Runden'],
    ['For Time mit vielen Runden', time(10), '10 → 8 Runden', '10 → 11 Runden', '10 → 5 Runden'],
    ['drei Runden', time(3), '3 → 2 Runden', '3 → 4 Runden', '3 → 2 Runden'],
    ['zwei Runden bleiben mindestens', time(2), '', '2 → 3 Runden', ''],
    ['eine Runde bleibt eine', time(1), '', '', ''],
    ['AMRAP', { kind: 'amrap', durationSec: 1200 }, '20 → 16 min', '20 → 22 min', '20 → 10 min'],
    ['kurzer AMRAP', { kind: 'amrap', durationSec: 60 }, '', '1 → 2 min', ''],
    ['EMOM', { kind: 'everyX', intervalSec: 60, rounds: 10 }, '10 → 8 Runden', '10 → 11 Runden', '10 → 5 Runden'],
    [
      'EMOM im Wechsel in ganzen Durchgängen',
      { kind: 'everyX', intervalSec: 60, rounds: 12, turns: true },
      '12 → 10 Runden',
      '12 → 14 Runden',
      '12 → 6 Runden',
    ],
    [
      'Intervalle',
      { kind: 'intervals', workSec: 40, restSec: 20, rounds: 8, skipLastRest: false },
      '8 → 6 Runden',
      '8 → 10 Runden',
      '8 → 4 Runden',
    ],
    ['Stufen je Intervall', { kind: 'intervals', workSec: 20, restSec: 20, rounds: 4, stepSec: 10, skipLastRest: false }, '', '', ''],
  ])('%s', (_, format, less, more, half) => {
    const w = wo(mod(format, [swing, push]));
    expect([way(w, 'length', false), way(w, 'length', true), way(w, 'length', false, { rested: true })]).toEqual([less, more, half]);
  });
  it('länger nur, solange die Schätzung unter dem Cap bleibt', () => {
    expect(way(wo(mod(time(5, { capSec: 60 }), [push])), 'length', true)).toBe('');
    expect(way(wo(mod(time(5, { capSec: 3600 }), [push])), 'length', true)).toBe('5 → 6 Runden');
  });
  it('vor einem AMRAP in der Restzeit bleiben die Runden, sonst würde nur er länger', () => {
    const rest = mod({ kind: 'amrapUntilCap' }, [push], { role: 'Finisher' });
    expect(way(wo(mod(time(5, { capSec: 900 }), [push]), rest), 'length', false)).toBe('');
  });
  it('ein AMRAP mit Schema wird kürzer, die Stufen bleiben', () => {
    const w = wo(mod({ kind: 'amrap', durationSec: 600 }, [push], { schema: [21, 15, 9] }));
    expect([way(w, 'length', false), way(w, 'amount', false)]).toEqual(['10 → 8 min', '']);
  });
  it('Warm-up, Cool-down und Pausen ändern sich nie', () => {
    const w = wo(
      mod(time(5), [push], { role: 'Warm-up' }),
      mod({ kind: 'rest', durationSec: 300 }, [], { role: 'Pause' }),
      mod(time(5), [push], { role: 'Cool-down' }),
    );
    for (const lever of ['length', 'amount', 'load'] as const) expect(way(w, lever, false)).toBe('');
  });
});

describe('Weniger und mehr je Übung', () => {
  it('feste Mengen um ein Fünftel weniger, ein Zehntel mehr; Max bleibt', () => {
    const w = wo(mod(time(3), [entry('push-up', 20), entry('run', 400, undefined, { measure: 'meters' })]));
    expect(way(w, 'amount', false)).toBe('Push-up 20 → 16 Wdh · Run 400 → 300 m');
    expect(way(w, 'amount', true)).toBe('Push-up 20 → 22 Wdh · Run 400 → 450 m');
    expect(way(wo(mod(time(3), [entry('push-up', 0, undefined, { dose: { mode: 'max' } })])), 'amount', false)).toBe('');
    expect(way(wo(mod(time(3), [entry('push-up', 1)])), 'amount', false)).toBe('');
  });
  it('ein Schema wird kleiner oder größer', () => {
    const w = wo(mod(time(3), [entry('thruster', 0, undefined, { dose: { mode: 'schema', factor: 1 } })], { schema: [21, 15, 9] }));
    expect([way(w, 'amount', false), way(w, 'amount', true), way(w, 'length', false)]).toEqual([
      '21-15-9 → 18-12-6',
      '21-15-9 → 24-18-12',
      '',
    ]);
  });
  it('nach langer Pause die Hälfte', () => {
    const w = wo(mod(time(3), [entry('thruster', 0, undefined, { dose: { mode: 'schema', factor: 1 } })], { schema: [21, 15, 9] }));
    expect(way(w, 'amount', false, { rested: true })).toBe('21-15-9 → 11-8-5');
    expect(way(wo(mod(time(3), [push])), 'amount', false, { rested: true })).toBe('Push-up 10 → 5 Wdh');
    expect(way(wo(mod(time(3), [push])), 'amount', true, { rested: true })).toBe('Push-up 10 → 11 Wdh');
  });
  it('nicht im AMRAP; mehr nur, solange es ins Fenster passt', () => {
    expect(way(wo(mod({ kind: 'amrap', durationSec: 600 }, [push])), 'amount', false)).toBe('');
    const full = wo(mod({ kind: 'everyX', intervalSec: 30, rounds: 10 }, [entry('push-up', 20)]));
    expect([way(full, 'amount', true), way(full, 'amount', false)]).toEqual(['', 'Push-up 20 → 16 Wdh']);
  });
  it('in Intervallen gibt der Timer die Haltezeit vor, ein Schema ohne Übung darauf ändert nichts (B-297)', () => {
    const plank = entry('plank', 40, undefined, { measure: 'seconds' });
    const w = wo(mod({ kind: 'intervals', workSec: 40, restSec: 20, rounds: 8, skipLastRest: false }, [plank, push]));
    expect(way(w, 'amount', false)).toBe('Push-up 10 → 8 Wdh');
    expect(way(wo(mod(time(3), [push], { schema: [21, 15, 9] })), 'amount', false)).toBe('Push-up 10 → 8 Wdh');
    // Auf 5 s gerundet bleibt es in jeder Stufe bei 5 s.
    const short = entry('plank', 0, undefined, { measure: 'seconds', dose: { mode: 'schema', factor: 1 } });
    expect(way(wo(mod(time(3), [short], { schema: [1, 2, 3] })), 'amount', true)).toBe('');
    // Im Wechsel kommt jede hier nur einmal dran, also nie zur zweiten Stufe.
    const half = (id: string) => entry(id, 0, undefined, { dose: { mode: 'schema', factor: 0.5 } });
    const emom = (rounds: number): Format => ({ kind: 'everyX', intervalSec: 60, rounds, turns: true });
    const turns = (rounds: number) => way(wo(mod(emom(rounds), [half('push-up'), half('air-squat')], { schema: [1, 2] })), 'amount', true);
    expect([turns(2), turns(4)]).toEqual(['', '1-2 → 2-3']);
  });
  it('was nie drankommt, ändert sich nicht: zwei Intervalle, drei Übungen (B-299)', () => {
    const max = (id: string) => entry(id, 0, undefined, { dose: { mode: 'max' } });
    const w = (rounds: number) =>
      wo(mod({ kind: 'intervals', workSec: 40, restSec: 20, rounds, skipLastRest: false }, [max('push-up'), max('burpee'), swing]));
    expect([way(w(2), 'amount', false), way(w(3), 'amount', false)]).toEqual(['', 'KB Swing 10 → 8 Wdh']);
    expect([way(w(2), 'load', false), way(w(3), 'load', false)]).toEqual(['', 'KB Swing 24 → 20 kg']);
  });
  it('auch ein größeres Schema muss ins Fenster passen (B-294)', () => {
    const hold = entry('plank', 0, undefined, { measure: 'seconds', dose: { mode: 'schema', factor: 1 } });
    const emom = (intervalSec: number) => wo(mod({ kind: 'everyX', intervalSec, rounds: 3 }, [hold], { schema: [60, 55, 50] }));
    expect([way(emom(60), 'amount', true), way(emom(90), 'amount', true)]).toEqual(['', '60-55-50 → 65-60-55']);
    expect(way(emom(60), 'amount', false)).toBe('60-55-50 → 55-50-45');
    // Feste Mengen daneben wachsen nur, wenn sie mit dem größeren Schema noch hineinpassen.
    const both = wo(mod({ kind: 'everyX', intervalSec: 95, rounds: 3 }, [hold, entry('push-up', 10)], { schema: [60, 55, 50] }));
    const [grown] = varied(both, 'amount', true, { lib, loadsFor: () => undefined })?.modules ?? [];
    expect(grown?.schema).toEqual([65, 60, 55]);
    expect(Math.max(...windowWork(grown as Module, lib))).toBeLessThanOrEqual(95);
  });
  it('folgt eine Übung „Nach RPE“ dem Schema, bleibt es: Weniger Wdh hieße sonst mehr Gewicht (B-295)', () => {
    const byRpe = entry('back-squat', 0, { kg: 100, byRpe: true }, { dose: { mode: 'schema', factor: 1 } });
    const w = (e: Entry) => wo(mod(time(3), [e], { schema: [9, 6, 3] }));
    expect(way(w(byRpe), 'amount', false)).toBe('');
    expect(way(w({ ...byRpe, load: { kg: 100 } }), 'amount', false)).toBe('9-6-3 → 8-5-2');
  });
});

describe('Leichtere und schwerere Gewichte', () => {
  const w = wo(mod(time(3), [swing, push]));
  it('rund ein Zehntel leichter bzw. ein Zwanzigstel schwerer, mit dem, was am Ort liegt', () => {
    expect([way(w, 'load', false), way(w, 'load', true)]).toEqual(['KB Swing 24 → 20 kg', 'KB Swing 24 → 28 kg']);
    const bar = wo(mod(time(3), [entry('back-squat', 5, { kg: 100 })]));
    const plates = Array.from({ length: 80 }, (_, i) => 20 + i * 2.5);
    expect([way(bar, 'load', false, { loads: plates }), way(bar, 'load', true, { loads: plates })]).toEqual([
      'Back Squat 100 → 90 kg',
      'Back Squat 100 → 105 kg',
    ]);
    // Ohne Ort nur die Langhantel.
    expect([way(bar, 'load', false, { loads: undefined }), way(w, 'load', false, { loads: undefined })]).toEqual([
      'Back Squat 100 → 90 kg',
      '',
    ]);
  });
  it('dazwischen zählt das nähere: 40 kg werden 35, nicht 37,5', () => {
    const plates = [30, 32.5, 35, 37.5, 40, 42.5, 45];
    const bar = wo(mod(time(3), [entry('thruster', 5, { kg: 40 })]));
    expect([way(bar, 'load', false, { loads: plates }), way(bar, 'load', true, { loads: plates })]).toEqual([
      'Thruster 40 → 35 kg',
      'Thruster 40 → 42,5 kg',
    ]);
  });
  it('mehr als ein Drittel schwerer ist kein „etwas schwerer“: 24 → 32 geht, 15 → 22,5 nicht', () => {
    const at = (kg: number, loads: number[]) => way(wo(mod(time(3), [entry('kb-swing', 10, { kg })])), 'load', true, { loads });
    expect([at(24, [16, 24, 32]), at(15, [10, 15, 22.5])]).toEqual(['KB Swing 24 → 32 kg', '']);
  });
  it('ein Zusatz wird rund halb so schwer bzw. ein Viertel schwerer', () => {
    const steps = [-20, -15, 0, 2.5, 5, 7.5, 10, 12.5, 15];
    const vest = wo(mod(time(3), [entry('pull-up', 5, { kind: 'added', kg: 10 })]));
    expect([way(vest, 'load', false, { loads: steps }), way(vest, 'load', true, { loads: steps })]).toEqual([
      'Pull-up BW + 10 → BW + 5 kg',
      'Pull-up BW + 10 → BW + 12,5 kg',
    ]);
  });
  it('„Nach RPE“ bleibt auch in der Menge: Mit weniger Wdh würde sonst das Gewicht schwerer', () => {
    expect(way(wo(mod(time(3), [entry('back-squat', 5, { kg: 100, byRpe: true })])), 'amount', false)).toBe('');
  });
  it('gibt es kein leichteres, „Nach RPE“ oder nur Körpergewicht, bleibt es', () => {
    expect(way(w, 'load', false, { loads: [24, 28] })).toBe('');
    expect(way(wo(mod(time(3), [push, entry('back-squat', 5, { kg: 100, byRpe: true })])), 'load', false)).toBe('');
  });
  it('das geänderte Gewicht ist kein Arbeitsgewicht mehr', () => {
    const after = varied(w, 'load', false, { lib, loadsFor: () => KB });
    expect([after?.today, after?.modules[0]?.entries[0]?.load]).toEqual(['lighter', { range: 'Moderate', kg: 20 }]);
  });
});

describe('Danach und Verlauf', () => {
  const w = wo(mod(time(3), [swing]));
  const result = { moduleIndex: 0, startMs: 0, endMs: 300_000, splitsMs: [], rounds: 3, capped: false, skipped: false };
  const [it2] = rateItems(w, [result], lib);
  if (!it2) throw new Error('keine Zeile');
  const at = (id: string, endMs: number, workout: Workout): HistoryEntry => ({
    id,
    workoutId: 'w',
    date: '2026-12-01',
    endedAt: 0,
    grossMs: endMs,
    results: [{ ...result, endMs }],
    workout,
    review: { stars: 3, rpe: { [it2.key]: 5 }, targets: { [it2.key]: 7 }, extraReps: {} },
    v: 1,
  });
  const lighter = varied(w, 'load', false, { lib, loadsFor: () => KB }) as Workout;

  it('zählt nicht für „zum 2. Mal“', () => {
    expect(timesInRow(it2, 5, w, [at('a', 1, { ...w, today: 'lighter' }), at('b', 1, w)], lib)).toBe(2);
  });
  it('„Bestes“ nur gegen Male, die ebenso leichter waren', () => {
    expect([...bestIds([at('a', 300_000, w), at('b', 290_000, w), at('c', 200_000, lighter)])]).toEqual(['b']);
  });
  it('„So übernehmen“ nimmt Runden und Mengen, Arbeitsgewichte bleiben', () => {
    const more = varied(w, 'length', true, { lib, loadsFor: () => KB }) as Workout;
    expect(backTo(w, more)?.modules[0]?.format).toEqual(time(4));
    expect(backTo(w, lighter)).toBeUndefined();
  });
});

it('So steht es im Blatt', () => {
  const w = wo(mod(time(5), [push]));
  const list = changesBetween(w, wo(mod(time(4), [push]))).list;
  expect(WAY.sub({ from: 900, to: 720 }, list)).toBe('≈ 12 statt 15 min · 5 → 4 Runden');
  expect(WAY.sub({ from: 900, to: 890 }, [...list, ...list])).toBe('5 → 4 Runden · 5 → 4 Runden');
  expect(WAY.sub({ from: 900, to: 890 }, [...list, ...list, ...list, ...list])).toBe('5 → 4 Runden · und 3 weitere');
  expect(WAY.only(list)).toBe('5 → 4 Runden, nur für diesen Start');
  expect(WAY.rested(16)).toBe('Letztes Workout vor 16 Tagen. Zum Einstieg reicht etwa die Hälfte.');
});
