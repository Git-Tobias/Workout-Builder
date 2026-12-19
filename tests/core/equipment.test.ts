import { describe, expect, it } from 'vitest';
import {
  builtinDef,
  builtinId,
  fitsOf,
  type GearDef,
  hasEntries,
  migrateLocations,
  newDef,
  ownFit,
  type Place,
  PlaceSchema,
  resolvePlace,
  withBuiltins,
  withFits,
  withSelection,
} from '../../src/core/equipment/catalog';
import { loadsOf, mergeWeights, parseWeights, range, roundAt, roundTo, totalLoad } from '../../src/core/equipment/loads';
import {
  BUILTIN,
  feasibleAt,
  type Gear,
  gearFor,
  hasGear,
  type Location,
  LocationSchema,
  latestBodyweight,
  newGear,
} from '../../src/core/equipment/location';
import type { Equipment } from '../../src/core/library/exercise';
import { matches, NO_FILTER } from '../../src/core/library/filter';
import { START_EXERCISES } from '../../src/core/library/start-exercises';
import { matchesWorkout, NO_WORKOUT_FILTER } from '../../src/core/workout/find';

const newLocation = (id: string, name: string): Location => ({ id, name, plates: [], gear: [], v: 1 });

const home = () => ({
  ...newLocation('l1', 'Home Gym'),
  plates: [
    { kg: 1.25, count: 2 },
    { kg: 2.5, count: 2 },
    { kg: 5, count: 2 },
    { kg: 10, count: 4 },
    { kg: 20, count: 2 },
  ],
});

const kb = (): Gear => ({
  ...newGear('g1', 'kettlebell'),
  load: {
    kind: 'fixed',
    items: [
      { kg: 12, count: 1 },
      { kg: 16, count: 2 },
      { kg: 24, count: 2 },
      { kg: 28, count: 1 },
    ],
  },
});

describe('Ausstattung: mögliche Lasten', () => {
  it('feste Gewichte, bei Double nur mit genug Stück (E-127)', () => {
    expect(loadsOf(kb(), home())).toEqual([12, 16, 24, 28]);
    expect(loadsOf(kb(), home(), 2)).toEqual([16, 24]);
  });
  it('Scheiben auf zwei Seiten: Stange zählt mit, je Seite gleich beladen', () => {
    const bar = newGear('b', 'barbell');
    const loads = loadsOf(bar, home());
    expect(loads[0]).toBe(20);
    expect(range(loads)).toEqual({ min: 20, max: 20 + 1.25 * 2 + 2.5 * 2 + 5 * 2 + 10 * 4 + 20 * 2, step: 2.5 });
    expect(loads).toContain(62.5); // 20 + 2 × (20 + 1,25)
    expect(loads).not.toContain(21.25); // eine einzelne 1,25er geht nicht
  });
  it('Stapel auf einer Seite; Weste mit eigenen Einsätzen statt Scheiben des Ortes', () => {
    const pin = newGear('p', 'loadingPin');
    expect(loadsOf(pin, home()).slice(0, 3)).toEqual([2, 3.25, 4.5]);
    const vest = newGear('v', 'vest');
    expect(vest.load).toEqual({ kind: 'stack', base: 5, own: [] });
    expect(vest.portable).toBe(true);
    expect(
      loadsOf(
        {
          ...vest,
          load: {
            kind: 'stack',
            base: 5,
            own: [
              { kg: 1, count: 6 },
              { kg: 2.5, count: 2 },
              { kg: 4, count: 1 },
            ],
          },
        },
        home(),
      ).at(-1),
    ).toBe(20);
  });
  it('Bänder sind kombinierbar; ohne Gewicht gibt es keine Lasten', () => {
    expect(
      loadsOf(
        {
          ...newGear('x', 'band'),
          load: {
            kind: 'bands',
            items: [
              { kg: 10, count: 1 },
              { kg: 20, count: 1 },
            ],
          },
        },
        home(),
      ),
    ).toEqual([10, 20, 30]);
    expect(loadsOf(newGear('r', 'rower'), home())).toEqual([]);
  });
});

