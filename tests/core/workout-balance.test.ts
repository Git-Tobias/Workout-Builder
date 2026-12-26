import { describe, expect, it } from 'vitest';
import type { Exercise } from '../../src/core/library/exercise';
import { START_EXERCISES } from '../../src/core/library/start-exercises';
import { splitSides } from '../../src/core/timer/dose';
import type { Entry, Module } from '../../src/core/timer/model';
import { balance, estimatedRounds, moduleSec, needs, workoutSec, workTime } from '../../src/core/workout/balance';
import { newModule, newWorkout } from '../../src/core/workout/edit';

const swing: Exercise = {
  id: 'kb-swing',
  name: 'KB Swing',
  patterns: ['hinge'],
  tempi: ['reps'],
  equipment: 'kettlebell',
  equipmentCount: 1,
  unilateral: false,
  tempo: { reps: 5 },
  source: 'standard',
  v: 1,
};
const lib = new Map([['kb-swing', swing]]);
const sw = (value: number, over: Partial<Entry> = {}): Entry => ({
  id: `e${value}`,
  exerciseId: 'kb-swing',
  name: 'KB Swing',
  measure: 'reps',
  dose: { mode: 'fixed', value },
  ...over,
});
const wo = (...modules: Module[]) => ({ ...newWorkout('w', 'x', 0), name: 'T', modules });

describe('Pausenanteil (E-099, E-243)', () => {
  const row: Exercise = {
    ...swing,
    id: 'row',
    name: 'Row',
    patterns: [],
    tempi: ['calHour', 'split500'],
    equipment: 'rower',
    tempo: { calories: 3, meters: 40 },
  };
  const carry: Exercise = { ...swing, id: 'carry', name: 'Farmer Carry', patterns: ['carry'], tempi: ['meters'], tempo: { meters: 10 } };
  const all = new Map([...lib, ['row', row], ['carry', carry]]);
  const meters = (id: string, value: number, over: Partial<Entry> = {}): Entry => ({
    ...sw(value),
    id,
    exerciseId: id,
    name: id,
    measure: 'meters',
    ...over,
  });
  const forTime = (...entries: Entry[]): Module => ({
    ...newModule('m', 'Hauptteil', 'forTime'),
    format: { kind: 'forTime', rounds: 1 },
    entries,
  });

  it('Rudern dauert so lange wie sein Tempo, auch mit Ziel-Tempo; Wdh und Tragen brauchen Pausen (B-186)', () => {
    expect(moduleSec(forTime(meters('row', 2000)), all)).toBeCloseTo(500);
    expect(moduleSec(forTime(meters('row', 2000, { target: { kind: 'split500', per10: 50 } })), all)).toBeCloseTo(400);
    expect(moduleSec(forTime(meters('row', 30, { measure: 'calories' })), all)).toBeCloseTo(100);
    expect(moduleSec(forTime(meters('carry', 60)), all)).toBeCloseTo(100);
    // Es zählt, was man macht, nicht in welcher Einheit das Tempo steht.
    const timed = new Map([...all, ['carry', { ...carry, tempi: ['split500' as const] }]]);
    expect(moduleSec(forTime(meters('carry', 60)), timed)).toBeCloseTo(100);
    // Gemischt: 400 s Rudern + 30 Swings in 60 s mit 40 % Pause = 100 s.
    expect(moduleSec(forTime(meters('row', 1600), sw(30)), all)).toBeCloseTo(500);
  });
  it('im AMRAP genauso', () => {
    const m: Module = {
      ...newModule('m', 'Hauptteil', 'amrap'),
      format: { kind: 'amrap', durationSec: 1000 },
      entries: [meters('row', 1600), sw(30)],
    };
    expect(estimatedRounds(wo(m), 0, all)).toBeCloseTo(2);
  });
});

