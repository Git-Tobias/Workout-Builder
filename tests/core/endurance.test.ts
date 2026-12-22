// E-173: Ausdauer (Ergometer, Running) hat keine Seiten; E-174: sonst keine Ausnahmen je Übung oder Equipment.
import { describe, expect, it } from 'vitest';
import { iconOf, newPlace, ownGear, withGear } from '../../src/core/equipment/catalog';
import { finish } from '../../src/core/library/edit';
import {
  EQUIPMENT,
  type Exercise,
  hasRanges,
  hasWeights,
  isCountable,
  isEndurance,
  isUnilateral,
  type LoadKind,
  loadKindOf,
  ownKind,
  PATTERNS,
} from '../../src/core/library/exercise';
import { START_EXERCISES } from '../../src/core/library/start-exercises';
import { tempoAt } from '../../src/core/rules/tempo';
import { withTotal } from '../../src/core/workout/body';
import { entryFrom, entryLoad, newModule } from '../../src/core/workout/edit';
import { parseWorkoutText } from '../../src/core/workout/text';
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

describe('Keine Ausnahmen (E-174)', () => {
  const byId = (id: string) => {
    const e = START_EXERCISES.find((x) => x.id === id);
    if (!e) throw new Error(`${id} fehlt`);
    return e;
  };
  const run = byId('run');
  it('jede Startübung mit Körpergewicht hat Zusatz und damit Bereiche, Ergometer nie', () => {
    const of = (k: LoadKind) => START_EXERCISES.filter((e) => loadKindOf(e) === k);
    expect(
      of('body')
        .filter((e) => !hasRanges(e))
        .map((e) => e.name),
    ).toEqual([]);
    expect(
      of('none')
        .filter((e) => hasRanges(e) || e.extras)
        .map((e) => e.name),
    ).toEqual([]);
  });
  it('Laufen: Standard ist das Körpergewicht, Bereiche sind schwerere Westen, das Tempo folgt dem Bereich', () => {
    const own = { ...run, bwTotals: { heavy: 100 } };
    expect(entryFrom(own, 'e', newModule('m'), undefined, () => undefined, 80).load).toBeUndefined();
    expect(entryLoad(own, 'Heavy', undefined, 80)).toEqual({ range: 'Heavy', kind: 'added', kg: 20, total: 100 });
    expect(entryLoad(own, 'Light', undefined, 80)).toEqual({ range: 'Light', kind: 'bodyweight' });
    expect(tempoAt(own, 'meters', 'heavy')).toBeLessThan(tempoAt(own, 'meters'));
  });
  it('Zusatz folgt auch beim Laufen dem Körpergewicht', () => {
    const vest = { kind: 'added', kg: 10, via: 'vest' } as const;
    expect(withTotal(run, vest, 80)).toEqual({ ...vest, total: 90 });
  });
  it('kein automatischer Bereich, wenn der Eintrag Meter oder Zeit zählt; mit Wdh und bei Gewichten schon', () => {
    const crawl = { ...byId('bear-crawl'), bwTotals: { moderate: 90 } };
    expect(entryFrom(crawl, 'e', newModule('m'), undefined, () => undefined, 80).load).toBeUndefined();
    const push = { ...byId('push-up'), bwTotals: { moderate: 62 } };
    expect(entryFrom(push, 'e', newModule('m'), undefined, () => undefined, 80).load?.range).toBe('Moderate');
    expect(entryFrom(byId('farmer-carry'), 'e', newModule('m'), undefined, () => undefined).load?.range).toBe('Moderate');
    const text = (t: string, exercises = [crawl]) =>
      parseWorkoutText(t, { exercises, equipLabel: () => undefined, newId: () => 'i', bodyweight: 80 }).modules[0]?.entries[0]?.load;
    expect(text('- 50 m Bear Crawl')).toBeUndefined();
    expect(text('- 50 m Bear Crawl w/ +10kg Weight Vest')).toEqual({ kind: 'added', kg: 10, via: 'vest', total: 90 });
  });
  it('Anzahl gleichzeitig nur mit Gewichten; eigenes Equipment kann welche haben', () => {
    const kinds = EQUIPMENT.filter((equipment) => isCountable({ equipment }));
    expect(kinds).toEqual(EQUIPMENT.filter((equipment) => hasWeights({ equipment })));
    expect([isCountable({}), isCountable({ equipment: ownKind('Schlitten') }), isCountable({ equipment: ownKind('rower') })]).toEqual([
      false,
      true,
      false,
    ]);
    expect(finish({ ...base, equipment: 'box' }).equipmentCount).toBe(1);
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