describe('Ausstattung: runden', () => {
  const loads = [12, 16, 24, 28];
  it('abrunden: schwerste ≤ Ziel, darunter die leichteste', () => {
    expect(roundTo(22, loads, 'down')).toBe(16);
    expect(roundTo(24, loads, 'down')).toBe(24);
    expect(roundTo(10, loads, 'down')).toBe(12);
    expect(roundTo(40, loads, 'down')).toBe(28);
  });
  it('nächstes: bei Gleichstand das leichtere', () => {
    expect(roundTo(22, loads, 'nearest')).toBe(24);
    expect(roundTo(20, loads, 'nearest')).toBe(16);
    expect(roundTo(20, [], 'nearest')).toBeUndefined();
  });
  it('Übung am Ort: Gerät der Übung mit seiner Regel, Double braucht zwei Stück', () => {
    const loc = { ...home(), gear: [kb()] };
    expect(roundAt(loc, 'kettlebell', 1, 22)).toBe(16);
    expect(roundAt(loc, 'kettlebell', 1, 26)).toBe(24);
    expect(roundAt(loc, 'kettlebell', 2, 30)).toBe(24);
    expect(roundAt({ ...loc, gear: [{ ...kb(), rounding: 'nearest' }] }, 'kettlebell', 1, 22)).toBe(24);
    expect(roundAt(loc, 'barbell', 1, 60)).toBeUndefined();
  });
  it('Gesamtlast mit Körpergewicht addiert oder unterstützt', () => {
    expect(totalLoad(15, 80, { share: 100, direction: 'adds' })).toBe(95);
    expect(totalLoad(15, 80, { share: 64, direction: 'adds' })).toBe(66.2);
    expect(totalLoad(20, 80, { share: 100, direction: 'assists' })).toBe(60);
  });
});

describe('Ausstattung: Schnelleingabe und Daten', () => {
  it('liest Listen, Bereiche und Dezimalkomma', () => {
    expect(parseWeights('12 16 24')).toEqual([12, 16, 24]);
    expect(parseWeights('12, 16; 22,5')).toEqual([12, 16, 22.5]);
    expect(parseWeights('8-32/4')).toEqual([8, 12, 16, 20, 24, 28, 32]);
    expect(parseWeights('5 – 10')).toEqual([5, 7.5, 10]);
    for (const bad of ['', 'abc', '10-5', '0', '1-1000/0,1']) expect(parseWeights(bad)).toBeUndefined();
  });
  it('fügt Gewichte sortiert hinzu und überschreibt die Anzahl vorhandener', () => {
    expect(mergeWeights([{ kg: 16, count: 1 }], [12, 16], 2)).toEqual([
      { kg: 12, count: 2 },
      { kg: 16, count: 2 },
    ]);
  });
  it('Gerät zur Übung, neuestes Körpergewicht', () => {
    const loc = { ...home(), gear: [kb()] };
    expect(gearFor(loc, 'kettlebell')?.id).toBe('g1');
    expect(gearFor(loc, 'barbell')).toBeUndefined();
    expect(
      latestBodyweight([
        { date: '2026-12-07', kg: 80.6 },
        { date: '2026-12-14', kg: 80 },
      ])?.kg,
    ).toBe(80);
  });
  it('das Schema weist Unsinn zurück', () => {
    expect(LocationSchema.safeParse({ ...home(), plates: [{ kg: -1, count: 2 }] }).success).toBe(false);
    expect(LocationSchema.safeParse({ ...home(), gear: [{ ...kb(), load: { kind: 'magic' } }] }).success).toBe(false);
  });
});

