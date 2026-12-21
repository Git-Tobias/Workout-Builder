import { describe, expect, it } from 'vitest';
import { builtinGear, newPlace, ownGear, ownKindsIn, renameOwnEverywhere, withGear } from '../../src/core/equipment/catalog';
import { loadsOf, roundAt } from '../../src/core/equipment/loads';
import {
  enough,
  feasibleAt,
  fits,
  gapsAt,
  gearFor,
  hasGear,
  kindIcon,
  type Location,
  missingKinds,
} from '../../src/core/equipment/location';
import { type Exercise, ownKind, sameKind, standardFor } from '../../src/core/library/exercise';
import { START_EXERCISES } from '../../src/core/library/start-exercises';
import { gapsOf } from '../../src/core/workout/edit';
import { describeWorkouts } from '../../src/core/workout/find';

const ex = (name: string) => START_EXERCISES.find((e) => e.name === name) as Exercise;
const doubleKb = ex('Double KB Swing');
const kbSwing = ex('KB Swing');

/** Kettlebells mit den angegebenen Gewichten und Stückzahlen. */
function kbs(items: { kg: number; count: number }[], id = 'eq-kettlebell'): Location {
  const g = builtinGear('kettlebell');
  return withGear(newPlace('a', 'Home Gym'), { ...g, id, load: { kind: 'fixed', items } });
}

describe('Anzahl gleichzeitig zählt (E-166)', () => {
  it('Einzeln: ein Gewicht in genug Stück; ohne eingetragene Gewichte genug', () => {
    const pair = kbs([{ kg: 16, count: 2 }]);
    const single = kbs([
      { kg: 16, count: 1 },
      { kg: 24, count: 1 },
    ]);
    expect(hasGear(pair, doubleKb)).toBe(true);
    expect(hasGear(single, doubleKb)).toBe(false);
    expect(hasGear(single, kbSwing)).toBe(true);
    expect(hasGear(kbs([]), doubleKb)).toBe(true);
    expect(missingKinds(single, doubleKb)).toEqual([{ kind: 'kettlebell', count: 2 }]);
    expect(feasibleAt([doubleKb], single)).toBe(false);
    expect(feasibleAt([doubleKb], pair)).toBe(true);
  });

  it('Keine Gewichte und Scheiben: Anzahl Stück', () => {
    const box = builtinGear('box');
    expect(enough(box, 1)).toBe(true);
    expect(enough(box, 2)).toBe(false);
    expect(enough({ ...box, count: 2 }, 2)).toBe(true);
    const db = { ...builtinGear('dumbbell'), load: { kind: 'plates' as const, base: 2, own: [{ kg: 5, count: 4 }] } };
    expect(enough(db, 2)).toBe(false);
    expect(enough({ ...db, count: 2 }, 2)).toBe(true);
    expect(enough(builtinGear('band'), 3)).toBe(true);
  });

  it('Scheiben teilen sich auf die Stücke auf', () => {
    const db = { ...builtinGear('dumbbell'), count: 2, load: { kind: 'plates' as const, base: 2, own: [{ kg: 5, count: 4 }] } };
    const loc = withGear(newPlace('a', 'A'), db);
    expect(loadsOf(db, loc, 1)).toEqual([2, 12, 22]);
    expect(loadsOf(db, loc, 2)).toEqual([2, 12]);
  });

  it('die Automatik nimmt zuerst Equipment, von dem es genug gibt', () => {
    const one = { ...builtinGear('kettlebell'), load: { kind: 'fixed' as const, items: [{ kg: 16, count: 1 }] } };
    const two = {
      ...ownGear('g2', 'Competition KB', 'kettlebell', ['kettlebell'], 'fixed'),
      load: { kind: 'fixed' as const, items: [{ kg: 16, count: 2 }] },
    };
    const loc = withGear(withGear(newPlace('a', 'A'), one), two);
    expect(gearFor(loc, doubleKb)?.id).toBe('g2');
    expect(gearFor(loc, kbSwing)?.id).toBe(one.id);
  });
});

describe('Gründe, warum ein Workout am Ort nicht geht (E-166)', () => {
  it('nennt Fehlendes und verletzte Bedingungen', () => {
    const row = ex('Row');
    const bike = ex('Airbike');
    const base = withGear(withGear(newPlace('a', 'A'), builtinGear('rower')), builtinGear('airbike'));
    const loc = { ...base, rules: [['eq-rower', 'eq-airbike']] };
    expect(gapsAt([row, bike, ex('Deadlift')], loc)).toEqual({
      missing: [{ kind: 'barbell', count: 1 }],
      rules: [['eq-rower', 'eq-airbike']],
    });
    expect(gapsAt([row], loc)).toEqual({ missing: [], rules: [] });
  });
});

describe('Eigene Namen ohne Groß- und Kleinschreibung (E-166)', () => {
  it('„sled“ ist dasselbe Gerät wie „Sled“', () => {
    expect(sameKind(ownKind('Sled'), ownKind('sled '))).toBe(true);
    expect(sameKind(ownKind('Sled'), ownKind('Prowler'))).toBe(false);
    expect(sameKind('kettlebell', 'kettlebell')).toBe(true);
    const g = ownGear('g1', 'sled', 'generic', [], 'none');
    expect(fits(g, ownKind('Sled'))).toBe(true);
    const other = ownGear('g2', 'Schlitten', 'generic', [ownKind('SLED')], 'none');
    expect(fits(other, ownKind('Sled'))).toBe(true);
    const a = withGear(newPlace('a', 'A'), ownGear('g3', 'Sled', 'generic', [], 'none'));
    const b = withGear(newPlace('b', 'B'), g);
    expect(ownKindsIn([a, b])).toEqual([ownKind('Sled')]);
  });
});

