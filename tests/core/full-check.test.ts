import { describe, expect, it } from 'vitest';
import { builtinGear } from '../../src/core/equipment/catalog';
import { loadsOf, readKg, weightRange } from '../../src/core/equipment/loads';
import type { Location } from '../../src/core/equipment/location';
import { type Exercise, MAX_KG } from '../../src/core/library/exercise';
import { START_EXERCISES } from '../../src/core/library/start-exercises';
import type { Entry, Format, Load, Module } from '../../src/core/timer/model';
import { doneEntries } from '../../src/core/workout/balance';
import { entryFrom, newModule, newWorkout, problems, withFormat, withSchema } from '../../src/core/workout/edit';
import { offerLoads } from '../../src/core/workout/review';
import { parseWorkoutText, workoutToText } from '../../src/core/workout/text';
import { moduleHead } from '../../src/i18n/de';

// Gesamtprüfung vom 24.12.2026 (B-146 bis B-152).
const exercise = (name: string): Exercise => {
  const ex = START_EXERCISES.find((e) => e.name === name);
  if (!ex) throw new Error(name);
  return ex;
};
const lib = new Map(START_EXERCISES.map((e) => [e.id, e]));
let ids = 0;
const newId = () => `i${ids++}`;
const mod = (format: Format, over: Partial<Module> = {}): Module => ({ ...newModule(newId()), format, ...over });
const entry = (name: string, m: Module, over: Partial<Entry> = {}): Entry => ({
  ...entryFrom(exercise(name), newId(), m, undefined, () => undefined),
  ...over,
});
const text = (...modules: Module[]) => workoutToText({ ...newWorkout('w', 'x', 0), name: 'T', modules });
const read = (t: string, before: readonly Module[] = []) =>
  parseWorkoutText(t, { exercises: START_EXERCISES, equipLabel: () => undefined, newId, before }).modules;

describe('„Als Text“ ohne Änderung ändert nichts', () => {
  it('Schema mit einer Stufe bleibt ein Schema (B-146)', () => {
    for (const format of [
      { kind: 'forTime', rounds: 1 },
      { kind: 'amrap', durationSec: 720 },
      { kind: 'everyX', intervalSec: 60, rounds: 10 },
    ] as const) {
      const m = withSchema(mod(format), [5]);
      const before = [{ ...m, entries: [entry('Push-up', m), entry('Air Squat', m, { dose: { mode: 'schema', factor: 2 } })] }];
      const [back] = read(text(...before), before);
      expect(back?.schema).toEqual([5]);
      expect(back?.entries.map((e) => e.dose)).toEqual(before[0]?.entries.map((e) => e.dose));
    }
    // Eine Zahl hinter einer festen Rundenzahl bleibt unbeachtet, statt die Runden zu ändern.
    expect(read('5 Runden For Time 10\n- 10x Push-up')[0]).toMatchObject({ format: { rounds: 5 } });
    expect(read('8 x 20/10 5\n- Push-up')[0]?.schema).toBeUndefined();
  });

  const m = mod({ kind: 'amrap', durationSec: 720 });
  const keeps = (e: Entry) => {
    const before = [{ ...m, entries: [e] }];
    const { id: _, ...now } = read(text(...before), before)[0]?.entries[0] ?? { id: '' };
    const { id: __, ...was } = e;
    expect(now).toEqual(was);
  };
  it('Bereich, der nicht zu den Wdh passt, gewähltes Equipment und „ohne Last“ bleiben (B-147)', () => {
    const load = (l: Load) => ({ load: l });
    keeps(entry('KB Swing', m, { dose: { mode: 'fixed', value: 20 }, ...load({ range: 'Moderate', kg: 24 }) }));
    keeps(entry('KB Swing', m, load({ kg: 24 })));
    keeps(entry('Pull-up', m, load({ kind: 'added', kg: 10, via: 'vest', gearId: 'alte-weste' })));
    const { load: _, ...without } = entry('KB Swing', m);
    keeps(without);
  });
  it('beidseitig gestellte Übung und krummes Ziel-Tempo bleiben (B-147)', () => {
    const { sides: _, ...both } = entry('Walking Lunge', m);
    keeps(both);
    keeps(entry('Row', m, { target: { kind: 'split500', per10: 41.23 } }));
  });
  it('nur der geänderte Teil einer Zeile ändert sich (B-147)', () => {
    const before = [{ ...m, entries: [entry('KB Swing', m, { dose: { mode: 'fixed', value: 20 }, load: { range: 'Moderate', kg: 24 } })] }];
    const fewer = read(text(...before).replace('20x', '15x'), before)[0]?.entries[0];
    expect(fewer).toMatchObject({ dose: { value: 15 }, load: { range: 'Moderate', kg: 24 } });
    const heavier = read(text(...before).replace('24kg', '28kg'), before)[0]?.entries[0];
    expect(heavier).toMatchObject({ dose: { value: 20 }, load: { kg: 28 } });
  });
});

