import { describe, expect, it } from 'vitest';
import { type Location, newGear } from '../../src/core/equipment/location';
import type { Exercise } from '../../src/core/library/exercise';
import type { Entry, Load, Module } from '../../src/core/timer/model';
import {
  type EquipLabel,
  entryFrom,
  mapEntry,
  mapModule,
  moveEntry,
  newModule,
  newWorkout,
  typicalReps,
  withFollowedRanges,
} from '../../src/core/workout/edit';
import type { StoredWorkout } from '../../src/core/workout/schema';
import { parseWorkoutText, workoutToText } from '../../src/core/workout/text';
import { ED } from '../../src/i18n/de';

// Der Bereich folgt den Wdh (E-323), Sätze aus docs/spezifikation/bibliothek.md. Testwerte allgemein (E-007).
const squat: Exercise = {
  id: 'front-squat',
  name: 'Front Squat',
  patterns: ['squat'],
  tempi: ['reps'],
  equipment: 'barbell',
  equipmentCount: 1,
  unilateral: false,
  tempo: { reps: 3 },
  weights: { heavy: 81, moderate: 60, light: 40 },
  source: 'standard',
  v: 1,
};
const { equipment: _, weights: __, ...plain } = squat;
const pullUp: Exercise = {
  ...plain,
  id: 'pull-up',
  name: 'Pull-up',
  patterns: ['pullV'],
  bwTotals: { heavy: 90, moderate: 80 },
  extras: ['dipBelt'],
};
const lib = new Map([squat, pullUp].map((e) => [e.id, e]));
const home: Location = {
  id: 'l',
  name: 'Home',
  sets: [],
  rules: [],
  v: 3,
  gear: [{ ...newGear('g', 'barbell'), load: { kind: 'fixed', items: [40, 60, 80].map((kg) => ({ kg, count: 1 })) } }],
};
const BW = 80;
const label: EquipLabel = (ex, _loc, load) => (load?.kind === 'added' ? `${ex.name} + Dip Belt` : undefined);

const forTime = (over: Partial<Module> = {}): Module => ({ ...newModule('m', 'Hauptteil', 'forTime'), ...over });
const entry = (over: Partial<Entry> = {}, ex = squat, m = forTime()): Entry => ({
  ...entryFrom(ex, 'e', m, undefined, (load) => label(ex, undefined, load), BW),
  ...over,
});
const wo = (...modules: Module[]): StoredWorkout => ({ ...newWorkout('w', 'x', 0), modules });
const fixed = (value: number) => ({ dose: { mode: 'fixed' as const, value } });
/** Eine Änderung im Editor; zurück kommt der Eintrag. */
const changedEntry = (before: StoredWorkout, changed: StoredWorkout, loc?: Location) =>
  withFollowedRanges(before, changed, lib, loc, label, BW).modules.flatMap((m) => m.entries)[0] as Entry;
/** Der Eintrag startet so und bekommt dann diese Menge. */
const edited = (start: Entry, change: Partial<Entry>, m = forTime(), loc?: Location) => {
  const w = wo({ ...m, entries: [start] });
  return changedEntry(
    w,
    mapEntry(w, m.id, start.id, (e) => ({ ...e, ...change })),
    loc,
  );
};
const withLoad = (load: Load): Entry => entry({ load });