describe('Standard-Equipment für den Startbestand (E-166)', () => {
  it('Bench, Squat Rack, Sled und Slam Ball gehören zu ihren Übungen', () => {
    expect(ex('Bench Press').second).toBe('bench');
    expect(ex('DB Bench Press').second).toBe('bench');
    expect(ex('Back Squat').second).toBe('rack');
    expect(ex('Bulgarian Split Squat').equipment).toBe('bench');
    expect(ex('Med Ball Slam').equipment).toBe('slamBall');
    expect(ex('Sled Push').equipment).toBe('sled');
    expect(ex('Sled Pull').equipment).toBe('sled');
  });
});

describe('Codex-Befunde PR 121', () => {
  it('B-075: vorhandenes eigenes Equipment „Sled“ ohne „Nutzbar als“ dient Sled Push', () => {
    const g = ownGear('g1', 'Sled', 'generic', [], 'stack');
    expect(g.also).toBeUndefined();
    expect(fits(g, 'sled')).toBe(true);
    expect(hasGear(withGear(newPlace('a', 'A'), g), ex('Sled Push'))).toBe(true);
    expect(standardFor(' slam ball ')).toBe('slamBall');
    expect(standardFor('Schlitten')).toBeUndefined();
  });

  it('B-076: Umbenennen auf einen Standardnamen braucht keinen zweiten Speicherschritt', () => {
    const loc = withGear(newPlace('a', 'A'), ownGear('g1', 'Schlitten', 'generic', [], 'stack'));
    const out = renameOwnEverywhere([loc], [], 'a', 'g1', 'Sled').locations[0];
    const g = out?.gear[0];
    if (!g) throw new Error('leer');
    expect(fits(g, 'sled')).toBe(true);
  });
});

describe('Codex-Befunde PR 121, zweite Runde', () => {
  it('B-077: die Anzahl des Eintrags (Double aus „Als Text“) zählt vor dem Steckbrief', () => {
    const one = kbs([{ kg: 16, count: 1 }]);
    const entry = {
      id: 'e1',
      name: 'KB Swing',
      exerciseId: kbSwing.id,
      measure: 'reps' as const,
      dose: { mode: 'fixed' as const, value: 10 },
      load: { kg: 16, count: 2 },
    };
    const w = { id: 'w', name: 'W', modules: [{ id: 'm', format: { kind: 'amrap' as const, durationSec: 600 }, entries: [entry] }] };
    const lib = new Map([[kbSwing.id, kbSwing]]);
    expect(gapsOf(w as never, lib, one).missing).toEqual([{ kind: 'kettlebell', count: 2 }]);
    const [item] = describeWorkouts([{ workout: w as never, source: 'own' }], [kbSwing]);
    expect(item && feasibleAt(item.needs, one)).toBe(false);
  });
});

describe('Codex-Befunde PR 121, dritte Runde', () => {
  it('B-079: eine Übung mit eigenem Bedarf „Sled“ nimmt Standard-Sled', () => {
    expect(fits(builtinGear('sled'), ownKind('Sled'))).toBe(true);
    expect(fits(builtinGear('sled'), ownKind('Prowler'))).toBe(false);
    expect(sameKind(ownKind('slam ball'), 'slamBall')).toBe(true);
    const own = { ...ex('Sled Push'), id: 'mine', equipment: ownKind('Sled') };
    expect(hasGear(withGear(newPlace('a', 'A'), builtinGear('sled')), own)).toBe(true);
  });
});

describe('Codex-Befunde PR 121, vierte Runde', () => {
  it('B-080: Umbenennen eigenen Equipments „Sled“ lässt Standard-Verweise stehen', () => {
    const loc = withGear(newPlace('a', 'A'), ownGear('g1', 'Sled', 'generic', [], 'stack'));
    const sledPush = ex('Sled Push');
    const mine = { ...sledPush, id: 'mine', equipment: ownKind('Sled') };
    const out = renameOwnEverywhere([loc], [sledPush, mine], 'a', 'g1', 'Prowler');
    expect(out.exercises.map((e) => [e.id, e.equipment])).toEqual([['mine', ownKind('Prowler')]]);
  });

  it('B-081: die Anzahl des Eintrags wählt auch das Equipment für Rundung und Beschriftung', () => {
    const one = { ...builtinGear('kettlebell'), load: { kind: 'fixed' as const, items: [{ kg: 16, count: 1 }] } };
    const pair = {
      ...ownGear('g2', 'Competition KB', 'kettlebell', ['kettlebell'], 'fixed'),
      load: { kind: 'fixed' as const, items: [{ kg: 24, count: 2 }] },
    };
    const loc = withGear(withGear(newPlace('a', 'A'), one), pair);
    expect(gearFor(loc, kbSwing)?.id).toBe(one.id);
    expect(gearFor(loc, kbSwing, 2)?.id).toBe('g2');
    expect(roundAt(loc, kbSwing, 2, 20)).toBe(24);
  });
});

describe('Equipment am Ort (E-168)', () => {
  it('Symbol des gebrauchten Geräts: Standard-Equipment eigenes, sonst allgemein', () => {
    expect(kindIcon('box')).toBe('box');
    expect(kindIcon(ownKind('Schlitten'))).toBe('generic');
  });
});