describe('Werte, die voneinander abhängen', () => {
  it('Schema und Rundenzahl eines For Time stehen immer gleich (B-148)', () => {
    const rounds = (x: Module) => (x.format.kind === 'forTime' ? x.format.rounds : undefined);
    const three = mod({ kind: 'forTime', rounds: 3 });
    const five = withSchema(three, [5]);
    expect(rounds(five)).toBe(1);
    expect(rounds(withSchema(five, [21, 15, 9, 6]))).toBe(4);
    expect(rounds(withFormat(withSchema(mod({ kind: 'amrap', durationSec: 600 }), [1, 2, 3, 4]), 'forTime'))).toBe(4);
    // Vorher stand „3 Runden“ im Titel, obwohl das Schema eine Stufe hat.
    expect(moduleHead(five)).not.toContain('3');
  });
  it('Cap 0 ist keine Cap: Ein AMRAP in der Restzeit braucht eine echte (B-148)', () => {
    const ft = mod({ kind: 'forTime', rounds: 1, capSec: 0 });
    const w = {
      ...newWorkout('w', 'x', 0),
      name: 'T',
      modules: [{ ...ft, entries: [entry('Push-up', ft)] }, mod({ kind: 'amrapUntilCap' })],
    };
    expect(problems(w).map((p) => p.kind)).toEqual(['noCap']);
  });
});

describe('Lasten', () => {
  const place = (load: Location['gear'][number]['load']): Location => ({
    id: 'p',
    name: 'Ort',
    sets: [],
    rules: [],
    gear: [{ ...builtinGear('kettlebell'), load }],
    v: 3,
  });
  it('Gewichte von–bis mit winzigem Schritt hängt nicht (B-150)', () => {
    expect(weightRange(20, 20, 0.004)).toBeUndefined();
    expect(weightRange(0.004, 1, 0.1)).toBeUndefined();
    expect(weightRange(8, 24, 4)).toEqual([8, 12, 16, 20, 24]);
    expect(weightRange(1.25, 5, 1.25)).toEqual([1.25, 2.5, 3.75, 5]);
  });
  it('getipptes Gewicht: über 0 bis 500 kg, auf 10 g genau (B-150)', () => {
    expect(['0', '0,004', '500,1', 'x', ''].map(readKg)).toEqual(Array(5).fill(undefined));
    expect(['0,5', '22,5', '1.254', '500'].map(readKg)).toEqual([0.5, 22.5, 1.25, 500]);
  });
  it('keine mögliche Last über der höchsten speicherbaren (B-151)', () => {
    const many = place({ kind: 'plates', base: 20, own: [{ kg: 25, count: 40 }] });
    const loads = loadsOf(many.gear[0] as Location['gear'][number], many);
    expect(loads.at(-1)).toBe(470);
    expect(Math.max(...loads)).toBeLessThanOrEqual(MAX_KG);
  });
  it('Angebot nach dem Workout rechnet mit der Anzahl des Eintrags (B-152)', () => {
    const loc = place({
      kind: 'fixed',
      items: [
        { kg: 16, count: 2 },
        { kg: 20, count: 1 },
        { kg: 24, count: 2 },
      ],
    });
    const swing = exercise('KB Swing');
    expect(offerLoads(swing, { kg: 16 }, loc, undefined)).toEqual([16, 20, 24]);
    expect(offerLoads(swing, { kg: 16, count: 2 }, loc, undefined)).toEqual([16, 24]);
    expect(offerLoads(swing, { kg: 16 }, undefined, undefined)).toBeUndefined();
  });
});

describe('Mengen', () => {
  it('Max im Intervall kommt auch bei Metern und Kalorien aus Tempo und Arbeitszeit (B-153)', () => {
    const m = mod({ kind: 'intervals', workSec: 20, restSec: 10, rounds: 8, skipLastRest: true });
    const done = (measure: 'meters' | 'calories', per10: number) => {
      const kind = measure === 'meters' ? 'meters' : 'calories';
      const e = entry('Row', m, { measure, dose: { mode: 'max' }, target: { kind, per10 } });
      return doneEntries({ ...m, entries: [e] }, lib, { rounds: 8 })[0]?.done;
    };
    // 40 m je 10 s sind 80 m in 20 s, achtmal; vorher zählten 8 × 200 m.
    expect(done('meters', 40)).toBe(640);
    expect(done('calories', 3)).toBe(48);
  });
});
