import { describe, expect, it } from 'vitest';
import { CATALOG_WORKOUTS } from '../../src/app/catalog';
import { START_EXERCISES } from '../../src/core/library/start-exercises';
import { withLibrary } from '../../src/core/workout/edit';
import { equipLabelAt } from '../../src/i18n/de';

describe('Beispiele', () => {
  it('Körpergewichtsübungen ohne Bereich bleiben nur BW, auch mit Gesamtlast im Steckbrief (E-189)', () => {
    const own = START_EXERCISES.map((e) => (e.extras ? { ...e, bwTotals: { heavy: 100, moderate: 95, light: 90, volume: 85 } } : e));
    const loads = (id: string) => {
      const w = CATALOG_WORKOUTS.find((x) => x.id === id);
      if (!w) throw new Error(`${id} fehlt`);
      const entries = withLibrary(w, own, undefined, equipLabelAt, 80).modules.flatMap((m) => m.entries);
      return entries.filter((e) => e.name === 'Pull-up').map((e) => e.load);
    };
    expect(loads('sample-21-15-9-finisher')).toEqual([undefined]);
    expect(loads('std-cindy')).toEqual([undefined]);
  });
});
