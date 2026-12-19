// Lokale Datenbank (IndexedDB über Dexie, Doku 16, E-121). Lokal zuerst; der Sync übers Daten-Repo folgt in Meilenstein 3.
import Dexie, { type EntityTable } from 'dexie';
import { parseWeekGoals, type WeekGoals } from '../core/calendar/goals';
import {
  type GearDef,
  GearDefSchema,
  migrateLocations,
  type Place,
  PlaceSchema,
  resolvePlace,
  withBuiltins,
} from '../core/equipment/catalog';
import { type Bodyweight, BodyweightSchema, type Location, LocationSchema } from '../core/equipment/location';
import { type Exercise, parseExercise } from '../core/library/exercise';
import { START_EXERCISES } from '../core/library/start-exercises';
import { type Parsed, parseWith } from '../core/parse';
import { type HistoryEntry, parseHistoryEntry } from '../core/workout/history';
import { type PlannedWorkout, parsePlannedWorkout } from '../core/workout/plan';
import { parseStoredWorkout as parseWorkout, type StoredWorkout } from '../core/workout/schema';
import { newId } from './ids';

const RUN_IDS = ['run', 'shuttle-run'];

export class WorkoutDb extends Dexie {
  exercises!: EntityTable<Exercise, 'id'>;
  /** Orte (E-151: Auswahl aus dem Katalog mit Gewichten je Ort und Bedingungen). */
  locations!: EntityTable<Place, 'id'>;
  /** Equipment-Katalog (E-151), eingebautes nur, wenn geändert. */
  gear!: EntityTable<GearDef, 'id'>;
  bodyweights!: EntityTable<Bodyweight, 'date'>;
  /** Kleine Einstellungen als Schlüssel/Wert, z. B. der aktive Ort. */
  settings!: EntityTable<{ key: string; value: string }, 'key'>;
  workouts!: EntityTable<StoredWorkout, 'id'>;
  history!: EntityTable<HistoryEntry, 'id'>;
  plans!: EntityTable<PlannedWorkout, 'id'>;
  goals!: EntityTable<WeekGoals, 'week'>;

  constructor(name = 'workout-builder') {
    super(name);
    this.version(1).stores({ exercises: 'id, name' });
    // M2.3b: Orte und Ausstattung, Körpergewicht (Doku 14). Neue Tabellen, Übungen bleiben unverändert.
    this.version(2).stores({ locations: 'id', bodyweights: 'date', settings: 'key' });
    // M2.4: eigene Workouts (Editor), Entwürfe und gespeicherte.
    this.version(3).stores({ workouts: 'id, updatedAt' });
    // M2.5: Verlauf, je Durchführung ein Eintrag mit Schnappschuss des Workouts (E-141).
    this.version(4).stores({ history: 'id, workoutId, endedAt' });
    // M2.5b: geplante Workouts als Kopie je Tag (E-061, E-142).
    this.version(5).stores({ plans: 'id, date' });
    // M2.5c: Wochenziele von Hand, je Woche ein Eintrag (E-083, E-144).
    this.version(6).stores({ goals: 'week' });
    // E-151: Equipment-Katalog getrennt von den Orten. Alte Orte mit eigenen Geräten werden übernommen.
    this.version(7)
      .stores({ gear: 'id' })
      .upgrade(async (tx) => {
        const old = validRows(await tx.table('locations').toArray(), parseLegacy, 'Ort (alt)');
        const { defs, places } = migrateLocations(old, newId);
        await tx.table('gear').bulkPut(defs);
        await tx.table('locations').clear();
        await tx.table('locations').bulkPut(places);
        // Laufen braucht jetzt Lauffläche oder Laufband (E-151); nur unveränderte Startübungen ohne Equipment.
        await tx
          .table('exercises')
          .where('id')
          .anyOf(RUN_IDS)
          .modify((e: { equipment?: string }) => {
            e.equipment ??= 'run';
          });
      });
  }
}