describe('Bereitlegen (E-103)', () => {
  it('was in der größeren Zahl schon enthalten ist, steht nicht noch einmal da (B-189)', () => {
    const load = (kg: number, count: number): Partial<Entry> => ({ load: { kg, count } });
    const m: Module = {
      ...newModule('m', 'Hauptteil', 'forTime'),
      entries: [sw(1, load(24, 1)), sw(2, load(24, 2)), sw(3, load(20, 2)), sw(4, load(16, 1))],
    };
    const loads = needs(wo(m), new Map(), (e) => [{ name: 'Kettlebell', ...(e.load ? { load: e.load } : {}) }])[0]?.loads;
    expect(loads?.map((l) => [l.count, l.kg])).toEqual([
      [1, 16],
      [2, 20],
      [2, 24],
    ]);
  });
});

describe('Arbeitszeit je Muster (E-218)', () => {
  it('Menge ÷ Tempo ohne Pausen, Zeit-Übungen mit ihrer Dauer, je Muster ganz; Cal haben kein Muster', () => {
    const both: Exercise = { ...swing, id: 'both', patterns: ['squat', 'pushV'] };
    const all = new Map([...lib, ['both', both]]);
    const e = (id: string, over: Partial<Entry>): Entry => ({ ...sw(10), id, exerciseId: 'both', ...over });
    const m: Module = {
      ...newModule('m', 'Hauptteil', 'forTime'),
      format: { kind: 'forTime', rounds: 3 },
      entries: [sw(30), e('t', { measure: 'seconds', dose: { mode: 'fixed', value: 20 } }), e('c', { measure: 'calories' })],
    };
    expect([...workTime(wo(m), all)]).toEqual([
      ['hinge', 180],
      ['squat', 60],
      ['pushV', 60],
    ]);
    expect([...workTime(wo(m), all, () => ({ rounds: 1 }))][0]).toEqual(['hinge', 60]);
  });
});

describe('Bilanz: Dauer', () => {
  it('feste Formate rechnen genau, For Time aus Tempo mit 40 % Pause, gedeckelt', () => {
    expect(moduleSec(newModule('m', 'Buy-in', 'intervals'), lib)).toBe(8 * 30 - 10);
    expect(moduleSec(newModule('m', 'Hauptteil', 'everyX'), lib)).toBe(600);
    const ft: Module = { ...newModule('m', 'Hauptteil', 'forTime'), entries: [sw(30)] };
    // 3 Runden × 30 Wdh bei 5 Wdh je 10 s = 180 s Arbeit → 300 s mit Pausenanteil.
    expect(moduleSec(ft, lib)).toBeCloseTo(300);
    expect(moduleSec({ ...ft, format: { kind: 'forTime', rounds: 3, capSec: 240 } }, lib)).toBe(240);
  });
  it('ohne Steckbrief rechnet jede Messart mit eigenem Tempo (B-021): 210 m Lauf ≈ 60 s, nicht 700 s', () => {
    const run: Entry = { id: 'r', name: 'Run', measure: 'meters', dose: { mode: 'fixed', value: 210 } };
    const ft: Module = { ...newModule('m', 'Hauptteil', 'forTime'), format: { kind: 'forTime', rounds: 1 }, entries: [run] };
    expect(moduleSec(ft, lib)).toBeCloseTo(100);
  });
  it('Tempo je Messart (B-024, E-159): 1000 m Rudern unter 10 min, nicht 55 min mit 3 Cal je 10 s', () => {
    const row: Exercise = {
      ...swing,
      id: 'row',
      name: 'Row',
      patterns: [],
      tempi: ['calories', 'split500'],
      equipment: 'rower',
      tempo: { calories: 3 },
    };
    const rows: Entry = { id: 'r', exerciseId: 'row', name: 'Row', measure: 'meters', dose: { mode: 'fixed', value: 1000 } };
    const ft: Module = { ...newModule('m', 'Hauptteil', 'forTime'), format: { kind: 'forTime', rounds: 1 }, entries: [rows] };
    const both = new Map([['row', row]]);
    expect(moduleSec(ft, both)).toBeLessThan(10 * 60);
    // In Cal gilt das eigene Tempo: 30 Cal bei 3 je 10 s = 100 s, ohne Pausenanteil (E-243).
    expect(moduleSec({ ...ft, entries: [{ ...rows, measure: 'calories', dose: { mode: 'fixed', value: 30 } }] }, both)).toBeCloseTo(100);
  });
  it('Ziel-Tempo aus dem Editor geht vor dem Steckbrief (E-160): 1000 m bei 2:00 /500 m = 4 min', () => {
    const row: Exercise = {
      ...swing,
      id: 'row',
      name: 'Row',
      tempi: ['calories', 'split500'],
      equipment: 'rower',
      tempo: { calories: 3, meters: 35 },
    };
    const rows: Entry = {
      id: 'r',
      exerciseId: 'row',
      name: 'Row',
      measure: 'meters',
      dose: { mode: 'fixed', value: 1000 },
      target: { kind: 'split500', per10: 5000 / 120 },
    };
    const ft: Module = { ...newModule('m', 'Hauptteil', 'forTime'), format: { kind: 'forTime', rounds: 1 }, entries: [rows] };
    expect(moduleSec(ft, new Map([['row', row]]))).toBeCloseTo(240);
  });
  it('Restzeit-AMRAP füllt das Cap; der Übergang dorthin läuft in derselben Uhr (B-105)', () => {
    const ft: Module = {
      ...newModule('a', 'Hauptteil', 'forTime'),
      format: { kind: 'forTime', rounds: 1, capSec: 900 },
      transition: { kind: 'rest', sec: 60 },
      entries: [sw(60)],
    };
    expect(workoutSec(wo(ft, newModule('b', 'Finisher', 'amrapUntilCap')), lib)).toBe(900);
  });
});

