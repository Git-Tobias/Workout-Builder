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
  for (const g of before) await saveGoals(db, g);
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
