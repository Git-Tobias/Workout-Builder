import { describe, expect, it } from 'vitest';
import {
  builtinGear,
  builtinId,
  canFit,
  copyPlace,
  fitsOf,
  hasEntries,
  newPlace,
  newSet,
  ownFit,
  ownGear,
  toggleBuiltin,
  withFits,
  withGear,
  withoutGear,
  withoutSet,
  withSet,
} from '../../src/core/equipment/catalog';
import { loadsOf, mergeWeights, range, roundAt, roundTo, totalLoad, weightRange } from '../../src/core/equipment/loads';
import {
  BUILTIN,
  defaultSet,
  feasibleAt,
  type Gear,
  gearFor,
  hasGear,
  type Location,
  LocationSchema,
  latestBodyweight,
  type Need,
  NO_GEAR,
  newGear,
  setFor,
} from '../../src/core/equipment/location';
import { migratePlaces } from '../../src/core/equipment/migrate';
import type { Equipment } from '../../src/core/library/exercise';
import { matches, NO_FILTER } from '../../src/core/library/filter';
import { START_EXERCISES } from '../../src/core/library/start-exercises';
import { matchesWorkout, NO_WORKOUT_FILTER } from '../../src/core/workout/find';

const kgs = (...xs: number[]) => xs.map((kg) => ({ kg, count: 1 }));
const need = (equipment?: Equipment, gearAt?: Record<string, string>): Need => ({ equipment, gearAt });

