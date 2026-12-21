import { describe, expect, it } from 'vitest';
import {
  builtinGear,
  newPlace,
  ownGear,
  ownKindElsewhere,
  ownKindsIn,
  renameKindAt,
  renameKindIn,
  renameOwnEverywhere,
  withGear,
  withOwnWeights,
} from '../../src/core/equipment/catalog';
import { feasibleAt, hasGear, missingKinds } from '../../src/core/equipment/location';
import { type Exercise, ExerciseSchema, hasWeights, loadKindOf, ownKind } from '../../src/core/library/exercise';
import { START_EXERCISES } from '../../src/core/library/start-exercises';

const sledPush: Exercise = {
  id: 'sled-push',
  name: 'Sled Push',
  secondary: [],
  tempi: ['meters'],
  equipment: ownKind('Sled'),
  equipmentCount: 1,
  unilateral: false,
  tempo: {},
  mine: false,
  source: 'own',
  v: 1,
};
const sled = ownGear('g1', 'Sled', 'generic', [], 'stack');
const bare = ownGear('g2', 'Sled', 'generic', [], 'none');
const schlitten = ownGear('g3', 'Schlitten', 'generic', [ownKind('Sled')], 'none');

describe('Eigenes Equipment als Gerät einer Übung (E-165)', () => {
  it('am Ort zählt eigenes Equipment mit diesem Namen oder „Nutzbar als“ ihn', () => {
    expect(hasGear(withGear(newPlace('a', 'Home Gym'), sled), sledPush)).toBe(true);
    expect(hasGear(withGear(newPlace('b', 'Box'), schlitten), sledPush)).toBe(true);
    const empty = newPlace('c', 'Park');
    expect(hasGear(empty, sledPush)).toBe(false);
    expect(missingKinds(empty, sledPush)).toEqual([{ kind: ownKind('Sled'), count: 1 }]);
  });

  it('Gewichte folgen dem Schalter „Mit Gewichten“ des Equipments', () => {
    const withW = withOwnWeights([sledPush], [withGear(newPlace('a', 'A'), sled)]);
    expect(hasWeights(withW[0] as Exercise)).toBe(true);
    const without = withOwnWeights([sledPush], [withGear(newPlace('a', 'A'), bare)]);
    expect(loadKindOf(without[0] as Exercise)).toBe('body');
    const kb = START_EXERCISES.find((e) => e.equipment === 'kettlebell') as Exercise;
    expect(withOwnWeights([kb], [])[0]).toBe(kb);
  });

  it('jeder Name einmal; Umbenennen nimmt „Nutzbar als“ und Übungen mit', () => {
    const a = withGear(withGear(newPlace('a', 'A'), sled), builtinGear('kettlebell'));
    const b = withGear(newPlace('b', 'B'), schlitten);
    expect(ownKindsIn([a, b])).toEqual([ownKind('Schlitten'), ownKind('Sled')]);
    expect(ownKindElsewhere([a, b], ownKind('Sled'), 'a', 'g1')).toBe(false);
    expect(ownKindElsewhere([a, withGear(b, { ...bare, id: 'g4' })], ownKind('Sled'), 'a', 'g1')).toBe(true);
    expect(renameKindAt(b, ownKind('Sled'), ownKind('Prowler')).gear[0]?.also).toEqual([ownKind('Prowler')]);
    expect(renameKindAt(a, ownKind('Sled'), ownKind('Prowler'))).toBe(a);
    expect(renameKindIn(sledPush, ownKind('Sled'), ownKind('Prowler'))?.equipment).toBe(ownKind('Prowler'));
    expect(renameKindIn(sledPush, ownKind('Other'), ownKind('Prowler'))).toBeUndefined();
  });

  it('Schema: Standard-Art oder eigener Name bis 40 Zeichen', () => {
    expect(ExerciseSchema.safeParse(sledPush).success).toBe(true);
    expect(ExerciseSchema.safeParse({ ...sledPush, equipment: 'own:' }).success).toBe(false);
    expect(ExerciseSchema.safeParse({ ...sledPush, equipment: 'trapBar' }).success).toBe(false);
    expect(ExerciseSchema.safeParse({ ...sledPush, second: 'box' }).success).toBe(true);
  });
});

describe('Weiteres Equipment je Übung (E-165)', () => {
  const stepUp = START_EXERCISES.find((e) => e.name === 'DB Step-up') as Exercise;

  it('fehlt die Box, ist die Übung am Ort nicht machbar und „Am Ort fehlt“ nennt sie', () => {
    const db = withGear(newPlace('a', 'A'), builtinGear('dumbbell'));
    expect(stepUp.second).toBe('box');
    expect(hasGear(db, stepUp)).toBe(false);
    expect(missingKinds(db, stepUp)).toEqual([{ kind: 'box', count: 1 }]);
    expect(feasibleAt([stepUp], db)).toBe(false);
    const both = withGear(db, builtinGear('box'));
    expect(hasGear(both, stepUp)).toBe(true);
    expect(feasibleAt([stepUp], both)).toBe(true);
  });
});

describe('Codex-Befunde PR 120', () => {
  it('B-073: gewichtetes Equipment, das „Nutzbar als“ den Namen hat, gibt der Übung Gewichte', () => {
    const prowler = ownGear('g5', 'Prowler', 'generic', [ownKind('Sled')], 'stack');
    const [e] = withOwnWeights([sledPush], [withGear(newPlace('a', 'A'), prowler)]);
    expect(hasWeights(e as Exercise)).toBe(true);
  });

  it('B-074: Umbenennen ändert Equipment, „Nutzbar als“ und Übungen in einem Schritt', () => {
    const a = withGear(newPlace('a', 'A'), sled);
    const b = withGear(newPlace('b', 'B'), schlitten);
    const out = renameOwnEverywhere([a, b], [sledPush], 'a', 'g1', 'Prowler');
    expect(out.locations.map((l) => l.id).sort()).toEqual(['a', 'b']);
    expect(out.locations.find((l) => l.id === 'a')?.gear[0]?.name).toBe('Prowler');
    expect(out.locations.find((l) => l.id === 'b')?.gear[0]?.also).toEqual([ownKind('Prowler')]);
    expect(out.exercises.map((e) => e.equipment)).toEqual([ownKind('Prowler')]);
    // Trägt noch anderes Equipment den alten Namen, bleiben Verweise.
    const twice = renameOwnEverywhere([a, withGear(b, { ...bare, id: 'g4' })], [sledPush], 'a', 'g1', 'Prowler');
    expect(twice.locations.map((l) => l.id)).toEqual(['a']);
    expect(twice.exercises).toEqual([]);
  });
});