describe('Equipment-Katalog und Orte (E-151)', () => {
  const kgs = (...xs: number[]) => xs.map((kg) => ({ kg, count: 1 }));
  const byId = (defs: GearDef[]) => new Map(defs.map((d) => [d.id, d]));

  it('Katalog: alles Eingebaute einmal, Gespeichertes gewinnt; Lauffläche und Laufband erfüllen „Laufen“', () => {
    const own = { ...builtinDef('kettlebell'), rounding: 'nearest' as const };
    const defs = withBuiltins([own]);
    expect(defs).toHaveLength(BUILTIN.length);
    expect(defs.find((d) => d.id === builtinId('kettlebell'))?.rounding).toBe('nearest');
    expect(defs.filter((d) => d.type === 'run').map((d) => d.builtin)).toEqual(['runSurface', 'treadmill']);
    expect(builtinDef('plates').kind).toBe('fixed');
    expect(builtinDef('skiErg').kind).toBe('none');
    expect(newDef('x', 'Schlitten', 'generic', 'custom', 'none')).toMatchObject({
      name: 'Schlitten',
      type: 'custom',
      kind: 'none',
      hidden: false,
    });
  });

  it('aufgelöster Ort: Hantelscheiben werden die Scheiben des Ortes, Gewichte der alten Gewichtsart zählen nicht', () => {
    const kbDef = builtinDef('kettlebell');
    const bar = builtinDef('barbell');
    const plates = builtinDef('plates');
    const pairs = [
      { kg: 5, count: 2 },
      { kg: 10, count: 2 },
    ];
    const place: Place = {
      id: 'p',
      name: 'Home Gym',
      gear: [
        { gear: kbDef.id, count: 1, load: { kind: 'stack', base: 0 } },
        { gear: bar.id, count: 1, load: { kind: 'plates', base: 15 } },
        { gear: plates.id, count: 1, load: { kind: 'fixed', items: pairs } },
        { gear: 'gibt-es-nicht', count: 1, load: { kind: 'none' } },
      ],
      rules: [[kbDef.id, bar.id]],
      v: 2,
    };
    const loc = resolvePlace(place, byId([kbDef, bar, plates]));
    expect(loc.plates).toEqual(pairs);
    expect(loc.gear.map((g) => g.id)).toEqual([kbDef.id, bar.id]);
    expect(loc.gear[0]?.load).toEqual({ kind: 'fixed', items: [] });
    expect(loc.gear[0]?.builtin).toBe('kettlebell');
    expect(loc.rules).toEqual([[kbDef.id, bar.id]]);
    // Langhantel mit den Scheiben des Ortes: 15 + 2 × 5 = 25 als leichteste Last über der Stange.
    expect(loadsOf(loc.gear[1] as Gear, loc)).toContain(25);
    expect(LocationSchema.safeParse(loc).success).toBe(true);
  });

  it('Auswahl am Ort: Vorhandenes behält Gewichte, Abgewähltes fällt auch aus Bedingungen', () => {
    const [kbDef, row, bike, ski] = [builtinDef('kettlebell'), builtinDef('rower'), builtinDef('airbike'), builtinDef('skiErg')];
    const defs = byId([kbDef, row, bike, ski]);
    const place: Place = {
      id: 'p',
      name: 'Home Gym',
      gear: [
        { gear: kbDef.id, count: 1, load: { kind: 'fixed', items: kgs(16) } },
        { gear: row.id, count: 1, load: { kind: 'none' } },
        { gear: bike.id, count: 1, load: { kind: 'none' } },
      ],
      rules: [
        [row.id, bike.id],
        [row.id, bike.id, kbDef.id],
      ],
      v: 2,
    };
    const next = withSelection(place, [kbDef.id, bike.id, ski.id], defs);
    expect(next.gear.map((g) => g.gear)).toEqual([kbDef.id, bike.id, ski.id]);
    expect(next.gear[0]?.load).toEqual({ kind: 'fixed', items: kgs(16) });
    expect(next.rules).toEqual([[bike.id, kbDef.id]]);
    expect(PlaceSchema.safeParse(next).success).toBe(true);
    expect(hasEntries(place.gear[0] as Place['gear'][number], kbDef)).toBe(true);
    expect(hasEntries({ gear: row.id, count: 1, load: { kind: 'none' } }, row)).toBe(false);
    expect(hasEntries({ gear: row.id, count: 2, load: { kind: 'none' } }, row)).toBe(true);
    // B-038: ein geändertes Grundgewicht zählt als Eintrag, das vorgegebene nicht.
    const bar = builtinDef('barbell');
    expect(hasEntries({ gear: bar.id, count: 1, load: { kind: 'plates', base: 20 } }, bar)).toBe(false);
    expect(hasEntries({ gear: bar.id, count: 1, load: { kind: 'plates', base: 15 } }, bar)).toBe(true);
  });

  it('Übernahme: ein voller alter Ort (80 Geräte) mit Scheiben bleibt gültig (B-042)', () => {
    const full: Location = {
      ...newLocation('f', 'Voll'),
      plates: kgs(5),
      gear: Array.from({ length: 80 }, (_, i) => newGear(`g${i}`, 'box')),
    };
    const { places } = migrateLocations([full], () => 'x');
    expect(places[0]?.gear).toHaveLength(81);
    expect(PlaceSchema.safeParse(places[0]).success).toBe(true);
  });

  it('Übernahme alter Orte: je Art ein Eintrag, Gewichte bleiben je Ort, nichts geht verloren', () => {
    const homeKb: Gear = { ...newGear('a1', 'kettlebell'), rounding: 'nearest', load: { kind: 'fixed', items: kgs(8, 16) } };
    const homeRow: Gear = { ...newGear('a2', 'rower'), count: 2 };
    const sled: Gear = { ...newGear('a3', 'custom', 'Schlitten') };
    const boxKb: Gear = { ...newGear('b1', 'kettlebell'), load: { kind: 'fixed', items: kgs(4, 32) } };
    const boxKb2: Gear = { ...newGear('b2', 'kettlebell'), load: { kind: 'fixed', items: kgs(40) } };
    const boxDb: Gear = { ...newGear('b3', 'dumbbell'), load: { kind: 'stack', base: 2 } };
    const old: Location[] = [
      { ...newLocation('h', 'Home Gym'), plates: kgs(5), gear: [homeKb, homeRow, sled] },
      { ...newLocation('b', 'Box'), gear: [boxKb, boxKb2, boxDb, { ...sled, id: 'b4' }] },
      // B-039: gleichnamiges eigenes Gerät mit anderer Gewichtsart wird ein eigener Eintrag.
      { ...newLocation('c', 'Garage'), gear: [{ ...sled, id: 'c1', load: { kind: 'fixed', items: kgs(20) } }] },
    ];
    let n = 0;
    const { defs, places } = migrateLocations(old, () => `n${++n}`);
    const ids = defs.map((d) => d.id);
    expect(ids).toEqual([builtinId('kettlebell'), builtinId('rower'), 'n1', builtinId('plates'), 'n2', builtinId('dumbbell'), 'n3']);
    expect(defs[0]?.rounding).toBe('nearest');
    expect(defs.find((d) => d.id === 'n1')).toMatchObject({ name: 'Schlitten', type: 'custom', icon: 'generic' });
    for (const p of places) expect(PlaceSchema.safeParse(p).success).toBe(true);
    const all = withBuiltins(defs);
    const [home, box] = places.map((p) => resolvePlace(p, byId(all)));
    expect(home?.plates).toEqual(kgs(5));
    expect(home?.gear.map((g) => [g.type, g.count, g.load])).toEqual([
      ['kettlebell', 1, homeKb.load],
      ['rower', 2, { kind: 'none' }],
      ['custom', 1, { kind: 'none' }],
    ]);
    // Zwei Kettlebell-Sätze am selben Ort: der zweite wird ein eigener Eintrag; Schlitten an beiden Orten derselbe.
    expect(box?.gear.map((g) => g.id)).toEqual([builtinId('kettlebell'), 'n2', builtinId('dumbbell'), 'n1']);
    expect(box?.gear.map((g) => g.load)).toEqual([boxKb.load, boxKb2.load, boxDb.load, { kind: 'none' }]);
    expect(resolvePlace(places[2] as Place, byId(all)).gear[0]?.load).toEqual({ kind: 'fixed', items: kgs(20) });
  });
});