/** Nur Wdh. */
const repsOnly = (reps: number) => ({ reps, meters: 0, seconds: 0 });

describe('Bilanz: Runden und Menge je Muster, Wdh je Bereich', () => {
  it('Wdh je Muster, Bereich aus den Wdh je Satz (E-126)', () => {
    const m: Module = { ...newModule('m', 'Hauptteil', 'forTime'), format: { kind: 'forTime', rounds: 2 }, entries: [sw(15)] };
    expect(balance(wo(m), lib)).toEqual([{ family: 'hinge', amount: repsOnly(30), byRange: { light: 30 } }]);
  });
  it('Arbeitsgewicht-Bereich des Eintrags geht vor; Schema wandert durch die Bereiche', () => {
    const m: Module = {
      ...newModule('m', 'Hauptteil', 'forTime'),
      schema: [21, 15, 9],
      entries: [sw(0, { id: 'a', dose: { mode: 'schema', factor: 1 } }), sw(5, { id: 'b', load: { range: 'Light', kg: 16 } })],
    };
    const [hinge] = balance(wo(m), lib);
    // 21 Volume, 15 Light, 9 Moderate; dazu 3 × 5 als Light (Arbeitsgewicht gewählt).
    expect(hinge).toEqual({ family: 'hinge', amount: repsOnly(60), byRange: { volume: 21, light: 30, moderate: 9 } });
  });
  it('AMRAP: Runden aus Tempo geschätzt, angebrochene Runde anteilig', () => {
    // Eine Runde 15 Wdh = 30 s Arbeit = 50 s mit Pausenanteil; 5 min → 6 Runden, 4 min → 4,8 Runden.
    const a: Module = { ...newModule('m'), format: { kind: 'amrap', durationSec: 300 }, entries: [sw(15)] };
    expect(estimatedRounds(wo(a), 0, lib)).toBeCloseTo(6);
    expect(balance(wo(a), lib)[0]?.amount.reps).toBe(90);
    const b: Module = { ...a, format: { kind: 'amrap', durationSec: 240 } };
    expect(estimatedRounds(wo(b), 0, lib)).toBeCloseTo(4.8);
    expect(balance(wo(b), lib)[0]?.amount.reps).toBe(72);
  });
  it('Restzeit-AMRAP zählt mit der Zeit, die vom Cap übrig bleibt', () => {
    const ft: Module = {
      ...newModule('a', 'Hauptteil', 'forTime'),
      format: { kind: 'forTime', rounds: 1, capSec: 600 },
      entries: [sw(60)],
    };
    const rest: Module = { ...newModule('b', 'Finisher', 'amrapUntilCap'), entries: [sw(15)] };
    // For Time ≈ 200 s, bleiben 400 s → 8 Runden à 15.
    expect(estimatedRounds(wo(ft, rest), 1, lib)).toBeCloseTo(8);
    expect(balance(wo(ft, rest), lib)[0]?.amount.reps).toBe(60 + 120);
  });
  it('Intervalle: je Runde eine Übung reihum; Max aus Tempo × Arbeitszeit', () => {
    const t: Module = { ...newModule('m', 'Hauptteil', 'intervals'), entries: [sw(0, { dose: { mode: 'max' } })] };
    // 8 Runden × 20 s × 5 Wdh je 10 s = 80 Wdh.
    expect(balance(wo(t), lib)[0]).toEqual({ family: 'hinge', amount: repsOnly(80), byRange: { moderate: 80 } });
    const two: Module = { ...t, entries: [sw(10, { id: 'a' }), sw(20, { id: 'b' })] };
    expect(balance(wo(two), lib)[0]?.amount.reps).toBe(4 * 10 + 4 * 20);
  });
  it('Einseitige Übungen zählen mit der Menge je Seite, auch in Metern und Zeit (E-031, E-037, B-223)', () => {
    const count = (rounds: number, ...entries: Entry[]) =>
      balance(wo({ ...newModule('m', 'Hauptteil', 'forTime'), format: { kind: 'forTime', rounds }, entries }), lib)[0];
    // 10/10 sind 10 Wdh, „7 alternating“ sind 7; der Bereich folgt der Menge je Seite.
    expect(count(1, sw(10, { sides: 'sequential' }))).toMatchObject({ amount: repsOnly(10), byRange: { moderate: 10 } });
    expect(count(1, sw(7, { sides: 'alternating' }))?.amount).toEqual(repsOnly(7));
    // Zwei Runden „Seite je Runde“ sind einmal beide Seiten.
    expect(count(2, sw(10, { sides: 'perRound' }))?.amount).toEqual(repsOnly(10));
    expect(
      count(1, sw(30, { measure: 'seconds', sides: 'sequential' }), sw(40, { measure: 'meters', sides: 'alternating' }))?.amount,
    ).toEqual({ reps: 0, meters: 40, seconds: 30 });
    // Im Timer sind „nacheinander“ zwei Zeilen: Das Ergebnis zählt wie der Plan (E-128).
    const two = splitSides(wo({ ...newModule('m', 'Hauptteil', 'amrap'), entries: [sw(10, { sides: 'sequential' })] }));
    expect(balance(two, lib, () => ({ rounds: 3 }))[0]?.amount).toEqual(repsOnly(30));
  });
  it('Die Bereiche ergeben zusammen die Summe, auch wenn halbe Wdh zu runden sind (B-223)', () => {
    const m: Module = {
      ...newModule('m', 'Hauptteil', 'forTime'),
      format: { kind: 'forTime', rounds: 3 },
      schema: [21, 15, 9],
      entries: [sw(0, { dose: { mode: 'schema', factor: 1 }, sides: 'perRound' })],
    };
    const [total] = balance(wo(m), lib);
    // 45 Wdh auf zwei Seiten sind 22,5.
    expect(total?.amount.reps).toBe(23);
    expect(Object.values(total?.byRange ?? {}).reduce((a, b) => a + b, 0)).toBe(23);
    expect(Object.keys(total?.byRange ?? {}).length).toBeGreaterThan(1);
  });
  it('Für Dauer und Arbeitszeit zählen beide Seiten', () => {
    const one = (over: Partial<Entry> = {}): Module => ({
      ...newModule('m', 'Hauptteil', 'forTime'),
      format: { kind: 'forTime', rounds: 1 },
      entries: [sw(10, over)],
    });
    expect(moduleSec(one({ sides: 'alternating' }), lib)).toBeCloseTo(2 * (moduleSec(one(), lib) ?? 0));
    expect(workTime(wo(one({ sides: 'sequential' })), lib).get('hinge')).toBe(40);
  });
  it('Zeit steht neben den Wdh, Unverknüpftes zählt nicht', () => {
    const m: Module = {
      ...newModule('m', 'Hauptteil', 'forTime'),
      format: { kind: 'forTime', rounds: 1 },
      entries: [
        sw(10),
        sw(30, { id: 'p', measure: 'seconds' }),
        { id: 'x', name: 'Unbekannt', measure: 'reps', dose: { mode: 'fixed', value: 50 } },
      ],
    };
    expect(balance(wo(m), lib)[0]).toEqual({
      family: 'hinge',
      amount: { reps: 10, meters: 0, seconds: 30 },
      byRange: { moderate: 10 },
    });
  });
  it('Meter und Zeit stehen in der Bilanz, nach den Mustern mit Wdh; Kalorien zählt kein Muster (E-250)', () => {
    const start = new Map(START_EXERCISES.map((e) => [e.id, e]));
    const entry = (exerciseId: string, measure: Entry['measure'], value: number): Entry => ({
      id: exerciseId,
      name: exerciseId,
      exerciseId,
      measure,
      dose: { mode: 'fixed', value },
    });
    const m: Module = {
      ...newModule('m', 'Hauptteil', 'forTime'),
      format: { kind: 'forTime', rounds: 3 },
      entries: [
        entry('run', 'meters', 400),
        entry('plank', 'seconds', 40),
        entry('farmer-carry', 'meters', 50),
        entry('air-squat', 'reps', 10),
        entry('row', 'calories', 20),
      ],
    };
    expect(balance(wo(m), start).map((t) => [t.family, t.amount])).toEqual([
      ['squat', repsOnly(30)],
      ['gait', { reps: 0, meters: 1200, seconds: 0 }],
      ['carry', { reps: 0, meters: 150, seconds: 0 }],
      ['core', { reps: 0, meters: 0, seconds: 120 }],
    ]);
  });
});