const home = (): Location => ({
  ...newPlace('l1', 'Home Gym'),
  sets: [
    {
      ...newSet('s50'),
      items: [
        { kg: 1.25, count: 2 },
        { kg: 2.5, count: 2 },
        { kg: 5, count: 2 },
        { kg: 10, count: 4 },
        { kg: 20, count: 2 },
      ],
    },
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
  it('Bänder mit Farbe; nicht kombinierbar = jedes Band allein (E-155)', () => {
    const bands = {
      ...newGear('x', 'band'),
      load: {
        kind: 'bands' as const,
        items: [
          { kg: 10, count: 1, color: 'red' as const },
          { kg: 20, count: 2, color: 'black' as const, name: 'Dickes' },
        ],
      },
    };
    expect(loadsOf(bands, home())).toEqual([10, 20, 30, 40, 50]);
    expect(loadsOf({ ...bands, load: { ...bands.load, combine: false } }, home())).toEqual([10, 20]);
    expect(LocationSchema.safeParse({ ...home(), gear: [bands] }).success).toBe(true);
    expect(
      LocationSchema.safeParse({ ...home(), gear: [{ ...bands, load: { kind: 'bands', items: [{ kg: 5, count: 1, color: 'pink' }] } }] })
        .success,
    ).toBe(false);
  });
  it('Dip Belt: Scheiben auf einer Seite, Schritt = eine Scheibe; Barbell: zwei (E-155, B-052)', () => {
    const loc: Location = { ...newPlace('p', 'P'), sets: [{ ...newSet('s'), items: [{ kg: 20, count: 2 }] }] };
    expect(range(loadsOf(builtinGear('dipBelt'), loc))?.step).toBe(20);
    expect(range(loadsOf(builtinGear('barbell'), loc))?.step).toBe(40);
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
  it('aufrunden: leichteste ≥ Ziel, darüber die schwerste (E-155)', () => {
    expect(roundTo(17, loads, 'up')).toBe(24);
    expect(roundTo(16, loads, 'up')).toBe(16);
    expect(roundTo(10, loads, 'up')).toBe(12);
    expect(roundTo(40, loads, 'up')).toBe(28);
    expect(roundTo(20, [], 'up')).toBeUndefined();
  });
  it('Übung am Ort: Gerät der Übung mit seiner Regel, Double braucht zwei Stück', () => {
    const loc = { ...home(), gear: [kb()] };
    expect(roundAt(loc, need('kettlebell'), 1, 22)).toBe(16);
    expect(roundAt(loc, need('kettlebell'), 1, 26)).toBe(24);
    expect(roundAt(loc, need('kettlebell'), 2, 30)).toBe(24);
    expect(roundAt({ ...loc, gear: [{ ...kb(), rounding: 'up' }] }, need('kettlebell'), 1, 22)).toBe(24);
    expect(roundAt(loc, need('barbell'), 1, 60)).toBeUndefined();
  });
  it('Gesamtlast mit Körpergewicht addiert oder unterstützt', () => {
    expect(totalLoad(15, 80, { share: 100, direction: 'adds' })).toBe(95);
    expect(totalLoad(15, 80, { share: 64, direction: 'adds' })).toBe(66.2);
    expect(totalLoad(20, 80, { share: 100, direction: 'assists' })).toBe(60);
  });
});

describe('Ausstattung: Schnelleingabe und Daten', () => {
  it('Von–bis in Schritten, ohne „/“ (E-155)', () => {
    expect(weightRange(8, 32, 4)).toEqual([8, 12, 16, 20, 24, 28, 32]);
    expect(weightRange(1.25, 2.5, 1.25)).toEqual([1.25, 2.5]);
    expect(weightRange(5, 5, 2.5)).toEqual([5]);
    for (const [a, b, c] of [
      [10, 5, 1],
      [0, 5, 1],
      [1, 1000, 1],
      [1, 100, 0.1],
      [1, 5, 0],
    ] as const)
      expect(weightRange(a, b, c)).toBeUndefined();
  });
  it('fügt Gewichte sortiert hinzu und überschreibt die Anzahl vorhandener', () => {
    expect(mergeWeights([{ kg: 16, count: 1 }], [12, 16], 2)).toEqual([
      { kg: 12, count: 2 },
      { kg: 16, count: 2 },
    ]);
  });
  it('Gerät zur Übung, neuestes Körpergewicht', () => {
    const loc = { ...home(), gear: [kb()] };
    expect(gearFor(loc, need('kettlebell'))?.id).toBe('g1');
    expect(gearFor(loc, need('barbell'))).toBeUndefined();
    expect(
      latestBodyweight([
        { date: '2026-12-07', kg: 80.6 },
        { date: '2026-12-14', kg: 80 },
      ])?.kg,
    ).toBe(80);
  });
  it('das Schema weist Unsinn zurück', () => {
    expect(LocationSchema.safeParse({ ...home(), sets: [{ ...newSet('x'), items: [{ kg: -1, count: 2 }] }] }).success).toBe(false);
    expect(LocationSchema.safeParse({ ...home(), gear: [{ ...kb(), load: { kind: 'magic' } }] }).success).toBe(false);
  });
});

describe('Scheiben-Sätze je Ort (E-154)', () => {
  const bar = (): Gear => ({ ...newGear('b', 'barbell'), load: { kind: 'plates', base: 15 } });
  const twoSets = (): Location => ({
    ...newPlace('p', 'Home Gym'),
    sets: [
      { ...newSet('s30', '30 mm'), items: [{ kg: 2.5, count: 2 }] },
      { ...newSet('s50'), items: [{ kg: 5, count: 2 }] },
    ],
  });

  it('ohne Wahl gilt der Satz „50 mm“, sonst der erste; der gewählte gewinnt, eigene Scheiben vor allem', () => {
    const loc = twoSets();
    expect(defaultSet(loc)?.id).toBe('s50');
    expect(defaultSet({ ...loc, sets: loc.sets.slice(0, 1) })?.id).toBe('s30');
    expect(setFor(loc, bar())?.id).toBe('s50');
    expect(loadsOf(bar(), loc)).toEqual([15, 25]);
    const thin: Gear = { ...bar(), load: { kind: 'plates', base: 15, set: 's30' } };
    expect(loadsOf(thin, loc)).toEqual([15, 20]);
    // Gelöschter Satz: der Standard-Satz springt ein.
    expect(setFor({ ...loc, sets: loc.sets.slice(1) }, thin)?.id).toBe('s50');
    const own: Gear = { ...bar(), load: { kind: 'plates', base: 15, set: 's30', own: [{ kg: 10, count: 2 }] } };
    expect(loadsOf(own, loc)).toEqual([15, 35]);
    expect(setFor(loc, kb())).toBeUndefined();
  });

  it('Satz löschen nimmt Verweise weg; anlegen und ändern ersetzt nach Kennung', () => {
    const loc = withGear(twoSets(), { ...bar(), load: { kind: 'plates', base: 15, set: 's30' } });
    const next = withoutSet(loc, 's30');
    expect(next.sets.map((x) => x.id)).toEqual(['s50']);
    expect(next.gear[0]?.load).toEqual({ kind: 'plates', base: 15 });
    expect(withSet(loc, { ...newSet('s30', '30 mm'), items: [] }).sets[0]?.items).toEqual([]);
    expect(withSet(loc, newSet('s25', '25 mm')).sets).toHaveLength(3);
    expect(LocationSchema.safeParse(next).success).toBe(true);
  });
});

describe('Orte mit eigenem Equipment (E-154)', () => {
  it('neuer Ort ist leer; Standard-Equipment an- und abwählen, auch aus Bedingungen', () => {
    const empty = newPlace('p', 'Box');
    expect(empty).toEqual({ id: 'p', name: 'Box', sets: [], gear: [], rules: [], v: 3 });
    let loc = toggleBuiltin(toggleBuiltin(toggleBuiltin(empty, 'rower'), 'airbike'), 'kettlebell');
    expect(loc.gear.map((g) => g.builtin)).toEqual(['rower', 'airbike', 'kettlebell']);
    expect(loc.gear[0]).toMatchObject({ id: builtinId('rower'), type: 'rower', icon: 'rower' });
    loc = { ...loc, rules: [[builtinId('rower'), builtinId('airbike')]] };
    loc = toggleBuiltin(loc, 'rower');
    expect(loc.gear.map((g) => g.builtin)).toEqual(['airbike', 'kettlebell']);
    expect(loc.rules).toEqual([]);
    // Übernommene Doppel (zwei Kettlebell-Sätze) fallen beim Abwählen beide weg.
    const twice = withGear(loc, { ...builtinGear('kettlebell'), id: 'n2' });
    expect(toggleBuiltin(twice, 'kettlebell').gear.map((g) => g.id)).toEqual([builtinId('airbike')]);
    expect(LocationSchema.safeParse(loc).success).toBe(true);
  });

  it('Lauffläche und Laufband erfüllen „Laufen“; alles Standard-Equipment ist gültig', () => {
    expect(builtinGear('runSurface').type).toBe('run');
    expect(builtinGear('treadmill').type).toBe('run');
    const all = BUILTIN.reduce((l, b) => toggleBuiltin(l, b), newPlace('p', 'Alles'));
    expect(all.gear).toHaveLength(BUILTIN.length);
    expect(LocationSchema.safeParse(all).success).toBe(true);
  });

  it('jede Einstellung gilt nur an ihrem Ort: Kopie, dann ändern, Original bleibt', () => {
    const a = withGear(newPlace('a', 'Home Gym'), { ...builtinGear('dipBelt'), load: { kind: 'stack', base: 1, own: kgs(10) } });
    const b = copyPlace(a, 'b', 'Box');
    const changed = withGear(b, { ...(b.gear[0] as Gear), load: { kind: 'stack', base: 2 } });
    expect(a.gear[0]?.load).toEqual({ kind: 'stack', base: 1, own: kgs(10) });
    expect(changed.gear[0]?.load).toEqual({ kind: 'stack', base: 2 });
    expect(changed.name).toBe('Box');
  });

  it('eigenes Equipment, Einträge, „Passt zu“ nur wo sinnvoll', () => {
    const sled = ownGear('o1', 'Sled', 'generic', [], 'fixed');
    expect(sled).toMatchObject({ type: 'custom', name: 'Sled', load: { kind: 'fixed', items: [] } });
    expect(canFit(sled)).toBe(true);
    expect(canFit(builtinGear('kettlebell'))).toBe(true);
    expect(canFit(builtinGear('vest'))).toBe(false);
    expect(hasEntries(builtinGear('rower'))).toBe(false);
    expect(hasEntries({ ...builtinGear('rower'), count: 2 })).toBe(true);
    // B-038: ein geändertes Grundgewicht zählt als Eintrag, das vorgegebene nicht.
    expect(hasEntries(builtinGear('barbell'))).toBe(false);
    expect(hasEntries({ ...builtinGear('barbell'), load: { kind: 'plates', base: 15 } })).toBe(true);
    const loc = withoutGear({ ...withGear(withGear(newPlace('p', 'P'), sled), kb()), rules: [['o1', 'g1']] }, 'o1');
    expect(loc.gear.map((g) => g.id)).toEqual(['g1']);
    expect(loc.rules).toEqual([]);
  });
});

describe('Equipment je Übung und Ort (E-154)', () => {
  const loc = (): Location => ({ ...newPlace('h', 'Home Gym'), gear: [kb(), { ...newGear('g2', 'kettlebell'), name: 'Competition KB' }] });

  it('automatisch nach Art, eigene Wahl gewinnt, „keins“ braucht nichts', () => {
    expect(gearFor(loc(), need('kettlebell'))?.id).toBe('g1');
    expect(gearFor(loc(), need('kettlebell', { h: 'g2' }))?.id).toBe('g2');
    expect(gearFor(loc(), need('kettlebell', { h: NO_GEAR }))).toBeUndefined();
    expect(hasGear(loc(), need('barbell', { h: NO_GEAR }))).toBe(true);
    // Wahl an einem anderen Ort zählt hier nicht; gelöschtes gewähltes Equipment → wieder automatisch.
    expect(gearFor(loc(), need('kettlebell', { box: 'g2' }))?.id).toBe('g1');
    expect(gearFor(loc(), need('kettlebell', { h: 'weg' }))?.id).toBe('g1');
    // Gewählt werden darf jedes Equipment des Ortes, auch eins anderer Art (Push-up auf Parallettes).
    const par = { ...loc(), gear: [...loc().gear, newGear('par', 'parallettes')] };
    expect(gearFor(par, need(undefined, { h: 'par' }))?.id).toBe('par');
  });

  it('Bedingung: eigene Wahl bindet an genau dieses Equipment', () => {
    const l: Location = { ...loc(), gear: [...loc().gear, newGear('row', 'rower')], rules: [['g2', 'row']] };
    expect(feasibleAt([need('kettlebell'), need('rower')], l)).toBe(true);
    expect(feasibleAt([need('kettlebell', { h: 'g2' }), need('rower')], l)).toBe(false);
    expect(feasibleAt([need('kettlebell', { h: 'g2' }), need('rower', { h: NO_GEAR })], l)).toBe(true);
  });
});

describe('Ort-Chip: machbar an einem Ort (E-151)', () => {
  const gear = (id: string, type: Gear['type']): Gear => ({ ...newGear(id, type) });
  const homeGym = (rules: string[][] = []): Location => ({
    ...newPlace('h', 'Home Gym'),
    gear: [gear('kb', 'kettlebell'), gear('row', 'rower'), gear('bike', 'airbike'), gear('band', 'run'), gear('road', 'run')],
    rules,
  });
  const needs = (...xs: Equipment[]) => xs.map((x) => need(x));

  it('jede gebrauchte Art braucht Equipment am Ort; ohne Bedarf geht alles', () => {
    expect(feasibleAt([], homeGym())).toBe(true);
    expect(feasibleAt(needs('kettlebell', 'rower'), homeGym())).toBe(true);
    expect(feasibleAt(needs('kettlebell', 'barbell'), homeGym())).toBe(false);
    expect(hasGear(homeGym(), need())).toBe(true);
    expect(hasGear(homeGym(), need('barbell'))).toBe(false);
  });

  it('nur eins gleichzeitig: zwei Arten derselben Bedingung schließen das Workout aus, eine nicht', () => {
    const loc = homeGym([['row', 'bike']]);
    expect(feasibleAt(needs('rower', 'kettlebell'), loc)).toBe(true);
    expect(feasibleAt(needs('rower', 'airbike'), loc)).toBe(false);
    expect(feasibleAt(needs('rower', 'rower'), loc)).toBe(true);
    expect(feasibleAt(needs('run', 'rower'), homeGym([['band', 'row']]))).toBe(true);
    expect(feasibleAt(needs('run', 'rower'), homeGym([['band', 'road', 'row']]))).toBe(false);
  });

  it('Filter der Listen: Workouts nach Machbarkeit, Übungen nach Equipment', () => {
    const loc = homeGym([['row', 'bike']]);
    const w = (list: Equipment[]) =>
      ({ workout: { id: 'w', name: 'X', modules: [] }, source: 'own', sec: 0, families: [], words: [], needs: needs(...list) }) as never;
    expect(matchesWorkout(w(['rower', 'airbike']), { ...NO_WORKOUT_FILTER, place: loc })).toBe(false);
    expect(matchesWorkout(w(['rower', 'airbike']), NO_WORKOUT_FILTER)).toBe(true);
    const ex = (equipment?: Equipment) => ({ ...START_EXERCISES[0], equipment }) as never;
    expect(matches(ex('barbell'), { ...NO_FILTER, place: loc })).toBe(false);
    expect(matches(ex(undefined), { ...NO_FILTER, place: loc })).toBe(true);
  });
});

describe('Equipment erfüllt mehrere Arten (E-152)', () => {
  const rig = (): Gear => ({ ...ownGear('rig', 'Rig', 'generic', ['pullupBar', 'rings'], 'none') });
  const loc = (gear: Gear[], rules: string[][] = []): Location => ({ ...newPlace('h', 'Home Gym'), gear, rules });

  it('eine weitere Art reicht für Übung, Filter und Machbarkeit', () => {
    expect(hasGear(loc([rig()]), need('rings'))).toBe(true);
    expect(hasGear(loc([rig()]), need('box'))).toBe(false);
    expect(feasibleAt([need('pullupBar'), need('rings')], loc([rig()]))).toBe(true);
    expect(gearFor(loc([rig()]), need('pullupBar'))?.id).toBe('rig');
  });

  it('zuerst das Equipment mit genau dieser Art, sonst das erste der Liste', () => {
    const med: Gear = withFits(builtinGear('medBall'), ['medBall', 'wallBall']);
    const wall = builtinGear('wallBall');
    expect(gearFor(loc([med, wall]), need('wallBall'))?.id).toBe(wall.id);
    expect(gearFor(loc([med]), need('wallBall'))?.id).toBe(med.id);
  });

  it('Bedingung: ein einzelnes Equipment, das alle betroffenen Arten erfüllt, verletzt sie nicht', () => {
    const row = newGear('row', 'rower');
    expect(feasibleAt([need('pullupBar'), need('rings')], loc([rig(), row], [['rig', 'row']]))).toBe(true);
    expect(feasibleAt([need('pullupBar'), need('rower')], loc([rig(), row], [['rig', 'row']]))).toBe(false);
  });

  it('„Passt zu“: Standard behält seine Art, eigenes wird „custom“ ohne gewählte eigene Art', () => {
    const med = builtinGear('medBall');
    expect(fitsOf(med)).toEqual(['medBall']);
    const both = withFits(med, ['wallBall']);
    expect(fitsOf(both)).toEqual(['medBall', 'wallBall']);
    expect(withFits(both, []).also).toBeUndefined();
    expect(ownFit(both)).toBe('medBall');
    // B-045: Zusatz-Equipment ohne Übungsart sperrt nichts.
    expect(ownFit(builtinGear('vest'))).toBeUndefined();
    const own = ownGear('d1', 'Rig', 'generic', [], 'none');
    expect(fitsOf(own)).toEqual([]);
    const r = withFits(own, ['rings', 'pullupBar']);
    expect(fitsOf(r).sort()).toEqual(['pullupBar', 'rings']);
    expect(withFits(r, [])).toMatchObject({ type: 'custom' });
    expect(withFits(r, []).also).toBeUndefined();
  });
});

describe('Übernahme älterer Orte (E-154)', () => {
  let n = 0;
  const newId = () => `n${++n}`;

  it('v1: eigene Geräte bleiben mit Gewichten, die Scheiben werden Satz „50 mm“', () => {
    n = 0;
    const v1 = {
      id: 'h',
      name: 'Home Gym',
      plates: [{ kg: 5, count: 2 }],
      gear: [
        { ...newGear('a1', 'kettlebell'), rounding: 'nearest', load: { kind: 'fixed', items: kgs(8, 16) } },
        { ...newGear('a2', 'custom', 'Sled') },
        newGear('a3', 'barbell'),
      ].map(({ icon: _, ...g }) => g),
      v: 1,
    };
    const [loc] = migratePlaces([v1], [], newId);
    expect(loc?.sets).toEqual([{ id: 'n1', name: '50 mm', items: [{ kg: 5, count: 2 }] }]);
    expect(loc?.gear.map((g) => [g.id, g.builtin, g.icon, g.rounding])).toEqual([
      ['a1', 'kettlebell', 'kettlebell', 'up'],
      ['a2', undefined, 'generic', 'down'],
      ['a3', 'barbell', 'barbell', 'down'],
    ]);
    expect(loadsOf(loc?.gear[2] as Gear, loc as Location)).toContain(30);
    expect(LocationSchema.safeParse(loc).success).toBe(true);
  });

  it('v1: ein voller alter Ort (80 Geräte) bleibt gültig (B-042)', () => {
    const full = { id: 'f', name: 'Voll', plates: kgs(5), gear: Array.from({ length: 80 }, (_, i) => newGear(`g${i}`, 'box')), v: 1 };
    const [loc] = migratePlaces([full], [], newId);
    expect(loc?.gear).toHaveLength(80);
    expect(LocationSchema.safeParse(loc).success).toBe(true);
  });

  it('v2: Katalog-Einstellungen werden je Ort kopiert, Hantelscheiben werden Satz, Bedingungen bleiben', () => {
    n = 0;
    const defs = [
      { id: builtinId('kettlebell'), builtin: 'kettlebell', type: 'kettlebell', kind: 'fixed', rounding: 'nearest', portable: false },
      { id: 'd1', type: 'custom', also: ['pullupBar'], name: 'Rig', icon: 'generic', kind: 'none', rounding: 'down', portable: false },
    ];
    const v2 = {
      id: 'h',
      name: 'Home Gym',
      gear: [
        { gear: builtinId('kettlebell'), count: 1, load: { kind: 'fixed', items: kgs(16) } },
        // Nur gespeichert, wenn geändert: eingebaute Einträge ohne Katalogzeile.
        { gear: 'eq-rower', count: 2, load: { kind: 'none' } },
        { gear: 'eq-plates', count: 1, load: { kind: 'fixed', items: kgs(20) } },
        { gear: 'd1', count: 1, load: { kind: 'none' } },
        { gear: 'gibt-es-nicht', count: 1, load: { kind: 'none' } },
        // Alte Gewichtsart passt nicht mehr zum Katalog: leer statt falsch.
        { gear: 'eq-dumbbell', count: 1, load: { kind: 'stack', base: 3 } },
      ],
      rules: [
        [builtinId('kettlebell'), 'eq-rower', 'gibt-es-nicht'],
        ['eq-rower', 'eq-plates'],
      ],
      v: 2,
    };
    const [loc] = migratePlaces([v2, { kaputt: true }], defs, newId);
    expect(loc?.sets).toEqual([{ id: 'n1', name: '50 mm', items: kgs(20) }]);
    expect(loc?.gear.map((g) => g.id)).toEqual([builtinId('kettlebell'), 'eq-rower', 'd1', 'eq-dumbbell']);
    expect(loc?.gear[0]).toMatchObject({ rounding: 'up', icon: 'kettlebell', load: { kind: 'fixed', items: kgs(16) } });
    expect(loc?.gear[1]).toMatchObject({ builtin: 'rower', count: 2 });
    expect(loc?.gear[2]).toMatchObject({ name: 'Rig', also: ['pullupBar'] });
    expect(loc?.gear[3]?.load).toEqual({ kind: 'fixed', items: [] });
    expect(loc?.rules).toEqual([[builtinId('kettlebell'), 'eq-rower']]);
    expect(LocationSchema.safeParse(loc).success).toBe(true);
  });
});