describe('Ort-Chip: machbar an einem Ort (E-151)', () => {
  const gear = (id: string, type: Gear['type']): Gear => ({ ...newGear(id, type) });
  const homeGym = (rules: string[][] = []): Location => ({
    ...newLocation('h', 'Home Gym'),
    gear: [gear('kb', 'kettlebell'), gear('row', 'rower'), gear('bike', 'airbike'), gear('band', 'run'), gear('road', 'run')],
    rules,
  });

  it('jede gebrauchte Art braucht Equipment am Ort; ohne Bedarf geht alles', () => {
    expect(feasibleAt([], homeGym())).toBe(true);
    expect(feasibleAt(['kettlebell', 'rower'], homeGym())).toBe(true);
    expect(feasibleAt(['kettlebell', 'barbell'], homeGym())).toBe(false);
    expect(hasGear(homeGym(), undefined)).toBe(true);
    expect(hasGear(homeGym(), 'barbell')).toBe(false);
  });

  it('nur eins gleichzeitig: zwei Arten derselben Bedingung schließen das Workout aus, eine nicht', () => {
    const loc = homeGym([['row', 'bike']]);
    expect(feasibleAt(['rower', 'kettlebell'], loc)).toBe(true);
    expect(feasibleAt(['rower', 'airbike'], loc)).toBe(false);
    // Doppelt gebraucht zählt einmal.
    expect(feasibleAt(['rower', 'rower'], loc)).toBe(true);
    // Gibt es für eine Art Ersatz außerhalb der Bedingung, ist sie nicht gebunden.
    expect(feasibleAt(['run', 'rower'], homeGym([['band', 'row']]))).toBe(true);
    expect(feasibleAt(['run', 'rower'], homeGym([['band', 'road', 'row']]))).toBe(false);
  });

  it('Filter der Listen: Workouts nach Machbarkeit, Übungen nach Equipment', () => {
    const loc = homeGym([['row', 'bike']]);
    const w = (needs: Equipment[]) =>
      ({ workout: { id: 'w', name: 'X', modules: [] }, source: 'own', sec: 0, families: [], words: [], needs }) as never;
    expect(matchesWorkout(w(['rower', 'airbike']), { ...NO_WORKOUT_FILTER, place: loc })).toBe(false);
    expect(matchesWorkout(w(['rower', 'airbike']), NO_WORKOUT_FILTER)).toBe(true);
    const ex = (equipment?: Equipment) => ({ ...START_EXERCISES[0], equipment }) as never;
    expect(matches(ex('barbell'), { ...NO_FILTER, place: loc })).toBe(false);
    expect(matches(ex(undefined), { ...NO_FILTER, place: loc })).toBe(true);
  });
});

