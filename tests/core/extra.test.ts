import { describe, expect, it } from 'vitest';
import { builtinGear, newPlace, withGear, withSet } from '../../src/core/equipment/catalog';
import { bandsFor, extraGear, extraLoad, extraLoads, extrasAt, roundExtra } from '../../src/core/equipment/extra';
import type { Gear, Location } from '../../src/core/equipment/location';
import { isChanged } from '../../src/core/library/edit';
import type { Exercise } from '../../src/core/library/exercise';
import { parseExercise } from '../../src/core/library/exercise';
import { START_EXERCISES } from '../../src/core/library/start-exercises';
import type { Entry, Load } from '../../src/core/timer/model';
import { atPlace, type EquipLabel, entryFrom, entryLoad, extraOf, newModule, newWorkout, usesLoad } from '../../src/core/workout/edit';
import { StoredWorkoutSchema } from '../../src/core/workout/schema';

// Zusatz bei Körpergewichtsübungen (E-156): Dip Belt, Weste, Rucksack geben Gewicht dazu, Bänder helfen.
const kgs = (...xs: number[]) => xs.map((kg) => ({ kg, count: 2 }));
const bands = (combine?: boolean): Gear => ({
  ...builtinGear('band'),
  load: {
    kind: 'bands',
    items: [
      { kg: 10, count: 1, color: 'yellow' },
      { kg: 25, count: 1, color: 'red' },
      { kg: 40, count: 1, color: 'black' },
    ],
    ...(combine === false ? { combine } : {}),
  },
});
const place = (): Location => {
  let p = withSet(newPlace('l', 'Home Gym'), { id: 's', name: '50 mm', items: kgs(5, 10) });
  p = withGear(p, builtinGear('pullupBar'));
  p = withGear(p, { ...builtinGear('vest'), load: { kind: 'stack', base: 5, own: [{ kg: 2.5, count: 4 }] } });
  p = withGear(p, builtinGear('dipBelt'));
  p = withGear(p, bands());
  return p;
};

describe('Zusatz am Ort (E-156)', () => {
  it('nur Zusatz-Equipment mit Gewichten, in fester Reihenfolge; Wirkung nach Art', () => {
    expect(extrasAt(place()).map((g) => g.type)).toEqual(['dipBelt', 'vest', 'band']);
    expect(extraGear(place(), 'added')?.type).toBe('dipBelt');
    expect(extraGear(place(), 'added', 'vest')?.type).toBe('vest');
    expect(extraGear(place(), 'assist')?.type).toBe('band');
    // Ein gewähltes Equipment, das es am Ort nicht gibt: das erste passende.
    expect(extraGear(place(), 'added', 'backpack')?.type).toBe('dipBelt');
    expect(extraGear(newPlace('x', 'Leer'), 'added')).toBeUndefined();
  });

  it('Lasten und Runden über das Zusatz-Equipment', () => {
    // Dip Belt: 1 kg Eigengewicht plus Scheiben auf einer Seite (je 2 × 5 und 2 × 10).
    expect(extraLoads(place(), 'added').slice(0, 4)).toEqual([1, 6, 11, 16]);
    expect(roundExtra(place(), 'added', undefined, 13)).toBe(11);
    expect(roundExtra(place(), 'assist', undefined, 30)).toBe(25);
    expect(roundExtra(newPlace('x', 'Leer'), 'added', undefined, 10)).toBeUndefined();
  });

  it('Bänder: die wenigsten, die zusammen die Hilfe ergeben; nicht kombinierbar nur eines', () => {
    expect(bandsFor(bands(), 35)?.map((b) => b.color)).toEqual(['yellow', 'red']);
    expect(bandsFor(bands(), 40)?.map((b) => b.color)).toEqual(['black']);
    expect(bandsFor(bands(), 15)).toBeUndefined();
    expect(bandsFor(bands(false), 35)).toBeUndefined();
    expect(bandsFor(bands(false), 25)?.map((b) => b.color)).toEqual(['red']);
  });

  it('atPlace rundet den Zusatz über sein Equipment und gibt die Last an die Beschriftung', () => {
    const pullUp: Exercise = {
      id: 'pull-up',
      name: 'Pull-up',
      primary: 'pullV',
      secondary: [],
      measures: ['reps'],
      equipment: 'pullupBar',
      equipmentCount: 1,
      withWeights: false,
      extras: ['dipBelt', 'vest', 'band'],
      unilateral: false,
      tempo: 3,
      mine: true,
      source: 'standard',
      v: 1,
    };
    const label: EquipLabel = (_e, loc, load) => (loc && extraOf(load) ? `Bar + ${load?.kind} ${load?.kg}` : 'Bar');
    const m = newModule('m');
    const entry = (load: Load): Entry => ({
      id: 'e',
      exerciseId: 'pull-up',
      name: 'Pull-up',
      measure: 'reps' as const,
      dose: { mode: 'fixed' as const, value: 5 },
      load,
    });
    const w = {
      ...newWorkout('w', 'Test', 1),
      modules: [{ ...m, entries: [entry({ kind: 'added', kg: 13 }), entry({ kind: 'assist', kg: 30, via: 'band' })] }],
    };
    const at = atPlace(w, new Map([['pull-up', pullUp]]), place(), label);
    expect(at.modules[0]?.entries.map((e) => [e.load?.kg, e.equipment])).toEqual([
      [11, 'Bar + added 11'],
      [25, 'Bar + assist 25'],
    ]);
    expect(StoredWorkoutSchema.safeParse(at).success).toBe(true);
    // Ohne Ort bleibt der Wert und die Beschriftung ohne Zusatz.
    expect(atPlace(w, new Map([['pull-up', pullUp]]), undefined, label).modules[0]?.entries[0]?.load?.kg).toBe(13);
  });
});

