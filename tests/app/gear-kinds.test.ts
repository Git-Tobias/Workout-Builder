import { describe, expect, it } from 'vitest';
import { BUILTIN_GROUPS, EQUIPMENT_GROUPS, KINDS } from '../../src/app/gear-kinds';
import { BUILTIN } from '../../src/core/equipment/location';
import { EQUIPMENT } from '../../src/core/library/exercise';

describe('Equipment in Gruppen (E-164, E-166)', () => {
  it('jedes Equipment, das Übungen brauchen, steht in genau einer Gruppe', () => {
    const all = EQUIPMENT_GROUPS.flatMap((g) => [...g.items]);
    expect([...all].sort()).toEqual([...EQUIPMENT].sort());
  });

  it('jedes Standard-Equipment steht bei der Auswahl in genau einer Gruppe, Zusatz zuletzt', () => {
    const all = BUILTIN_GROUPS.flatMap((g) => [...g.items]);
    expect([...all].sort()).toEqual([...BUILTIN].sort());
    expect(BUILTIN_GROUPS.at(-1)?.id).toBe('extra');
  });

  it('die Wahl „Gewichte“ beginnt mit „Keine“, die keine Erklärung braucht', () => {
    expect(KINDS.map((k) => k.name)).toEqual(['Keine', 'Einzeln', 'Scheiben je Seite', 'Scheiben an einer Stelle', 'Bänder']);
    expect(KINDS[0]?.sub).toBeUndefined();
  });
});
