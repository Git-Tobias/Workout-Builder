import { describe, expect, it } from 'vitest';
import { EQUIPMENT_GROUPS } from '../../src/app/gear-kinds';
import { EQUIPMENT } from '../../src/core/library/exercise';

describe('Nutzbar als in Gruppen (E-164)', () => {
  it('jede Übungsart steht in genau einer Gruppe', () => {
    const all = EQUIPMENT_GROUPS.flatMap((g) => [...g.items]);
    expect([...all].sort()).toEqual([...EQUIPMENT].sort());
  });
});
