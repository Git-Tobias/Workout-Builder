// E-173: Ausdauer (Ergometer, Running) hat keine Seiten und keine Anzahl; Symbole je Equipment.
import { describe, expect, it } from 'vitest';
import { iconOf, newPlace, ownGear, withGear } from '../../src/core/equipment/catalog';
import { finish } from '../../src/core/library/edit';
import { EQUIPMENT, type Exercise, isEndurance, isUnilateral, ownKind, PATTERNS } from '../../src/core/library/exercise';
import { START_EXERCISES } from '../../src/core/library/start-exercises';
import { PATTERN_EXAMPLES } from '../../src/i18n/de';

const base: Exercise = {
  id: 'x',
  name: 'X',
  secondary: [],
  tempi: ['reps'],
  equipmentCount: 2,
  unilateral: true,
  sides: 'alternating',
  tempo: {},
  source: 'own',
  v: 1,
};

describe('Ausdauer (E-173)', () => {
  it('sind genau Ergometer und Running, nicht Sled, Körpergewicht oder eigenes Equipment', () => {
    expect(EQUIPMENT.filter((equipment) => isEndurance({ equipment }))).toEqual(['rower', 'airbike', 'skiErg', 'bikeErg', 'run']);
    expect(isEndurance({})).toBe(false);
    expect(isEndurance({ equipment: ownKind('Laufrad') })).toBe(false);
  });
  it('Speichern setzt beidseitig und ein Stück', () => {
    const saved = finish({ ...base, equipment: 'rower' });
    expect(saved).toMatchObject({ unilateral: false, equipmentCount: 1 });
    expect(saved).not.toHaveProperty('sides');
    expect(finish({ ...base, equipment: 'dumbbell' })).toMatchObject({ unilateral: true, equipmentCount: 2, sides: 'alternating' });
  });
  it('gespeichertes „Einseitig“ gilt bei Ausdauer nicht', () => {
    expect(isUnilateral({ ...base, equipment: 'run' })).toBe(false);
    expect(isUnilateral({ ...base, equipment: 'kettlebell' })).toBe(true);
  });
});

describe('Symbol je Equipment (E-173)', () => {
  it('jedes Standard-Equipment hat ein eigenes, auch Running (B-085)', () => {
    expect(EQUIPMENT.filter((k) => iconOf([], k) === 'generic')).toEqual([]);
  });
  it('eigenes zeigt das am Ort gewählte, sonst das allgemeine', () => {
    const place = withGear(newPlace('p', 'Home Gym'), ownGear('g', 'Schlitten', 'sled', [], 'none'));
    expect(iconOf([place], ownKind('schlitten'))).toBe('sled');
    expect(iconOf([place], ownKind('Prowler'))).toBe('generic');
  });
});

it('Beispiele im Blatt „Hauptmuster“ sind Startübungen mit genau diesem Muster', () => {
  for (const p of PATTERNS)
    for (const name of PATTERN_EXAMPLES[p]) expect([name, START_EXERCISES.find((e) => e.name === name)?.primary]).toEqual([name, p]);
});
