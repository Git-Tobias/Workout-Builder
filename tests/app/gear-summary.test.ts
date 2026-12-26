import { describe, expect, it } from 'vitest';
import { builtinGear, newSet } from '../../src/core/equipment/catalog';
import type { Gear, Location } from '../../src/core/equipment/location';
import { placeGearSummary } from '../../src/i18n/de';

// „vorhanden“-Zeile am Ort (docs/spezifikation/profil.md „Ein Ort“).
const loc: Location = { id: 'l', name: 'Halle', sets: [newSet('s', '50 mm')], gear: [], rules: [], v: 3 };
const plates = (gear: Gear, base: number): Gear => ({ ...gear, load: { kind: 'plates', base } });

describe('Equipment am Ort in einer Zeile', () => {
  it('Leergewicht plus Scheiben; ohne Leergewicht nur die Scheiben', () => {
    expect(placeGearSummary(plates(builtinGear('barbell'), 20), loc)).toBe('20 kg + 50 mm');
    expect(placeGearSummary(plates(builtinGear('sled'), 0), loc)).toBe('50 mm');
    expect(placeGearSummary(plates(builtinGear('dipBelt'), 0), { ...loc, sets: [] })).toBe('keine Scheiben');
  });
});