/** Liest Zeilen und prüft jede; Ungültiges wird gemeldet und ausgelassen, nie still übernommen (Doku 16). */
function validRows<T>(rows: unknown[], parse: (x: unknown) => Parsed<T>, what: string): T[] {
  const out: T[] = [];
  for (const row of rows) {
    const r = parse(row);
    if (r.ok) out.push(r.value);
    else console.warn(`${what} in der Datenbank ist ungültig und wird ausgelassen:`, r.error);
  }
  return out;
}

function checked<T>(x: T, parse: (x: unknown) => Parsed<T>, what: string): T {
  const r = parse(x);
  if (!r.ok) throw new Error(`${what} ungültig: ${r.error}`);
  return r.value;
}

/**
 * Ergänzt fehlende Standardübungen. Vorhandene bleiben unangetastet, damit eigene Änderungen
 * (Hinweis, Tempo, „Meine Übungen“ …) nie von einem Update überschrieben werden.
 */
export async function addMissingStandard(db: WorkoutDb, start: readonly Exercise[] = START_EXERCISES): Promise<number> {
  return db.transaction('rw', db.exercises, async () => {
    const have = new Set(await db.exercises.toCollection().primaryKeys());
    const missing = start.filter((e) => !have.has(e.id));
    if (missing.length) await db.exercises.bulkAdd(missing);
    return missing.length;
  });
}

/** Liest alle Übungen und prüft jede gegen das Schema; Ungültiges wird gemeldet und ausgelassen, nie still übernommen. */
export async function loadExercises(db: WorkoutDb): Promise<Exercise[]> {
  return validRows(await db.exercises.toArray(), parseExercise, 'Übung');
}

export async function saveExercise(db: WorkoutDb, e: Exercise): Promise<void> {
  await db.exercises.put(checked(e, parseExercise, 'Übung'));
}

export async function deleteExercise(db: WorkoutDb, id: string): Promise<void> {
  await db.exercises.delete(id);
}

const parseLegacy = (x: unknown) => parseWith(LocationSchema, x);
const parsePlace = (x: unknown) => parseWith(PlaceSchema, x);
const parseDef = (x: unknown) => parseWith(GearDefSchema, x);
const parseBodyweight = (x: unknown) => parseWith(BodyweightSchema, x);
const ACTIVE = 'activeLocation';
/** Ort-Chip der Listen (E-151): Kennung eines Ortes oder „all“; fehlt = aktiver Ort. */
const FILTER_PLACE = 'filterPlace';

export interface EquipmentData {
  /** Katalog, eingebautes Equipment ergänzt (E-151). */
  defs: GearDef[];
  places: Place[];
  /** Aufgelöste Orte für Rechnen, Editor und Steckbrief; gleiche Reihenfolge wie `places`. */
  locations: Location[];
  activeId: string | undefined;
  /** Ort des Ort-Chips; undefined = alle Orte (E-151). */
  filterId: string | undefined;
  bodyweights: Bodyweight[];
}

export async function loadEquipment(db: WorkoutDb): Promise<EquipmentData> {
  const [rows, gear, active, chip, bws] = await Promise.all([
    db.locations.toArray(),
    db.gear.toArray(),
    db.settings.get(ACTIVE),
    db.settings.get(FILTER_PLACE),
    db.bodyweights.toArray(),
  ]);
  const defs = withBuiltins(validRows(gear, parseDef, 'Equipment'));
  const byId = new Map(defs.map((d) => [d.id, d]));
  const places = validRows(rows, parsePlace, 'Ort').sort((a, b) => a.name.localeCompare(b.name, 'de'));
  const activeId = places.some((l) => l.id === active?.value) ? active?.value : undefined;
  const chosen = places.some((l) => l.id === chip?.value) ? chip?.value : undefined;
  return {
    defs,
    places,
    locations: places.map((p) => resolvePlace(p, byId)),
    activeId,
    filterId: chip?.value === 'all' ? undefined : (chosen ?? activeId),
    bodyweights: validRows(bws, parseBodyweight, 'Körpergewicht'),
  };
}

