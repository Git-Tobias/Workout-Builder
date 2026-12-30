import 'fake-indexeddb/auto';
import { expect, it } from 'vitest';
import { loadGoals, renameWeeks, saveGoals, WorkoutDb } from '../../src/adapters/db';
import { emptyGoals } from '../../src/core/calendar/goals';

let n = 0;
const fresh = () => new WorkoutDb(`goals-${++n}`);

it('Wochen benennen ändert nur Namen; die alten zurückgegeben, stellen alles wieder her (E-310)', async () => {
  const db = fresh();
  const before = [
    { ...emptyGoals('2026-12-21'), atp: 'Alt', units: 4, patterns: { pull: { units: 2 } } },
    { ...emptyGoals('2026-12-28'), minutes: 90 },
  ];
  await saveGoals(db, before);
  const old = await renameWeeks(
    db,
    new Map([
      ['2026-12-21', 'Base 3 · W1 · Build'],
      ['2026-12-28', 'Base 3 · W2 · Build'],
      ['2027-01-04', 'Base 3 · W3 · Deload'],
    ]),
  );
  expect(await loadGoals(db)).toEqual([
    { ...before[0], atp: 'Base 3 · W1 · Build' },
    { ...before[1], atp: 'Base 3 · W2 · Build' },
    { ...emptyGoals('2027-01-04'), atp: 'Base 3 · W3 · Deload' },
  ]);
  await renameWeeks(db, old);
  expect(await loadGoals(db)).toEqual(before);
});

it('Passt ein Name nicht, bleibt jede Woche, wie sie war', async () => {
  const db = fresh();
  const names = new Map([
    ['2026-12-21', 'Base 3 · W1 · Build'],
    ['2026-12-28', 'x'.repeat(61)],
  ]);
  await expect(renameWeeks(db, names)).rejects.toThrow();
  expect(await loadGoals(db)).toEqual([]);
});

it('Mehrere Wochen speichern: alle oder keine, leere verschwinden (E-325)', async () => {
  const db = fresh();
  const a = { ...emptyGoals('2026-12-21'), units: 4 };
  const b = { ...emptyGoals('2026-12-28'), units: 5 };
  await saveGoals(db, [a, b]);
  await saveGoals(db, [emptyGoals('2026-12-21'), { ...b, units: 6 }, emptyGoals('2027-01-04')]);
  expect(await loadGoals(db)).toEqual([{ ...b, units: 6 }]);
  await expect(saveGoals(db, [a, { ...b, units: 99 }])).rejects.toThrow();
  expect(await loadGoals(db)).toEqual([{ ...b, units: 6 }]);
});
