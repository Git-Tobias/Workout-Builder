// Testdaten in der Datenbank (E-241): alles auf einmal hinein und alles wieder hinaus, Eigenes bleibt. Was eine eigene Kennung hat,
// erkennt man am Anfang der Kennung; für Ziele, Körpergewicht und Gewichte an Übungen steht in den Einstellungen, was dazukam.
import type { WeekGoals } from '../core/calendar/goals';
import type { Bodyweight, Location } from '../core/equipment/location';
import type { Exercise } from '../core/library/exercise';
import { parseWith } from '../core/parse';
import * as z from '../core/schema';
import type { Collection } from '../core/workout/collection';
import type { HistoryEntry } from '../core/workout/history';
import type { PlannedWorkout } from '../core/workout/plan';
import type { SavedModule } from '../core/workout/saved-module';
import type { StoredWorkout } from '../core/workout/schema';
import { removeMembers, type WorkoutDb } from './db';

/** Anfang jeder Kennung in den Testdaten. */
export const TEST_ID = 'test-';
const isTest = (id: string | undefined) => !!id?.startsWith(TEST_ID);

const KEY = 'testData';
const LogSchema = z.object({
  /** Tag, an dem sie geladen wurden. */
  date: z.string(),
  weeks: z.array(z.string()),
  days: z.array(z.string()),
  exercises: z.array(z.string()),
});
type Log = z.Infer<typeof LogSchema>;

interface Rows {
  readonly locations: readonly Location[];
  readonly exercises: readonly Exercise[];
  readonly bodyweights: readonly Bodyweight[];
  readonly workouts: readonly StoredWorkout[];
  readonly history: readonly HistoryEntry[];
  readonly plans: readonly PlannedWorkout[];
  readonly goals: readonly WeekGoals[];
  readonly collections: readonly Collection[];
  readonly modules: readonly SavedModule[];
}

async function readLog(db: WorkoutDb): Promise<Log | undefined> {
  const row = await db.settings.get(KEY);
  if (!row) return undefined;
  const r = parseWith(LogSchema, JSON.parse(row.value));
  return r.ok ? r.value : undefined;
}

/** Wann die Testdaten geladen wurden; undefined = es sind keine da. */
export const testDataDate = async (db: WorkoutDb): Promise<string | undefined> => (await readLog(db))?.date;

const tables = (db: WorkoutDb) => [
  db.locations,
  db.exercises,
  db.bodyweights,
  db.workouts,
  db.history,
  db.plans,
  db.goals,
  db.collections,
  db.modules,
  db.settings,
];

/**
 * Legt alles in einer Transaktion an. Eigene Ziele, Gewichte und Körpergewichte haben Vorrang. Sind schon Testdaten da (zweites
 * Fenster), bleibt es dabei, sonst wüsste niemand mehr, was dazukam.
 */
export async function addTestData(db: WorkoutDb, date: string, rows: Rows): Promise<void> {
  await db.transaction('rw', tables(db), async () => {
    if (await readLog(db)) return;
    const weeks = new Set<unknown>(await db.goals.toCollection().primaryKeys());
    const goals = rows.goals.filter((g) => !weeks.has(g.week));
    const names = new Set((await db.collections.toArray()).map((c) => c.name?.toLowerCase()));
    const titles = new Set((await db.modules.toArray()).map((m) => m.module?.title?.toLowerCase()));
    const bodyweights = (await db.bodyweights.count()) ? [] : rows.bodyweights;
    await Promise.all([
      db.locations.bulkPut([...rows.locations]),
      db.exercises.bulkPut([...rows.exercises]),
      db.bodyweights.bulkPut([...bodyweights]),
      db.workouts.bulkPut([...rows.workouts]),
      db.history.bulkPut([...rows.history]),
      db.plans.bulkPut([...rows.plans]),
      db.goals.bulkPut([...goals]),
      db.collections.bulkPut(rows.collections.filter((c) => !names.has(c.name.toLowerCase()))),
      db.modules.bulkPut(rows.modules.filter((m) => !titles.has(m.module.title.toLowerCase()))),
    ]);
    const log: Log = {
      date,
      weeks: goals.map((g) => g.week),
      days: bodyweights.map((b) => b.date),
      exercises: rows.exercises.map((e) => e.id),
    };
    await db.settings.put({ key: KEY, value: JSON.stringify(log) });
  });
}

/** Übung ohne Gewichte, 1RM und Max-Wdh samt Verlauf: Testdaten bekommt nur, wer vorher nichts davon hatte. */
function withoutValues({ weights: _w, oneRm: _o, bwTotals: _t, bwOneRm: _b, maxReps: _m, ...known }: Exercise): Exercise {
  const { pastOneRm: _po, pastBwOneRm: _pb, pastMaxReps: _pm, ...rest } = known;
  return rest;
}

/** Nimmt alles wieder weg, auch Pläne und Ergebnisse, die zu einem Test-Workout gehören. */
export async function removeTestData(db: WorkoutDb): Promise<void> {
  await db.transaction('rw', tables(db), async () => {
    const log = await readLog(db);
    const given = await db.exercises
      .where('id')
      .anyOf(log?.exercises ?? [])
      .toArray();
    await Promise.all([
      db.locations.filter((l) => isTest(l.id)).delete(),
      db.workouts.filter((w) => isTest(w.id)).delete(),
      db.plans.filter((p) => isTest(p.id) || isTest(p.workout?.id)).delete(),
      db.history.filter((e) => isTest(e.id) || isTest(e.workoutId) || isTest(e.planId)).delete(),
      db.goals.bulkDelete(log?.weeks ?? []),
      db.modules.filter((m) => isTest(m.id)).delete(),
      db.collections
        .filter((c) => isTest(c.id))
        .delete()
        .then(() => removeMembers(db, isTest)),
      db.bodyweights.bulkDelete(log?.days ?? []),
      db.exercises.bulkPut(given.map(withoutValues)),
      db.settings.delete(KEY),
    ]);
  });
}
