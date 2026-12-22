// E-173: Ausdauer (Ergometer, Running) hat keine Seiten und keine Anzahl; Symbole je Equipment.
import { describe, expect, it } from 'vitest';
import { iconOf, newPlace, ownGear, withGear } from '../../src/core/equipment/catalog';
import { finish } from '../../src/core/library/edit';
import { EQUIPMENT, type Exercise, hasRanges, isEndurance, isUnilateral, ownKind, PATTERNS } from '../../src/core/library/exercise';
import { START_EXERCISES } from '../../src/core/library/start-exercises';
import { tempoAt } from '../../src/core/rules/tempo';
import { withTotal } from '../../src/core/workout/body';
import { atPlace, entryFrom, newModule } from '../../src/core/workout/edit';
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
    // Eigener Name wie Standard-Equipment ist dieses (B-087).
    expect(isEndurance({ equipment: ownKind('rower') })).toBe(true);
    expect(iconOf([], ownKind('rower'))).toBe('rower');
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

describe('Laufen mit Weste (E-173)', () => {
  const run = START_EXERCISES.find((e) => e.id === 'run');
  const pullUp = START_EXERCISES.find((e) => e.id === 'pull-up');
  if (!run || !pullUp) throw new Error('Startübung fehlt');
  const vest = { kind: 'added', kg: 9, via: 'vest' } as const;
  it('hat Zusatz, aber keine Bereiche; auch alte Gesamtlasten geben neuen Einträgen keinen', () => {
    expect(run.extras).toContain('vest');
    expect([hasRanges(run), hasRanges(pullUp)]).toEqual([false, true]);
    const m = newModule('m', 'Buy-in');
    expect(entryFrom({ ...run, bwTotals: { light: 90 } }, 'e', m, undefined, () => undefined, 80).load).toBeUndefined();
  });
  it('die Weste wiegt immer gleich viel, bei Pull-ups folgt der Zusatz dem Körpergewicht', () => {
    expect(withTotal(run, vest, 80)).toEqual(vest);
    expect(withTotal(pullUp, vest, 80)).toEqual({ ...vest, total: 89 });
    // Auch ein früher gespeicherter Eintrag mit Gesamtlast.
    const entry = {
      id: 'e',
      exerciseId: 'run',
      name: 'Run',
      measure: 'meters' as const,
      dose: { mode: 'fixed' as const, value: 400 },
      load: { ...vest, total: 89 },
    };
    const w = { id: 'w', name: 'W', modules: [{ ...newModule('m', 'Buy-in'), entries: [entry] }] };
    expect(atPlace(w, new Map([['run', run]]), undefined, () => undefined, 75).modules[0]?.entries[0]?.load?.kg).toBe(9);
  });
});

describe('Früher gespeicherter Bereich bei Laufen (B-088)', () => {
  const run = START_EXERCISES.find((e) => e.id === 'run');
  if (!run) throw new Error('Run fehlt');
  it('ändert das Tempo nicht und fällt im Briefing weg', () => {
    const own = { ...run, tempoByRange: { meters: { heavy: 20 } } };
    expect(tempoAt(own, 'meters', 'heavy')).toBe(tempoAt(own, 'meters'));
    const entry = {
      id: 'e',
      exerciseId: 'run',
      name: 'Run',
      measure: 'meters' as const,
      dose: { mode: 'fixed' as const, value: 400 },
      load: { range: 'Heavy' as const, kind: 'added' as const, kg: 9 },
    };
    const w = { id: 'w', name: 'W', modules: [{ ...newModule('m'), entries: [entry] }] };
    expect(atPlace(w, new Map([['run', run]]), undefined, () => undefined).modules[0]?.entries[0]?.load).toEqual({ kind: 'added', kg: 9 });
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
