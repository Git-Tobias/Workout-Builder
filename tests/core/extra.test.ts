import { describe, expect, it } from 'vitest';
import { builtinGear, mapGear, newPlace, ownGear, withExtra, withGear, withSet } from '../../src/core/equipment/catalog';
import {
  bandsFor,
  extraGear,
  extraGearsAt,
  extraLoad,
  extraLoads,
  extrasAt,
  roundExtra,
  signedLoads,
} from '../../src/core/equipment/extra';
import { type Gear, GearSchema, type Location } from '../../src/core/equipment/location';
import { isChanged } from '../../src/core/library/edit';
import type { Exercise } from '../../src/core/library/exercise';
import { parseExercise } from '../../src/core/library/exercise';
import { START_EXERCISES } from '../../src/core/library/start-exercises';
import type { Entry, Load } from '../../src/core/timer/model';
import { keepRange, loadFromTotal, startTotals, withTotals } from '../../src/core/workout/body';
import {
  atPlace,
  type EquipLabel,
  entryFrom,
  entryLoad,
  extraOf,
  loadAt,
  newModule,
  newWorkout,
  usesLoad,
} from '../../src/core/workout/edit';
import { StoredWorkoutSchema } from '../../src/core/workout/schema';
import { workoutToText } from '../../src/core/workout/text';
import { equipLabelAt, kgLabel, roundReason } from '../../src/i18n/de';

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
    expect(extraGear(place(), 'added', { via: 'vest' })?.type).toBe('vest');
    expect(extraGear(place(), 'assist')?.type).toBe('band');
    // Ein gewähltes Equipment, das es am Ort nicht gibt: das erste passende.
    expect(extraGear(place(), 'added', { via: 'backpack' })?.type).toBe('dipBelt');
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
      patterns: ['pullV'],
      tempi: ['reps'],
      equipment: 'pullupBar',
      equipmentCount: 1,
      extras: ['dipBelt', 'vest', 'band'],
      unilateral: false,
      tempo: { reps: 3 },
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
  const carrier: Gear = {
    ...ownGear('pc', 'Plate Carrier', 'generic', [], 'stack'),
    asExtra: ['vest'],
    load: { kind: 'stack', base: 2, own: [{ kg: 5, count: 2 }] },
  };

  it('eigenes Equipment wird Zusatz seiner Art, das eigentliche geht vor', () => {
    const p = withGear(newPlace('l', 'Garage'), carrier);
    expect(extrasAt(p).map((s) => [s.type, s.gear.id])).toEqual([['vest', 'pc']]);
    expect(extrasAt(withGear(place(), carrier)).find((s) => s.type === 'vest')?.gear.type).toBe('vest');
  });

  it('Sandbag bleibt Equipment und dient als Backpack: Lasten aus seinen Gewichten', () => {
    const p = withGear(newPlace('l', 'Garage'), sandbag);
    expect(extraGear(p, 'added', undefined, ['vest', 'backpack'])?.gear.id).toBe(sandbag.id);
    expect(extraLoads(p, 'added', { via: 'backpack' }, ['backpack'])).toEqual([10, 20]);
    expect(extraGear(p, 'added', undefined, ['dipBelt'])).toBeUndefined();
  });

  it('ohne Gewichte kein Zusatz; Schema', () => {
    const bare: Gear = { ...ownGear('x', 'Box', 'generic', [], 'none'), asExtra: ['vest'] };
    expect(extrasAt(withGear(newPlace('l', 'Garage'), bare))).toEqual([]);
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

describe('Zusatz je Art mit Equipment-Wahl, Carry, ohne Zusatz nur BW (E-163)', () => {
  const belt2: Gear = { ...ownGear('belt2', 'Heavy Belt', 'generic', [], 'stack'), asExtra: ['dipBelt'] };
  const sandbag: Gear = { ...builtinGear('sandbag'), asExtra: ['carry'], load: { kind: 'fixed', items: kgs(10, 20) } };

  it('mehrere Equipments einer Art: das eigentliche zuerst, gewähltes über gearId', () => {
    const p = withGear(place(), belt2);
    expect(extraGearsAt(p, 'dipBelt').map((g) => g.id)).toEqual([builtinGear('dipBelt').id, 'belt2']);
    expect(extrasAt(p).map((s) => s.type)).toEqual(['dipBelt', 'vest', 'band']);
    expect(extraGear(p, 'added', { via: 'dipBelt' })?.gear.id).toBe(builtinGear('dipBelt').id);
    expect(extraGear(p, 'added', { via: 'dipBelt', gearId: 'belt2' })?.gear.id).toBe('belt2');
    // Gewähltes Equipment fehlt am Ort: das erste der Art.
    expect(extraGear(place(), 'added', { via: 'dipBelt', gearId: 'belt2' })?.gear.id).toBe(builtinGear('dipBelt').id);
    expect(extraLoad(p, 'dipBelt', undefined, 'belt2')).toMatchObject({ via: 'dipBelt', gearId: 'belt2' });
  });

  it('Carry: getragene Last als Zusatz, Gewicht dazu', () => {
    const p = withGear(newPlace('l', 'Garage'), sandbag);
    expect(extrasAt(p, ['vest', 'carry']).map((s) => s.type)).toEqual(['carry']);
    expect(extraLoad(p, 'carry', 15)).toEqual({ kind: 'added', kg: 10, via: 'carry', want: 15 });
  });

  it('kein passender Zusatz am Ort: nur BW, das Ziel bleibt; ohne Ort wieder das Ziel', () => {
    const pullUp: Exercise = {
      id: 'pull-up',
      name: 'Pull-up',
      patterns: [],
      tempi: ['reps'],
      equipment: 'pullupBar',
      equipmentCount: 1,
      extras: ['dipBelt', 'vest', 'band'],
      bwTotals: { heavy: 93 },
      unilateral: false,
      tempo: { reps: 3 },
      source: 'standard',
      v: 1,
    };
    const e = {
      ...entryFrom(pullUp, 'e', newModule('m'), undefined, () => undefined),
      load: { kind: 'added' as const, kg: 13, via: 'vest' as const },
    };
    const w = { ...newWorkout('w', 'T', 1), modules: [{ ...newModule('m'), entries: [e] }] };
    const lib = new Map([[pullUp.id, pullUp]]);
    const empty = newPlace('x', 'Leer');
    const at = atPlace(w, lib, empty, () => undefined);
    expect(at.modules[0]?.entries[0]?.load).toEqual({ kind: 'added', via: 'vest', want: 13 });
    expect(atPlace(at, lib, undefined, () => undefined).modules[0]?.entries[0]?.load).toEqual({ kind: 'added', kg: 13, via: 'vest' });
    // Eingetippt: 3 kg bei einer Weste ab 10 kg ist nur BW, das Ziel bleibt (B-090); 16 kg werden gerundet (E-162).
    const gym = withGear(empty, { ...builtinGear('vest'), load: { kind: 'fixed', items: kgs(10, 15) } });
    expect(loadAt(pullUp, gym, e.load, 3)).toEqual({ kind: 'added', via: 'vest', want: 3 });
    expect(loadAt(pullUp, gym, e.load, 16)).toEqual({ kind: 'added', kg: 15, via: 'vest', want: 16 });
    // Mit Gesamtlast genauso.
    expect(entryLoad(pullUp, 'Heavy', empty, 80)).toEqual({ range: 'Heavy', fromRange: true, kind: 'added', want: 13, total: 93 });
  });
});

describe('Codex-Befunde PR 118', () => {
  const pullUp: Exercise = {
    id: 'pull-up',
    name: 'Pull-up',
    patterns: [],
    tempi: ['reps'],
    equipment: 'pullupBar',
    equipmentCount: 1,
    extras: ['dipBelt', 'vest', 'band'],
    unilateral: false,
    tempo: { reps: 3 },
    source: 'standard',
    v: 1,
  };
  const belt2: Gear = { ...ownGear('belt2', 'Heavy Belt', 'generic', [], 'stack'), asExtra: ['dipBelt'] };

  it('B-069: gewähltes Equipment bleibt beim Ortswechsel, auch wenn der Ort es nicht hat', () => {
    const pick = { via: 'dipBelt' as const, gearId: 'belt2' };
    const other = loadFromTotal(pullUp, 95, 80, place(), pick);
    expect(other).toMatchObject({ via: 'dipBelt', gearId: 'belt2' });
    expect(extraGear(withGear(place(), belt2), 'added', other)?.gear.id).toBe('belt2');
    expect(loadFromTotal(pullUp, 95, 80, newPlace('x', 'Leer'), pick)).toMatchObject({ gearId: 'belt2' });
    expect(loadFromTotal(pullUp, 95, 80, undefined, pick)).toMatchObject({ gearId: 'belt2' });
  });

  it('B-149: die gewählte Art bleibt gespeichert, wenn ein Ort nur eine andere hat', () => {
    const garage: Location = {
      ...newPlace('g', 'Garage'),
      gear: [{ ...builtinGear('backpack'), load: { kind: 'stack', base: 1, own: [{ kg: 5, count: 4 }] } }],
    };
    const both: Exercise = { ...pullUp, extras: ['dipBelt', 'vest', 'backpack'] };
    const there = loadFromTotal(both, 95, 80, garage, { via: 'vest' });
    expect(there).toMatchObject({ kg: 11, via: 'vest', want: 15 });
    expect(equipLabelAt(both, garage, there)).toBe('Pull-up Bar + Backpack');
    // Zurück am ersten Ort gilt wieder die Weste, nicht der Dip Belt.
    expect(extraGear(place(), 'added', loadFromTotal(both, 95, 80, place(), there))?.type).toBe('vest');
  });
  it('B-149: ohne Wahl gilt an jedem Ort dessen erstes passendes Equipment', () => {
    const vestOnly: Location = { ...place(), id: 'v', gear: place().gear.filter((g) => g.type !== 'dipBelt') };
    const there = loadFromTotal(pullUp, 95, 80, vestOnly);
    expect(there.via).toBeUndefined();
    expect(extraGear(place(), 'added', loadFromTotal(pullUp, 95, 80, place(), there))?.type).toBe('dipBelt');
  });

  it('B-070: Zusatz ohne passendes Equipment bleibt im Text mit seinem Ziel', () => {
    const e = {
      ...entryFrom(pullUp, 'e', newModule('m'), undefined, () => undefined),
      load: { kind: 'added' as const, via: 'vest' as const, want: 13 },
    };
    const w = { ...newWorkout('w', 'T', 1), modules: [{ ...newModule('m'), entries: [e] }] };
    expect(workoutToText(w)).toContain('Pull-up w/ +13kg Weight Vest');
  });

  it('B-071: Equipment ohne mögliche Gewichte zählt als fehlend, nur BW mit Ziel', () => {
    const noBands = withGear(newPlace('b', 'Park'), { ...builtinGear('band'), load: { kind: 'bands', items: [] } });
    expect(loadFromTotal(pullUp, 60, 80, noBands)).toEqual({ kind: 'assist', want: 20, total: 60 });
  });

  it('B-072: Equipment ohne mögliche Gewichte ist nicht wählbar, auch nicht als zweites der Art', () => {
    const emptyBand: Gear = { ...ownGear('band2', 'Loop', 'generic', [], 'bands'), asExtra: ['band'] };
    const p = withGear(place(), emptyBand);
    expect(extraGearsAt(p, 'band').map((g) => g.id)).toEqual([builtinGear('band').id]);
    expect(extraLoad(p, 'band', 20, 'band2')).toMatchObject({ gearId: 'band2' });
    expect(extraGear(p, 'assist', { via: 'band', gearId: 'band2' })?.gear.id).toBe(builtinGear('band').id);
  });
});

describe('Codex-Befunde PR 111', () => {
  it('B-055: Wechsel des Zusatz-Equipments rundet die Last auf das neue Equipment', () => {
    // Weste: 5 kg leer plus 4 × 2,5 kg; 16 kg vom Dip Belt gibt es dort nicht.
    expect(extraLoad(place(), 'vest', 16)).toEqual({ kind: 'added', kg: 15, via: 'vest', want: 16 });
    expect(extraLoad(place(), 'dipBelt', undefined)).toEqual({ kind: 'added', kg: 1, via: 'dipBelt' });
    expect(extraLoad(undefined, 'band', undefined)).toEqual({ kind: 'assist', kg: 10, via: 'band' });
    expect(extraLoad(undefined, 'vest', 12.5)).toEqual({ kind: 'added', kg: 12.5, via: 'vest' });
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
    patterns: ['pullV'],
    tempi: ['reps'],
    equipment: 'pullupBar',
    equipmentCount: 1,
    extras: ['dipBelt', 'vest', 'band'],
    // Gesamtlasten bei 80 kg Körpergewicht: Heavy +13, Moderate nur BW, Volume −30 (E-158).
    bwTotals: { heavy: 93, moderate: 80, volume: 50 },
    unilateral: false,
    tempo: { reps: 3 },
    source: 'standard',
    v: 1,
  };
  const run: Exercise = { ...pullUp, id: 'run', name: 'Run', equipment: 'run', extras: ['vest', 'backpack'], bwTotals: { light: 90 } };

  it('nur passender Zusatz: Run bekommt nie den Dip Belt', () => {
    expect(extrasAt(place(), run.extras).map((g) => g.type)).toEqual(['vest']);
    expect(extraGear(place(), 'added', undefined, run.extras)?.type).toBe('vest');
    expect(extraGear(place(), 'assist', undefined, run.extras)).toBeUndefined();
    // Ein gespeichertes Equipment zählt weiter, damit alte Einträge stimmen.
    expect(extraGear(place(), 'added', { via: 'dipBelt' }, run.extras)?.type).toBe('dipBelt');
  });

  it('Bereich → Gesamtlast → BW ± Zusatz mit dem Körpergewicht, am Ort gerundet (E-158)', () => {
    expect(entryLoad(pullUp, 'Heavy', place(), 80)).toEqual({
      range: 'Heavy',
      fromRange: true,
      kind: 'added',
      kg: 11,
      want: 13,
      total: 93,
    });
    expect(entryLoad(pullUp, 'Moderate', place(), 80)).toEqual({ range: 'Moderate', fromRange: true, kind: 'bodyweight', total: 80 });
    // B-089: ohne Steckbrief-Wert nur BW, ohne Gesamtlast (ersetzt B-061).
    expect(entryLoad(pullUp, 'Light', place(), 80)).toEqual({ range: 'Light', fromRange: true, kind: 'bodyweight' });
    expect(entryLoad(pullUp, 'Light', place())).toEqual({ range: 'Light', fromRange: true, kind: 'bodyweight' });
    expect(entryLoad(pullUp, 'Volume', place(), 80)).toEqual({
      range: 'Volume',
      fromRange: true,
      kind: 'assist',
      kg: 25,
      want: 30,
      total: 50,
    });
    expect(entryLoad(pullUp, 'Heavy', undefined, 80)).toEqual({ range: 'Heavy', fromRange: true, kind: 'added', kg: 13, total: 93 });
    expect(entryLoad(run, 'Light', place(), 80)).toEqual({
      range: 'Light',
      fromRange: true,
      kind: 'added',
      kg: 10,
      total: 90,
    });
    // 5 kg weniger Körpergewicht: 5 kg mehr Zusatz; Moderate wird Zusatz statt nur BW.
    expect(entryLoad(pullUp, 'Heavy', undefined, 75)).toMatchObject({ kind: 'added', kg: 18 });
    expect(entryLoad(pullUp, 'Moderate', undefined, 75)).toMatchObject({ kind: 'added', kg: 5 });
    // Mehr Körpergewicht: aus Zusatz wird Hilfe; Körperanteil zählt mit.
    expect(entryLoad(pullUp, 'Moderate', undefined, 84)).toMatchObject({ kind: 'assist', kg: 4 });
    expect(entryLoad({ ...pullUp, bodyPct: 50 }, 'Moderate', undefined, 80)).toMatchObject({ kind: 'added', kg: 40 });
    // Ohne Körpergewicht: nur BW mit Gesamtlast, gerechnet wird beim Start.
    expect(entryLoad(pullUp, 'Heavy', place())).toEqual({ range: 'Heavy', fromRange: true, kind: 'bodyweight', total: 93 });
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
      load: { range: 'Heavy', fromRange: true, kind: 'added', kg: 13, total: 93 },
    };
    const w = { ...newWorkout('w', 'x', 1), modules: [{ ...m, entries: [e] }] };
    const lib = new Map([['pull-up', pullUp]]);
    expect(atPlace(w, lib, undefined, label, 75).modules[0]?.entries[0]?.load).toEqual({
      range: 'Heavy',
      fromRange: true,
      kind: 'added',
      kg: 18,
      total: 93,
    });
    const at = atPlace(w, lib, place(), label, 93).modules[0]?.entries[0];
    expect(at?.load).toEqual({ range: 'Heavy', fromRange: true, kind: 'bodyweight', total: 93 });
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
    expect(withTotals(w, new Map([['pull-up', pullUp]]), undefined)).toEqual(w);
  });

  it('Gesamtlast bleibt nur, solange der Zusatz der aus dem Bereich ist (E-176)', () => {
    const heavy = entryLoad(pullUp, 'Heavy', place(), 80); // Ziel +13, genutzt 11
    // Anderes Equipment, gleiches Ziel: folgt weiter dem Körpergewicht.
    expect(keepRange({ range: 'Heavy', ...extraLoad(place(), 'vest', 13) }, heavy).total).toBe(93);
    // Anderes Gewicht, andere Wirkung oder ohne Zusatz: von Hand, bleibt fest.
    expect(keepRange({ ...heavy, kg: 15, want: 15 }, heavy)).not.toHaveProperty('total');
    expect(keepRange({ kind: 'assist', kg: 13 }, heavy)).toEqual({ kind: 'assist', kg: 13 });
    expect(keepRange({ kind: 'added', kg: 10 }, { kind: 'added', kg: 10 })).toEqual({ kind: 'added', kg: 10 });
  });

  it('B-093: von Hand eingetragener Zusatz bleibt fest, wenn sich das Körpergewicht ändert', () => {
    const m = newModule('m');
    const e = (load: Load): Entry => ({ ...entryFrom(pullUp, 'e', m, undefined, () => undefined), load });
    const loads: Load[] = [
      { kind: 'added', kg: 10, via: 'vest' },
      { kind: 'assist', kg: 20, via: 'band' },
      entryLoad(pullUp, 'Heavy', undefined, 80),
    ];
    const w = { ...newWorkout('w', 'x', 1), modules: [{ ...m, entries: loads.map(e) }] };
    const out = atPlace(w, new Map([['pull-up', pullUp]]), undefined, () => undefined, 75);
    expect(out.modules[0]?.entries.map((x) => kgLabel(x.load as Load))).toEqual(['BW + 10 kg', 'BW − 20 kg', 'BW + 18 kg']);
  });

  it('B-068: Zusatz-Chip mit gerundetem Ziel: Ortswechsel und „Kein Ort“ rechnen vom Ziel', () => {
    // Weste am Ort: 5 kg plus 4 × 2,5 kg; Ziel 16 kg → 15 kg.
    const load = extraLoad(place(), 'vest', 16);
    expect(load).toMatchObject({ kg: 15, want: 16 });
    const m = { ...newModule('m'), entries: [{ ...entryFrom(pullUp, 'e', newModule('m'), undefined, () => undefined), load }] };
    const w = { ...newWorkout('w', 'T', 1), modules: [m] };
    const lib = new Map([[pullUp.id, pullUp]]);
    expect(atPlace(w, lib, undefined, () => undefined, 80).modules[0]?.entries[0]?.load).toMatchObject({ kind: 'added', kg: 16 });
  });

  it('B-089: „nur BW“ bleibt nur BW, wenn sich das Körpergewicht ändert', () => {
    const { bwTotals: _, ...plain } = pullUp;
    const m = newModule('m');
    const e: Entry = { ...entryFrom(plain, 'e', m, place(), () => undefined, 80), load: entryLoad(plain, 'Moderate', place(), 80) };
    const w = { ...newWorkout('w', 'x', 1), modules: [{ ...m, entries: [e] }] };
    const at = (bw: number) => atPlace(w, new Map([['pull-up', plain]]), place(), () => undefined, bw).modules[0]?.entries[0]?.load;
    expect([at(79.5), at(60), at(95)]).toEqual(Array(3).fill({ range: 'Moderate', fromRange: true, kind: 'bodyweight' }));
  });

  it('B-090: unter der leichtesten Last gilt, was näher liegt: ab der Hälfte die leichteste, sonst nur BW', () => {
    // Weste am Ort ab 5 kg, Bänder ab 10 kg.
    const vest: Exercise = { ...pullUp, extras: ['vest'] };
    expect(loadFromTotal(vest, 82.5, 80, place())).toEqual({ kind: 'added', kg: 5, want: 2.5, total: 82.5 });
    const only = loadFromTotal(vest, 80.5, 80, place());
    expect(only).toEqual({ kind: 'added', want: 0.5, total: 80.5 });
    expect(kgLabel(only)).toBe('BW');
    expect(equipLabelAt(vest, place(), only)).toBe('Pull-up Bar');
    expect(roundReason(vest, place(), only)).toBe('Ziel BW + 0,5 kg · Home Gym: Weight Vest mindestens 5 kg, darum nur BW');
    // Wer den Zusatz antippt, bekommt ihn auch: die leichteste Last als neues Ziel.
    expect(extraLoad(place(), 'vest', 0.5)).toEqual({ kind: 'added', kg: 5, via: 'vest' });
  });

  it('B-059: ohne passenden Zusatz nur BW, auch wenn noch ein Wert gespeichert ist', () => {
    const noBand: Exercise = { ...pullUp, extras: ['dipBelt'] };
    expect(entryLoad(noBand, 'Volume', place(), 80)).toEqual({ range: 'Volume', fromRange: true, kind: 'bodyweight', total: 50 });
    const { extras: _, ...none } = pullUp;
    expect(usesLoad(none)).toBe(false);
    expect(entryLoad(none, 'Heavy', place(), 80)).toEqual({ range: 'Heavy', fromRange: true, kind: 'bodyweight', total: 93 });
  });

  it('neuer Eintrag: Last nur mit BW-Gesamtlast, Beschriftung mit Zusatz', () => {
    const m = newModule('m');
    const label = (load?: Load) => (extraOf(load) ? 'Bar + Zusatz' : 'Bar');
    const e = entryFrom({ ...pullUp, bwTotals: { moderate: 93 } }, 'e', m, place(), label, 80);
    expect(e.load).toEqual({ range: 'Moderate', fromRange: true, kind: 'added', kg: 11, want: 13, total: 93 });
    expect(e.equipment).toBe('Bar + Zusatz');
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
    expect(byId.get('run')?.extras).toEqual(['vest', 'backpack', 'carry']);
    expect(byId.get('push-up')).toMatchObject({ extras: ['vest'], bodyPct: 65 });
    const std = byId.get('pull-up') as Exercise;
    expect(isChanged({ ...std, bwTotals: { heavy: 100 } }, std)).toBe(false);
    expect(isChanged({ ...std, extras: ['vest'] }, std)).toBe(true);
  });
});

describe('Stufen am Ort für Steigern und Senken (E-177)', () => {
  it('Hilfe negativ, nur BW, Zusatzgewicht aufsteigend; nur passender Zusatz', () => {
    const p = { ...place(), gear: [...place().gear.filter((g) => g.type !== 'band'), bands(false)] };
    const all = signedLoads(p, undefined, ['vest', 'band']);
    expect(all.slice(0, 5)).toEqual([-40, -25, -10, 0, 5]);
    expect(all).toEqual([...all].sort((a, b) => a - b));
    expect(signedLoads(p, undefined, ['band'])).toEqual([-40, -25, -10, 0]);
  });
});

describe('Startwerte aus dem 1RM bei Körpergewicht (E-175)', () => {
  const pullUp = START_EXERCISES.find((e) => e.id === 'pull-up') as Exercise;
  it('rundet den Zusatz auf 2,5 kg ab, unter dem Körpergewicht als Hilfe', () => {
    // 80 + 30 = 110 kg: 85 % → +13,5, 75 % → +2,5, 65 % → −8,5, 52,5 % → −22,25.
    expect(startTotals(pullUp, 110, 80)).toEqual({ heavy: 92.5, moderate: 82.5, light: 70, volume: 57.5 });
  });
  it('ohne passenden Zusatz bleibt der Bereich bei BW, ohne jeden gibt es keinen Vorschlag', () => {
    expect(startTotals({ ...pullUp, extras: ['vest'] }, 110, 80)).toEqual({ heavy: 92.5, moderate: 82.5 });
    expect(startTotals({ ...pullUp, extras: ['vest'] }, 80, 80)).toBeUndefined();
  });
  it('rechnet mit dem Körperanteil', () => {
    // Push-up 65 % von 80 = 52 kg, 1RM 72 kg: 85 % = 61,2 → +7,5.
    expect(startTotals({ ...pullUp, extras: ['vest'], bodyPct: 65 }, 72, 80)).toEqual({ heavy: 59.5 });
  });
});