describe('Codex-Befunde PR 111', () => {
  it('B-055: Wechsel des Zusatz-Equipments rundet die Last auf das neue Equipment', () => {
    // Weste: 5 kg leer plus 4 × 2,5 kg; 16 kg vom Dip Belt gibt es dort nicht.
    expect(extraLoad(place(), 'vest', 16)).toEqual({ kind: 'added', kg: 15, via: 'vest' });
    expect(extraLoad(place(), 'dipBelt', undefined)).toEqual({ kind: 'added', kg: 1, via: 'dipBelt' });
    expect(extraLoad(undefined, 'band', undefined)).toEqual({ kind: 'assist', kg: 10 });
    expect(extraLoad(undefined, 'vest', 12.5)).toEqual({ kind: 'added', kg: 12.5 });
  });
  it('B-056: jede angebotene Bandlast hat ihre Bänder, auch mit mehr als vier gleichen', () => {
    const many: Gear = { ...builtinGear('band'), load: { kind: 'bands', items: [{ kg: 5, count: 6, color: 'green' }] } };
    expect(bandsFor(many, 30)).toHaveLength(6);
  });
});

describe('Zusatz und BW-Arbeitsgewichte an der Übung (E-157)', () => {
  const pullUp: Exercise = {
    id: 'pull-up',
    name: 'Pull-up',
    primary: 'pullV',
    secondary: [],
    measures: ['reps'],
    equipment: 'pullupBar',
    equipmentCount: 1,
    withWeights: false,
    extras: ['dipBelt', 'vest', 'band'],
    bwWeights: { heavy: 13, moderate: 0, volume: -30 },
    unilateral: false,
    tempo: 3,
    mine: true,
    source: 'standard',
    v: 1,
  };
  const run: Exercise = { ...pullUp, id: 'run', name: 'Run', equipment: 'run', extras: ['vest', 'backpack'], bwWeights: { light: 10 } };

  it('nur passender Zusatz: Run bekommt nie den Dip Belt', () => {
    expect(extrasAt(place(), run.extras).map((g) => g.type)).toEqual(['vest']);
    expect(extraGear(place(), 'added', undefined, run.extras)?.type).toBe('vest');
    expect(extraGear(place(), 'assist', undefined, run.extras)).toBeUndefined();
    // Ein gespeichertes Equipment zählt weiter, damit alte Einträge stimmen.
    expect(extraGear(place(), 'added', 'dipBelt', run.extras)?.type).toBe('dipBelt');
  });

  it('Bereich → BW ± Zusatz, am Ort gerundet über das erste passende Equipment', () => {
    expect(entryLoad(pullUp, 'Heavy', place())).toEqual({ range: 'Heavy', kind: 'added', kg: 11, via: 'dipBelt' });
    expect(entryLoad(pullUp, 'Moderate', place())).toEqual({ range: 'Moderate', kind: 'bodyweight' });
    expect(entryLoad(pullUp, 'Light', place())).toEqual({ range: 'Light', kind: 'bodyweight' });
    expect(entryLoad(pullUp, 'Volume', place())).toEqual({ range: 'Volume', kind: 'assist', kg: 25, via: 'band' });
    expect(entryLoad(pullUp, 'Heavy', undefined)).toEqual({ range: 'Heavy', kind: 'added', kg: 13 });
    expect(entryLoad(run, 'Light', place())).toEqual({ range: 'Light', kind: 'added', kg: 10, via: 'vest' });
  });

  it('B-059: ohne passenden Zusatz nur BW, auch wenn noch ein Wert gespeichert ist', () => {
    const noBand: Exercise = { ...pullUp, extras: ['dipBelt'] };
    expect(entryLoad(noBand, 'Volume', place())).toEqual({ range: 'Volume', kind: 'bodyweight' });
    expect(entryLoad(noBand, 'Volume', undefined)).toEqual({ range: 'Volume', kind: 'bodyweight' });
    const { extras: _, ...none } = pullUp;
    expect(usesLoad(none)).toBe(false);
    expect(entryLoad(none, 'Heavy', place())).toEqual({ range: 'Heavy', kind: 'bodyweight' });
  });

  it('neuer Eintrag: Last nur mit BW-Arbeitsgewicht, Beschriftung mit Zusatz', () => {
    const m = newModule('m');
    const label = (load?: Load) => (extraOf(load) ? `Bar + ${load?.via}` : 'Bar');
    const e = entryFrom({ ...pullUp, bwWeights: { moderate: 13 } }, 'e', m, place(), label);
    expect(e.load).toEqual({ range: 'Moderate', kind: 'added', kg: 11, via: 'dipBelt' });
    expect(e.equipment).toBe('Bar + dipBelt');
    const { bwWeights: _, ...plain } = pullUp;
    expect(entryFrom(plain, 'e', m, place(), label).load).toBeUndefined();
    expect(usesLoad(plain)).toBe(false);
  });

  it('Schema: BW-Arbeitsgewichte −200..200, Körperanteil 5–100 %', () => {
    expect(parseExercise({ ...pullUp, bodyPct: 65 }).ok).toBe(true);
    expect(parseExercise({ ...pullUp, bodyPct: 0 }).ok).toBe(false);
    expect(parseExercise({ ...pullUp, bwWeights: { heavy: 250 } }).ok).toBe(false);
    expect(parseExercise({ ...pullUp, extras: ['rope'] }).ok).toBe(false);
  });

  it('Startübungen bringen Vorschläge mit; BW-Arbeitsgewichte sind persönlich', () => {
    const byId = new Map(START_EXERCISES.map((e) => [e.id, e]));
    expect(byId.get('pull-up')?.extras).toEqual(['dipBelt', 'vest', 'band']);
    expect(byId.get('run')?.extras).toEqual(['vest', 'backpack']);
    expect(byId.get('push-up')).toMatchObject({ extras: ['vest'], bodyPct: 65 });
    const std = byId.get('pull-up') as Exercise;
    expect(isChanged({ ...std, bwWeights: { heavy: 10 } }, std)).toBe(false);
    expect(isChanged({ ...std, extras: ['vest'] }, std)).toBe(true);
  });
});