describe('Bilanz: Bereitlegen', () => {
  it('je Gerät alle Lasten (leichteste zuerst), Strecke ohne Gerät, erster Einsatz', () => {
    const a: Module = {
      ...newModule('a', 'Hauptteil', 'forTime'),
      entries: [
        sw(10, { id: 'a', equipment: 'Kettlebell', load: { kg: 24 } }),
        { id: 'r', name: 'Run', measure: 'meters', dose: { mode: 'fixed', value: 200 } },
        { id: 'p', name: 'Pull-up', measure: 'reps', dose: { mode: 'fixed', value: 5 }, equipment: 'Klimmzugstange' },
      ],
    };
    const b: Module = {
      ...newModule('b', 'Finisher'),
      entries: [
        sw(15, { id: 'b', equipment: 'Kettlebell', load: { kg: 16 } }),
        sw(15, { id: 'c', name: 'Goblet Squat', equipment: 'Kettlebell', load: { kg: 16 } }),
        {
          id: 'v',
          name: 'Push-up',
          measure: 'reps',
          dose: { mode: 'fixed', value: 10 },
          equipment: 'Weste',
          load: { kg: 10, kind: 'added' },
        },
      ],
    };
    expect(needs(wo(a, b), new Map(), (e) => (e.equipment ? [{ name: e.equipment, ...(e.load ? { load: e.load } : {}) }] : []))).toEqual([
      { equipment: 'Kettlebell', loads: [{ kg: 16 }, { kg: 24 }], names: ['KB Swing', 'Goblet Squat'], from: 0 },
      { loads: [], meters: 200, names: ['Run'], from: 0 },
      { equipment: 'Klimmzugstange', loads: [], names: ['Pull-up'], from: 0 },
      { equipment: 'Weste', loads: [{ kg: 10, kind: 'added' }], names: ['Push-up'], from: 1 },
    ]);
  });
});
