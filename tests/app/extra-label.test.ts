import { describe, expect, it } from 'vitest';
import { builtinGear, newPlace, withGear } from '../../src/core/equipment/catalog';
import type { Exercise } from '../../src/core/library/exercise';
import type { Entry } from '../../src/core/timer/model';
import { newModule, newWorkout } from '../../src/core/workout/edit';
import { StoredWorkoutSchema } from '../../src/core/workout/schema';
import { equipLabelAt } from '../../src/i18n/de';

// B-057: Beschriftung mit mehreren langen Bandnamen muss sich speichern lassen.
describe('Zusatz-Beschriftung (E-156, B-057)', () => {
  const long = (c: string) => `${c} ${'x'.repeat(38)}`.slice(0, 40);
  const loc = withGear(withGear(newPlace('l', 'Home Gym'), builtinGear('pullupBar')), {
    ...builtinGear('band'),
    load: {
      kind: 'bands',
      items: [
        { kg: 10, count: 1, color: 'yellow', name: long('A') },
        { kg: 20, count: 1, color: 'red', name: long('B') },
        { kg: 40, count: 1, color: 'black', name: long('C') },
      ],
    },
  });
  const pullUp = {
    id: 'pull-up',
    name: 'Pull-up',
    equipment: 'pullupBar',
    equipmentCount: 1,
    withWeights: false,
    extras: ['dipBelt', 'vest', 'band'],
  } as Exercise;

  it('Bandnamen stehen im Gerät; lange Kombinationen bleiben speicherbar', () => {
    expect(equipLabelAt(pullUp, loc, { kind: 'assist', kg: 10 })).toBe(`Pull-up Bar + ${long('A')}`);
    const label = equipLabelAt(pullUp, loc, { kind: 'assist', kg: 70 }) ?? '';
    const entry: Entry = {
      id: 'e',
      name: 'Pull-up',
      measure: 'reps',
      dose: { mode: 'fixed', value: 5 },
      equipment: label,
      load: { kind: 'assist', kg: 70 },
    };
    const w = { ...newWorkout('w', 'Test', 1), modules: [{ ...newModule('m'), entries: [entry] }] };
    expect(label).toContain(long('C'));
    expect(StoredWorkoutSchema.safeParse(w).success).toBe(true);
  });
});