describe('Equipment erfüllt mehrere Arten (E-152)', () => {
  const rig = (): Gear => ({ ...newGear('rig', 'custom', 'Rig'), also: ['pullupBar', 'rings'] });
  const loc = (gear: Gear[], rules: string[][] = []): Location => ({ ...newLocation('h', 'Home Gym'), gear, rules });

  it('eine weitere Art reicht für Übung, Filter und Machbarkeit', () => {
    expect(hasGear(loc([rig()]), 'rings')).toBe(true);
    expect(hasGear(loc([rig()]), 'box')).toBe(false);
    expect(feasibleAt(['pullupBar', 'rings'], loc([rig()]))).toBe(true);
    expect(gearFor(loc([rig()]), 'pullupBar')?.id).toBe('rig');
  });

  it('zuerst das Equipment mit genau dieser Art, sonst das erste der Liste', () => {
    const med: Gear = { ...newGear('med', 'medBall'), also: ['wallBall'] };
    const wall = newGear('wall', 'wallBall');
    expect(gearFor(loc([med, wall]), 'wallBall')?.id).toBe('wall');
    expect(gearFor(loc([med]), 'wallBall')?.id).toBe('med');
  });

  it('Bedingung: ein einzelnes Equipment, das alle betroffenen Arten erfüllt, verletzt sie nicht', () => {
    const row = newGear('row', 'rower');
    expect(feasibleAt(['pullupBar', 'rings'], loc([rig(), row], [['rig', 'row']]))).toBe(true);
    expect(feasibleAt(['pullupBar', 'rower'], loc([rig(), row], [['rig', 'row']]))).toBe(false);
  });

  it('Katalog: Arten wählen, eingebaute Art bleibt, Auflösung trägt sie zum Ort', () => {
    const med = builtinDef('medBall');
    expect(fitsOf(med)).toEqual(['medBall']);
    const both = withFits(med, ['wallBall']);
    expect(fitsOf(both)).toEqual(['medBall', 'wallBall']);
    expect(withFits(both, []).also).toBeUndefined();
    expect(ownFit(both)).toBe('medBall');
    // Eingebautes ohne Übungsart (Weste): nichts gesperrt, dazugewählte Arten bleiben abwählbar (B-045).
    const vest = withFits(builtinDef('vest'), ['pullupBar']);
    expect(ownFit(vest)).toBeUndefined();
    expect(fitsOf(withFits(vest, []))).toEqual([]);
    // Hantelscheiben sind der Scheibenvorrat des Ortes und passen zu keiner Übung (B-046).
    expect(fitsOf(withFits(builtinDef('plates'), ['box']))).toEqual([]);
    const own = newDef('d1', 'Rig', 'generic', 'custom', 'none');
    expect(fitsOf(own)).toEqual([]);
    const r = withFits(own, ['rings', 'pullupBar']);
    expect(fitsOf(r).sort()).toEqual(['pullupBar', 'rings']);
    expect(withFits(r, [])).toMatchObject({ type: 'custom' });
    expect(withFits(r, []).also).toBeUndefined();
    const place: Place = { id: 'p', name: 'P', gear: [{ gear: 'd1', count: 1, load: { kind: 'none' } }], rules: [], v: 2 };
    const at = resolvePlace(place, new Map([['d1', r]]));
    expect(hasGear(at, 'rings')).toBe(true);
  });
});
