import { describe, expect, it } from 'vitest';
import { builtinGear, newPlace, ownGear, withGear } from '../../src/core/equipment/catalog';
import { type Exercise, ownKind } from '../../src/core/library/exercise';
import { START_EXERCISES } from '../../src/core/library/start-exercises';
import { equipLabelAt, exerciseEquipLabel, kindLabel } from '../../src/i18n/de';

describe('Beschriftung mit eigenem und weiterem Equipment (E-165)', () => {
  const stepUp = START_EXERCISES.find((e) => e.name === 'DB Step-up') as Exercise;

  it('Liste und Ort: Gerät + weiteres Equipment, eigenes unter seinem Namen', () => {
    expect(kindLabel(ownKind('Sled'))).toBe('Sled');
    expect(exerciseEquipLabel(stepUp)).toBe('2 × Dumbbell + Plyo Box');
    const loc = withGear(withGear(newPlace('a', 'A'), builtinGear('dumbbell')), {
      ...ownGear('b', 'Holzkiste', 'generic', ['box'], 'none'),
    });
    expect(equipLabelAt(stepUp, loc)).toBe('2 × Dumbbell + Holzkiste');
    expect(equipLabelAt({ ...stepUp, equipment: ownKind('Sled'), equipmentCount: 1 }, newPlace('p', 'Park'))).toBe('Sled + Plyo Box');
  });

  it('nur weiteres Equipment: Körpergewicht steht davor (E-245)', () => {
    const { equipment: _, ...hop } = { ...stepUp, equipmentCount: 1, second: 'barbell' as const };
    expect(exerciseEquipLabel(hop)).toBe('Körpergewicht + Barbell');
  });
});
