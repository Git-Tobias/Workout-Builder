import { describe, expect, it } from 'vitest';
import { builtinGear, mapGear, newPlace, ownGear, withExtra, withGear, withSet } from '../../src/core/equipment/catalog';
import { bandsFor, extraGear, extraLoad, extraLoads, extrasAt, extraTypesOf, roundExtra } from '../../src/core/equipment/extra';
import { type Gear, GearSchema, type Location } from '../../src/core/equipment/location';
import { isChanged } from '../../src/core/library/edit';
import type { Exercise } from '../../src/core/library/exercise';
import { parseExercise } from '../../src/core/library/exercise';
import { START_EXERCISES } from '../../src/core/library/start-exercises';
import type { Entry, Load } from '../../src/core/timer/model';
import { withTotal, withTotals } from '../../src/core/workout/body';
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
      tempi: ['reps'],
      equipment: 'pullupBar',
      equipmentCount: 1,
      extras: ['dipBelt', 'vest', 'band'],
      unilateral: false,
      tempo: { reps: 3 },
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

describe('Equipment als Zusatz (E-161)', () => {
  const sandbag: Gear = { ...builtinGear('sandbag'), asExtra: ['backpack'], load: { kind: 'fixed', items: kgs(10, 20) } };
  const carrier: Gear = { ...ownGear('pc', 'Plate Carrier', 'generic', [], 'stack'), asExtra: ['vest'] };

  it('eigenes Equipment wird Zusatz seiner Art, das eigentliche geht vor', () => {
    const p = withGear(newPlace('l', 'Garage'), carrier);
    expect(extrasAt(p).map((s) => [s.type, s.gear.id])).toEqual([['vest', 'pc']]);
    expect(extrasAt(withGear(place(), carrier)).find((s) => s.type === 'vest')?.gear.type).toBe('vest');
  });

  it('Sandbag bleibt Equipment und dient als Backpack: Lasten aus seinen Gewichten', () => {
    const p = withGear(newPlace('l', 'Garage'), sandbag);
    expect(extraGear(p, 'added', undefined, ['vest', 'backpack'])?.gear.id).toBe(sandbag.id);
    expect(extraLoads(p, 'added', 'backpack', ['backpack'])).toEqual([10, 20]);
    expect(extraGear(p, 'added', undefined, ['dipBelt'])).toBeUndefined();
  });

  it('ohne Gewichte kein Zusatz; Arten eigene zuerst, ohne Doppel; Schema', () => {
    const bare: Gear = { ...ownGear('x', 'Box', 'generic', [], 'none'), asExtra: ['vest'] };
    expect(extrasAt(withGear(newPlace('l', 'Garage'), bare))).toEqual([]);
    expect(extraTypesOf({ type: 'vest', asExtra: ['vest', 'backpack'] })).toEqual(['vest', 'backpack']);
    expect(extraTypesOf({ type: 'sandbag' })).toEqual([]);
    expect(GearSchema.safeParse(sandbag).success).toBe(true);
    expect(GearSchema.safeParse({ ...sandbag, asExtra: ['plates'] }).success).toBe(false);
  });

  it('Als Zusatz an- und abwählen, feste Reihenfolge, leer fällt weg; beim Anlegen gleich mit', () => {
    const g = withExtra(withExtra(builtinGear('sandbag'), 'backpack'), 'vest');
    expect(g.asExtra).toEqual(['vest', 'backpack']);
    expect('asExtra' in withExtra(withExtra(g, 'vest'), 'backpack')).toBe(false);
    expect(ownGear('o', 'Plate Carrier', 'generic', [], 'stack', ['band', 'vest']).asExtra).toEqual(['vest', 'band']);
    expect('asExtra' in ownGear('o', 'Box', 'generic', [], 'none')).toBe(false);
  });

  it('B-067: zwei schnelle Zusatz-Chips rechnen auf dem gespeicherten Stand, beide bleiben', () => {
    const sb = builtinGear('sandbag');
    let p = withGear(newPlace('l', 'Garage'), sb);
    p = mapGear(p, sb.id, (g) => withExtra(g, 'backpack'));
    p = mapGear(p, sb.id, (g) => withExtra(g, 'vest'));
    expect(p.gear[0]?.asExtra).toEqual(['vest', 'backpack']);
  });
});

