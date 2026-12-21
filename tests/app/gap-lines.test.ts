import { describe, expect, it } from 'vitest';
import { builtinGear, newPlace, withGear } from '../../src/core/equipment/catalog';
import { gapLines } from '../../src/i18n/de';

describe('Gründe am Ort (E-166)', () => {
  it('B-082: dieselbe Bedingung zweimal ergibt eine Zeile', () => {
    const rower = builtinGear('rower');
    const bike = builtinGear('airbike');
    const loc = withGear(withGear(newPlace('a', 'A'), rower), bike);
    const rule = [rower.id, bike.id];
    expect(gapLines({ missing: [], rules: [rule, rule] }, loc)).toHaveLength(1);
  });
});