/** Speichert Katalog-Einträge und Orte geprüft in einem Schritt: halb gespeichert gibt es nicht (P-19). */
export async function saveEquipment(db: WorkoutDb, change: { defs?: GearDef[]; places?: Place[]; removeDef?: string }): Promise<void> {
  const defs = (change.defs ?? []).map((d) => checked(d, parseDef, 'Equipment'));
  const places = (change.places ?? []).map((p) => checked(p, parsePlace, 'Ort'));
  await db.transaction('rw', db.gear, db.locations, async () => {
    if (change.removeDef) await db.gear.delete(change.removeDef);
    if (defs.length) await db.gear.bulkPut(defs);
    if (places.length) await db.locations.bulkPut(places);
  });
}

export async function savePlace(db: WorkoutDb, place: Place): Promise<void> {
  await saveEquipment(db, { places: [place] });
}

/** Löscht einen Ort; war er aktiv, rückt ein anderer nach. */
export async function deleteLocation(db: WorkoutDb, id: string): Promise<void> {
  await db.transaction('rw', db.locations, db.settings, async () => {
    await db.locations.delete(id);
    const active = await db.settings.get(ACTIVE);
    if (active?.value !== id) return;
    const next = await db.locations.toCollection().first();
    if (next) await db.settings.put({ key: ACTIVE, value: next.id });
    else await db.settings.delete(ACTIVE);
  });
}

/** Wahl des Ort-Chips; undefined = alle Orte. Bleibt, bis sie geändert wird (Spezifikation Start). */
export async function setFilterPlace(db: WorkoutDb, id: string | undefined): Promise<void> {
  await db.settings.put({ key: FILTER_PLACE, value: id ?? 'all' });
}

export async function setActiveLocation(db: WorkoutDb, id: string): Promise<void> {
  await db.settings.put({ key: ACTIVE, value: id });
}

export async function saveBodyweight(db: WorkoutDb, b: Bodyweight): Promise<void> {
  await db.bodyweights.put(checked(b, parseBodyweight, 'Körpergewicht'));
}

/** Eigene Workouts, zuletzt geänderte zuerst. */
export async function loadWorkouts(db: WorkoutDb): Promise<StoredWorkout[]> {
  return validRows(await db.workouts.orderBy('updatedAt').reverse().toArray(), parseWorkout, 'Workout');
}

export async function saveWorkout(db: WorkoutDb, w: StoredWorkout): Promise<void> {
  await db.workouts.put(checked(w, parseWorkout, 'Workout'));
}

export async function deleteWorkout(db: WorkoutDb, id: string): Promise<void> {
  await db.workouts.delete(id);
}

/** Verlauf, neueste Durchführung zuerst. */
export async function loadHistory(db: WorkoutDb): Promise<HistoryEntry[]> {
  return validRows(await db.history.orderBy('endedAt').reverse().toArray(), parseHistoryEntry, 'Verlaufseintrag');
}

export async function saveHistoryEntry(db: WorkoutDb, r: HistoryEntry): Promise<void> {
  await db.history.put(checked(r, parseHistoryEntry, 'Verlaufseintrag'));
}

/** Geplante Workouts nach Tag. */
export async function loadPlans(db: WorkoutDb): Promise<PlannedWorkout[]> {
  return validRows(await db.plans.orderBy('date').toArray(), parsePlannedWorkout, 'Geplantes Workout');
}

export async function savePlan(db: WorkoutDb, p: PlannedWorkout): Promise<void> {
  await db.plans.put(checked(p, parsePlannedWorkout, 'Geplantes Workout'));
}

export async function deletePlan(db: WorkoutDb, id: string): Promise<void> {
  await db.plans.delete(id);
}

export async function loadGoals(db: WorkoutDb): Promise<WeekGoals[]> {
  return validRows(await db.goals.toArray(), parseWeekGoals, 'Wochenziel');
}

export async function saveGoals(db: WorkoutDb, g: WeekGoals): Promise<void> {
  await db.goals.put(checked(g, parseWeekGoals, 'Wochenziel'));
}