describe('Codex-Befunde PR 111', () => {
  it('B-055: Wechsel des Zusatz-Equipments rundet die Last auf das neue Equipment', () => {
    // Weste: 5 kg leer plus 4 × 2,5 kg; 16 kg vom Dip Belt gibt es dort nicht.
    expect(extraLoad(place(), 'vest', 16)).toEqual({ kind: 'added', kg: 15, via: 'vest', want: 16 });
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
    tempi: ['reps'],
    equipment: 'pullupBar',
    equipmentCount: 1,
    extras: ['dipBelt', 'vest', 'band'],
    // Gesamtlasten bei 80 kg Körpergewicht: Heavy +13, Moderate nur BW, Volume −30 (E-158).
    bwTotals: { heavy: 93, moderate: 80, volume: 50 },
    unilateral: false,
    tempo: { reps: 3 },
    mine: true,
    source: 'standard',
    v: 1,
  };
  const run: Exercise = { ...pullUp, id: 'run', name: 'Run', equipment: 'run', extras: ['vest', 'backpack'], bwTotals: { light: 90 } };

  it('nur passender Zusatz: Run bekommt nie den Dip Belt', () => {
    expect(extrasAt(place(), run.extras).map((g) => g.type)).toEqual(['vest']);
    expect(extraGear(place(), 'added', undefined, run.extras)?.type).toBe('vest');
    expect(extraGear(place(), 'assist', undefined, run.extras)).toBeUndefined();
    // Ein gespeichertes Equipment zählt weiter, damit alte Einträge stimmen.
    expect(extraGear(place(), 'added', 'dipBelt', run.extras)?.type).toBe('dipBelt');
  });

  it('Bereich → Gesamtlast → BW ± Zusatz mit dem Körpergewicht, am Ort gerundet (E-158)', () => {
    expect(entryLoad(pullUp, 'Heavy', place(), 80)).toEqual({ range: 'Heavy', kind: 'added', kg: 11, via: 'dipBelt', want: 13, total: 93 });
    expect(entryLoad(pullUp, 'Moderate', place(), 80)).toEqual({ range: 'Moderate', kind: 'bodyweight', total: 80 });
    // B-061: auch ohne Steckbrief-Wert merkt sich der Eintrag die Gesamtlast von heute.
    expect(entryLoad(pullUp, 'Light', place(), 80)).toEqual({ range: 'Light', kind: 'bodyweight', total: 80 });
    expect(entryLoad(pullUp, 'Light', place())).toEqual({ range: 'Light', kind: 'bodyweight' });
    expect(entryLoad(pullUp, 'Volume', place(), 80)).toEqual({ range: 'Volume', kind: 'assist', kg: 25, via: 'band', want: 30, total: 50 });
    expect(entryLoad(pullUp, 'Heavy', undefined, 80)).toEqual({ range: 'Heavy', kind: 'added', kg: 13, total: 93 });
    expect(entryLoad(run, 'Light', place(), 80)).toEqual({ range: 'Light', kind: 'added', kg: 10, via: 'vest', total: 90 });
    // 5 kg weniger Körpergewicht: 5 kg mehr Zusatz; Moderate wird Zusatz statt nur BW.
    expect(entryLoad(pullUp, 'Heavy', undefined, 75)).toMatchObject({ kind: 'added', kg: 18 });
    expect(entryLoad(pullUp, 'Moderate', undefined, 75)).toMatchObject({ kind: 'added', kg: 5 });
    // Mehr Körpergewicht: aus Zusatz wird Hilfe; Körperanteil zählt mit.
    expect(entryLoad(pullUp, 'Moderate', undefined, 84)).toMatchObject({ kind: 'assist', kg: 4 });
    expect(entryLoad({ ...pullUp, bodyPct: 50 }, 'Moderate', undefined, 80)).toMatchObject({ kind: 'added', kg: 40 });
    // Ohne Körpergewicht: nur BW mit Gesamtlast, gerechnet wird beim Start.
    expect(entryLoad(pullUp, 'Heavy', place())).toEqual({ range: 'Heavy', kind: 'bodyweight', total: 93 });
  });

  it('atPlace rechnet den Zusatz aus dem aktuellen Körpergewicht neu (E-158)', () => {
    const label: EquipLabel = (_e, _loc, load) => (extraOf(load) ? `Bar + ${load?.via}` : 'Bar');
    const m = newModule('m');
    const e: Entry = {
      id: 'e',
      exerciseId: 'pull-up',
      name: 'Pull-up',
      measure: 'reps',
      dose: { mode: 'fixed', value: 5 },
      load: { range: 'Heavy', kind: 'added', kg: 13, total: 93 },
    };
    const w = { ...newWorkout('w', 'x', 1), modules: [{ ...m, entries: [e] }] };
    const lib = new Map([['pull-up', pullUp]]);
    expect(atPlace(w, lib, undefined, label, 75).modules[0]?.entries[0]?.load).toEqual({
      range: 'Heavy',
      kind: 'added',
      kg: 18,
      total: 93,
    });
    const at = atPlace(w, lib, place(), label, 93).modules[0]?.entries[0];
    expect(at?.load).toEqual({ range: 'Heavy', kind: 'bodyweight', total: 93 });
    expect(at?.equipment).toBe('Bar');
    // Ohne Körpergewicht bleibt der Zusatz.
    expect(atPlace(w, lib, undefined, label).modules[0]?.entries[0]?.load?.kg).toBe(13);
    expect(StoredWorkoutSchema.safeParse(atPlace(w, lib, place(), label, 75)).success).toBe(true);
  });

  it('B-062: Workouts ohne Gesamtlast bekommen sie mit dem Körpergewicht nachgetragen', () => {
    const m = newModule('m');
    const e = (load: Load): Entry => ({
      id: 'e',
      exerciseId: 'pull-up',
      name: 'Pull-up',
      measure: 'reps',
      dose: { mode: 'fixed', value: 5 },
      load,
    });
    const w = {
      ...newWorkout('w', 'x', 1),
      modules: [{ ...m, entries: [e({ kind: 'added', kg: 10 }), e({ kind: 'assist', kg: 25, total: 60 })] }],
    };
    const out = withTotals(w, new Map([['pull-up', pullUp]]), 80);
    expect(out.modules[0]?.entries.map((x) => x.load?.total)).toEqual([90, 60]);
    expect(withTotals(w, new Map([['pull-up', pullUp]]), undefined)).toBe(w);
  });

  it('Gesamtlast nach Zusatz-Änderung im Eintrag neu setzen', () => {
    expect(withTotal(pullUp, { kind: 'added', kg: 10, total: 1 }, 80)).toEqual({ kind: 'added', kg: 10, total: 90 });
    expect(withTotal(pullUp, { kind: 'assist', kg: 25 }, 80)).toEqual({ kind: 'assist', kg: 25, total: 55 });
    expect(withTotal(pullUp, { range: 'Light', kind: 'bodyweight' }, 80)).toEqual({ range: 'Light', kind: 'bodyweight', total: 80 });
    expect(withTotal(pullUp, { kind: 'added', kg: 10, total: 90 }, undefined)).toEqual({ kind: 'added', kg: 10 });
  });

  it('B-068: Zusatz-Chip mit gerundetem Ziel: Gesamtlast aus dem Ziel, Ortswechsel und „Kein Ort“ rechnen vom Ziel', () => {
    // Weste am Ort: 5 kg plus 4 × 2,5 kg; Ziel 16 kg → 15 kg.
    const chip = extraLoad(place(), 'vest', 16);
    const load = withTotal(pullUp, chip, 80);
    expect(load).toMatchObject({ kg: 15, want: 16, total: 96 });
    const m = { ...newModule('m'), entries: [{ ...entryFrom(pullUp, 'e', newModule('m'), undefined, () => undefined), load }] };
    const w = { ...newWorkout('w', 'T', 1), modules: [m] };
    const lib = new Map([[pullUp.id, pullUp]]);
    expect(atPlace(w, lib, undefined, () => undefined, 80).modules[0]?.entries[0]?.load).toMatchObject({ kind: 'added', kg: 16 });
  });

  it('B-059: ohne passenden Zusatz nur BW, auch wenn noch ein Wert gespeichert ist', () => {
    const noBand: Exercise = { ...pullUp, extras: ['dipBelt'] };
    expect(entryLoad(noBand, 'Volume', place(), 80)).toEqual({ range: 'Volume', kind: 'bodyweight', total: 50 });
    const { extras: _, ...none } = pullUp;
    expect(usesLoad(none)).toBe(false);
    expect(entryLoad(none, 'Heavy', place(), 80)).toEqual({ range: 'Heavy', kind: 'bodyweight', total: 93 });
  });

  it('neuer Eintrag: Last nur mit BW-Gesamtlast, Beschriftung mit Zusatz', () => {
    const m = newModule('m');
    const label = (load?: Load) => (extraOf(load) ? `Bar + ${load?.via}` : 'Bar');
    const e = entryFrom({ ...pullUp, bwTotals: { moderate: 93 } }, 'e', m, place(), label, 80);
    expect(e.load).toEqual({ range: 'Moderate', kind: 'added', kg: 11, via: 'dipBelt', want: 13, total: 93 });
    expect(e.equipment).toBe('Bar + dipBelt');
    const { bwTotals: _, ...plain } = pullUp;
    expect(entryFrom(plain, 'e', m, place(), label, 80).load).toBeUndefined();
    expect(usesLoad(plain)).toBe(false);
  });

  it('Schema: BW-Gesamtlasten bis 500 kg, Körperanteil 5–100 %', () => {
    expect(parseExercise({ ...pullUp, bodyPct: 65 }).ok).toBe(true);
    expect(parseExercise({ ...pullUp, bodyPct: 0 }).ok).toBe(false);
    expect(parseExercise({ ...pullUp, bwTotals: { heavy: 600 } }).ok).toBe(false);
    expect(parseExercise({ ...pullUp, bwTotals: { heavy: 0 } }).ok).toBe(false);
    expect(parseExercise({ ...pullUp, extras: ['rope'] }).ok).toBe(false);
  });

  it('Startübungen bringen Vorschläge mit; BW-Arbeitsgewichte sind persönlich', () => {
    const byId = new Map(START_EXERCISES.map((e) => [e.id, e]));
    expect(byId.get('pull-up')?.extras).toEqual(['dipBelt', 'vest', 'band']);
    expect(byId.get('run')?.extras).toEqual(['vest', 'backpack']);
    expect(byId.get('push-up')).toMatchObject({ extras: ['vest'], bodyPct: 65 });
    const std = byId.get('pull-up') as Exercise;
    expect(isChanged({ ...std, bwTotals: { heavy: 100 } }, std)).toBe(false);
    expect(isChanged({ ...std, extras: ['vest'] }, std)).toBe(true);
  });
});