describe('Der Bereich folgt den Wdh (E-323)', () => {
  it('10 Wdh Moderate werden mit 5 Wdh Heavy, mit dem Gewicht aus dem Steckbrief, und zurück', () => {
    const start = entry();
    expect(start).toMatchObject({ ...fixed(10), load: { range: 'Moderate', kg: 60 } });
    const heavy = edited(start, fixed(5));
    expect(heavy.load).toEqual({ range: 'Heavy', fromRange: true, kg: 81 });
    expect(edited(heavy, fixed(10)).load).toEqual(start.load);
    expect(edited(start, fixed(20)).load).toEqual({ range: 'Volume', fromRange: true });
    expect(edited(start, fixed(8)).load).toEqual(start.load);
  });
  it('am Ort gerundet, das Ziel bleibt', () => {
    expect(edited(entry(), fixed(5), forTime(), home).load).toEqual({ range: 'Heavy', fromRange: true, kg: 80, want: 81 });
  });
  it('ein von Hand eingetragenes Gewicht bleibt, nur der Bereich wechselt', () => {
    expect(edited(withLoad({ range: 'Moderate', kg: 65 }), fixed(5)).load).toEqual({ range: 'Heavy', kg: 65 });
  });
  it('ein bewusst anderer Bereich bleibt; passt er wieder, folgt er wieder', () => {
    const light: Load = { range: 'Light', fromRange: true, kg: 40 };
    const five = edited(withLoad(light), fixed(5));
    expect(five.load).toEqual(light);
    const fits = edited(five, fixed(15));
    expect(fits.load).toEqual(light);
    expect(edited(fits, fixed(5)).load?.range).toBe('Heavy');
  });
  it('wer im selben Schritt den Bereich wählt, behält seine Wahl', () => {
    const start = entry();
    expect(edited(start, { ...fixed(5), load: { range: 'Light', kg: 40 } }).load).toEqual({ range: 'Light', kg: 40 });
  });
  it('Max, Meter und Zeit ändern ihn nicht; aus Max mit dem Bereich vom Anfang wird er zu den Wdh', () => {
    const heavy = edited(entry(), fixed(5));
    expect(edited(heavy, { dose: { mode: 'max' } }).load).toEqual(heavy.load);
    expect(edited(heavy, { measure: 'seconds', ...fixed(30) }).load).toEqual(heavy.load);
    expect(edited(entry({ dose: { mode: 'max' } }), fixed(5)).load?.range).toBe('Heavy');
  });
  it('„Ohne“ und „Nach RPE“ bleiben', () => {
    const { load: _load, ...none } = entry();
    expect(edited(none, fixed(5)).load).toBeUndefined();
    expect(edited(withLoad({ byRpe: true, kg: 50 }), fixed(5)).load).toEqual({ byRpe: true, kg: 50 });
  });
  it('ändert sich das Schema des Moduls, folgen alle, die es nutzen, nach dem Schnitt', () => {
    const m = forTime({ schema: [21, 15, 9] });
    const w = wo({ ...m, entries: [entry({}, squat, m)] });
    expect(w.modules[0]?.entries[0]).toMatchObject({ dose: { mode: 'schema' }, load: { range: 'Light', kg: 40 } });
    const next = mapModule(w, 'm', (x) => ({ ...x, schema: [5, 5, 5] }));
    expect(changedEntry(w, next).load).toMatchObject({ range: 'Heavy', kg: 81 });
  });
  it('in ein anderes Modul gezogen: aus dem Schema wird eine feste Menge, der Bereich passt weiter', () => {
    const a = forTime({ schema: [5, 5, 5] });
    const b: Module = { ...forTime({ schema: [21, 15, 9] }), id: 'n' };
    const w = wo({ ...a, entries: [entry({}, squat, a)] }, b);
    expect(w.modules[0]?.entries[0]?.load?.range).toBe('Heavy');
    expect(changedEntry(w, moveEntry(w, 'm', 'e', { moduleId: 'n', index: 0 })).load).toMatchObject({ range: 'Light', kg: 40 });
  });
  it('Gewicht je Runde: alle Runden vom neuen Gewicht aus', () => {
    const m = forTime({ format: { kind: 'forTime', rounds: 3 } });
    const start = entry({ ramp: { by: 5, steps: [{ load: { range: 'Moderate', kg: 65 } }, { load: { range: 'Moderate', kg: 70 } }] } });
    const next = edited(start, fixed(5), m);
    expect(next.load?.kg).toBe(81);
    expect(next.ramp?.steps.map((s) => s.load?.kg)).toEqual([86, 91]);
  });
  it('Körpergewicht: der Zusatz kommt aus der Gesamtlast des neuen Bereichs, das Equipment dazu', () => {
    const start = entry({}, pullUp);
    expect(start.load).toMatchObject({ range: 'Moderate', kind: 'bodyweight' });
    const next = edited(start, fixed(5));
    expect(next).toMatchObject({ equipment: 'Pull-up + Dip Belt', load: { range: 'Heavy', kind: 'added', kg: 10 } });
    // Nur mit Körpergewicht hat der Eintrag keinen Bereich, und es kommt keiner dazu.
    const { load: _load, ...none } = start;
    expect(edited(none, fixed(5)).load).toBeUndefined();
  });
  it('neue und kopierte Einträge starten mit ihrem eigenen Bereich, ohne Änderung bleibt alles gleich', () => {
    const w = wo(forTime({ entries: [entry()] }));
    expect(withFollowedRanges(w, w, lib, undefined, label, BW)).toEqual(w);
    const light = entry({ id: 'neu', load: { range: 'Light', kg: 40 } });
    expect(changedEntry(wo(forTime()), wo(forTime({ entries: [light] })))).toEqual(light);
  });
});

describe('Hinweis bei einem bewusst anderen Bereich (E-103)', () => {
  it.each([
    [[8, 5], '6,5 Wdh passen zu Heavy, nicht zu Light.'],
    [[15, 10], '12,5 Wdh passen zu Moderate, nicht zu Light.'],
    [[21, 9, 9, 13], '13 Wdh passen zu Light, nicht zu Light.'],
  ])('nennt die Wdh, nach denen er urteilt, nie eine Zahl aus einem anderen Bereich (B-323): %s', (schema, text) => {
    const m = forTime({ schema });
    const e = entry({}, squat, m);
    expect(ED.rangeMismatch(typicalReps(e, m) ?? 0, e.load?.range ?? '', 'Light')).toBe(text);
  });
});

describe('„Als Text“: Der Bereich folgt, das Gewicht steht im Text (E-323)', () => {
  const retyped = (start: Entry, change: (text: string) => string) => {
    const before = [forTime({ entries: [start] })];
    const text = change(workoutToText(wo(...before)));
    let n = 0;
    return parseWorkoutText(text, {
      exercises: [...lib.values()],
      bodyweight: BW,
      equipLabel: (ex, load) => label(ex, undefined, load),
      newId: () => `t${++n}`,
      before,
    }).modules[0]?.entries[0];
  };
  it('nur die Wdh geändert', () => {
    expect(retyped(entry(), (t) => t.replace('10x', '5x'))?.load).toEqual({ range: 'Heavy', kg: 60 });
    expect(retyped(entry(), (t) => t.replace('10x', '8x'))?.load).toEqual(entry().load);
  });
  it('ein bewusst anderer Bereich bleibt, ebenso eine Zeile ohne Änderung', () => {
    const light = entry({ load: { range: 'Light', fromRange: true, kg: 40 } });
    expect(retyped(light, (t) => t.replace('10x', '5x'))?.load).toEqual(light.load);
    expect(retyped(light, (t) => t)?.load).toEqual(light.load);
  });
});
