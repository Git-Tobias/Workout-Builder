// Lokale Datenbank (IndexedDB über Dexie, Doku 16, E-121).
import Dexie, { type EntityTable, type Transaction } from 'dexie';
import { emptyGoals, isBlank, named, parseWeekGoals, type WeekGoals } from '../core/calendar/goals';
import { renameOwnEverywhere } from '../core/equipment/catalog';
import { type Bodyweight, BodyweightSchema, type Location, LocationSchema, latestBodyweight } from '../core/equipment/location';
import { migratePlaces } from '../core/equipment/migrate';
import { resetExercises } from '../core/library/edit';
import { byId, type Exercise, parseExercise, type TempoMeasure } from '../core/library/exercise';
import { type WithFactors, withoutFactors } from '../core/library/migrate';
import { START_EXERCISES } from '../core/library/start-exercises';
import { type Parsed, parseWith } from '../core/parse';
import type { Workout } from '../core/timer/model';
import { bodyKg, withFromRange, withoutHandTotals, withTotals } from '../core/workout/body';
import { backTo, changesBetween } from '../core/workout/changes';
import { type Collection, parseCollection } from '../core/workout/collection';
import { linkExercises, problems } from '../core/workout/edit';
import { type HistoryEntry, parseHistoryEntry } from '../core/workout/history';
import { applyFitting, type Step } from '../core/workout/next';
import { type PlannedWorkout, parsePlannedWorkout } from '../core/workout/plan';
import { findNamed, parseSavedModule, type SavedModule, toSaved } from '../core/workout/saved-module';
import { parseStoredWorkout as parseWorkout, type StoredWorkout } from '../core/workout/schema';
import { newId } from './ids';

const RUN_IDS = ['run', 'shuttle-run'];
/** Startübungen, die erst mit E-174 Zusatz bekommen; bei den übrigen ist „keiner“ eine eigene Wahl. */
const V18_EXTRAS: readonly string[] = [
  'box-jump',
  'box-jump-over',
  'broad-jump',
  'burpee-box-jump-over',
  'double-under',
  'ghd-hip-extension',
  'ghd-sit-up',
  'handstand-push-up',
  'handstand-walk',
  'hollow-hold',
  'hollow-rock',
  'jumping-lunge',
  'knees-to-elbows',
  'l-sit',
  'pike-push-up',
  'plank',
  'ring-row',
  'rope-climb',
  'side-plank',
  'single-under',
  'sit-up',
  'toes-to-bar',
  'tuck-jump',
  'v-up',
  'wall-sit',
];

/** Wdh je 10 s der Startübungen bis E-251, nach Wert: Wer sie nie geändert hat, bekommt die neuen. */
const V24_REPS: readonly (readonly [number, string])[] = [
  [1, 'ring-muscle-up'],
  [1.2, 'burpee-box-jump-over'],
  [1.5, 'bar-facing-burpee bar-muscle-up sandbag-over-shoulder'],
  [
    2,
    'box-jump-over broad-jump burpee handstand-push-up kb-clean-and-press pistol power-clean power-snatch renegade-row single-arm-kb-clean-and-press squat-clean',
  ],
  [2.5, 'box-jump dip hang-power-clean overhead-squat push-jerk ring-dip single-leg-rdl'],
  [
    3,
    'back-squat bench-press bent-over-row bulgarian-split-squat chest-to-bar-pull-up chin-up db-bench-press db-push-press db-snatch db-step-up deadlift double-kb-front-squat front-squat ghd-hip-extension ghd-sit-up good-morning hand-release-push-up kb-clean kb-front-rack-lunge kb-gorilla-row kb-push-press kb-snatch kb-thruster knees-to-elbows med-ball-slam pike-push-up pull-up push-press romanian-deadlift strict-press sumo-deadlift-high-pull thruster toes-to-bar tuck-jump v-up wall-ball',
  ],
  [3.5, 'american-kb-swing db-row db-walking-lunge double-kb-swing goblet-squat kb-high-pull ring-row single-arm-kb-row step-up'],
  [4, 'jumping-lunge kb-deadlift kb-swing push-up reverse-lunge single-arm-kb-swing sit-up walking-lunge'],
  [5, 'air-squat hollow-rock russian-twist'],
  [20, 'double-under'],
];
const V24_TEMPO: ReadonlyMap<string, Exercise['tempo']> = new Map<string, Exercise['tempo']>([
  ...V24_REPS.flatMap(([reps, ids]) => ids.split(' ').map((id) => [id, { reps }] as const)),
  ['row', { calories: 3, meters: 35 }],
  ['skierg', { calories: 3, meters: 30 }],
  ['bikeerg', { calories: 3.5, meters: 75 }],
]);

/** Umstellung für eigene und geplante Workouts zugleich; der Verlauf bleibt immer, wie er war. */
async function changeWorkouts(tx: Transaction, change: <W extends Workout>(w: W) => W): Promise<void> {
  await tx
    .table('workouts')
    .toCollection()
    .modify((w: StoredWorkout, ref: { value: StoredWorkout }) => {
      ref.value = change(w);
    });
  await tx
    .table('plans')
    .toCollection()
    .modify((p: PlannedWorkout, ref: { value: PlannedWorkout }) => {
      ref.value = { ...p, workout: change(p.workout) };
    });
}

/** Tabellen mit eigenen Daten; so nennt die Meldung, wo etwas fehlt. */
export type DataTable = 'exercises' | 'locations' | 'bodyweights' | 'workouts' | 'history' | 'plans' | 'goals' | 'collections' | 'modules';

export class WorkoutDb extends Dexie {
  /** Zeilen, die sich nicht lesen lassen: Die Oberfläche sagt es, sonst fehlten sie unbemerkt (B-158). */
  onUnreadable: (table: DataTable, count: number) => void = () => {};
  exercises!: EntityTable<Exercise, 'id'>;
  /** Orte mit eigenem Equipment, Scheiben-Sätzen und Bedingungen (E-154). */
  locations!: EntityTable<Location, 'id'>;
  bodyweights!: EntityTable<Bodyweight, 'date'>;
  /** Kleine Einstellungen als Schlüssel/Wert, z. B. der Ort-Chip der Listen. */
  settings!: EntityTable<{ key: string; value: string }, 'key'>;
  workouts!: EntityTable<StoredWorkout, 'id'>;
  history!: EntityTable<HistoryEntry, 'id'>;
  plans!: EntityTable<PlannedWorkout, 'id'>;
  goals!: EntityTable<WeekGoals, 'week'>;
  /** Eigene Sammlungen (E-273); die mitgelieferten stehen im Code. */
  collections!: EntityTable<Collection, 'id'>;
  /** Gespeicherte Module (E-285). */
  modules!: EntityTable<SavedModule, 'id'>;

  constructor(name = 'workout-builder') {
    // Gelesenes wird nur weitergereicht oder beim Prüfen neu gebaut, nie verändert: Dexie braucht dafür keine Kopie (E-299).
    super(name, { cache: 'immutable' });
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
    // E-151: Tabelle für den damaligen Equipment-Katalog; Laufen braucht jetzt Lauffläche oder Laufband.
    // Die Orte übernimmt seit E-154 erst Version 8, damit beide Vorstufen denselben Weg gehen.
    this.version(7)
      .stores({ gear: 'id' })
      .upgrade(async (tx) => {
        // Nur unveränderte Startübungen ohne Equipment.
        await tx
          .table('exercises')
          .where('id')
          .anyOf(RUN_IDS)
          .modify((e: { equipment?: string }) => {
            e.equipment ??= 'run';
          });
      });
    // E-154: Orte mit eigenem Equipment (wie Liftosaur), kein aktiver Ort mehr: der bisher aktive wird Ort der Workouts.
    this.version(8)
      .stores({})
      .upgrade(async (tx) => {
        const places = migratePlaces(await tx.table('locations').toArray(), await tx.table('gear').toArray(), newId);
        await tx.table('locations').clear();
        await tx.table('locations').bulkPut(places);
        await tx.table('gear').clear();
        const active = (await tx.table('settings').get(ACTIVE)) as { value?: string } | undefined;
        const place = places.some((p) => p.id === active?.value) ? active?.value : undefined;
        if (place) {
          await tx
            .table('workouts')
            .toCollection()
            .modify((w: { place?: string }) => {
              w.place ??= place;
            });
          await tx
            .table('plans')
            .toCollection()
            .modify((p: { workout?: { place?: string } }) => {
              if (p.workout) p.workout.place ??= place;
            });
        }
        await tx.table('settings').delete(ACTIVE);
      });
    // E-155: Rundung „nächstes“ wird „aufrunden“.
    this.version(9)
      .stores({})
      .upgrade(async (tx) => {
        await tx
          .table('locations')
          .toCollection()
          .modify((l: { gear?: { rounding?: string }[] }) => {
            for (const g of l.gear ?? []) if (g.rounding === 'nearest') g.rounding = 'up';
          });
      });
    // E-157: Startübungen bekommen die Vorschläge für „Zusatz“ und „Körperanteil“, solange dort nichts eingetragen ist.
    this.version(10)
      .stores({})
      .upgrade(async (tx) => {
        const start = new Map(START_EXERCISES.filter((e) => e.extras).map((e) => [e.id, e]));
        await tx
          .table('exercises')
          .where('id')
          .anyOf([...start.keys()])
          .modify((e: { extras?: unknown; bodyPct?: number; id: string }) => {
            const s = start.get(e.id);
            if (!s || e.extras !== undefined) return;
            e.extras = s.extras;
            if (s.bodyPct !== undefined) e.bodyPct ??= s.bodyPct;
          });
      });
    // E-158: BW-Arbeitsgewichte werden Gesamtlasten; der bisherige Zusatz zählt mit dem neuesten Körpergewicht.
    this.version(11)
      .stores({})
      .upgrade(async (tx) => {
        const bw = latestBodyweight(await tx.table('bodyweights').toArray())?.kg;
        await tx
          .table('exercises')
          .toCollection()
          .modify((e: { bwWeights?: Record<string, number>; bwTotals?: Record<string, number>; bodyPct?: number }) => {
            if (!e.bwWeights) return;
            const totals: Record<string, number> = {};
            for (const [range, extra] of Object.entries(e.bwWeights)) {
              const t = bw === undefined ? 0 : Math.round(((bw * (e.bodyPct ?? 100)) / 100 + extra) * 10) / 10;
              if (t > 0 && t <= 500) totals[range] = t;
            }
            delete e.bwWeights;
            if (Object.keys(totals).length) e.bwTotals = totals;
          });
        // Einträge in Workouts und Plänen merken sich ab jetzt die Gesamtlast (B-062); der Verlauf bleibt unverändert.
        const lib = byId((await tx.table('exercises').toArray()) as Exercise[]);
        await changeWorkouts(tx, (w) => withTotals(w, lib, bw));
      });
    // E-159: Tempo je Messart; der Schalter „Mit Arbeitsgewichten“ entfällt (das Gerät entscheidet). Das bisherige Tempo
    // gilt für die Standard-Messart, Startübungen bekommen fehlende Tempos (Meter bei Ergometern) dazu.
    this.version(12)
      .stores({})
      .upgrade(async (tx) => {
        const start = new Map(START_EXERCISES.map((e) => [e.id, e.tempo]));
        await tx
          .table('exercises')
          .toCollection()
          .modify((e: { id: string; measures?: string[]; tempo: unknown; tempoByRange?: unknown; withWeights?: boolean }) => {
            delete e.withWeights;
            if (typeof e.tempo !== 'number') return;
            const first = e.measures?.[0];
            const own = first && first !== 'seconds' ? first : undefined;
            e.tempo = { ...start.get(e.id), ...(own ? { [own]: e.tempo } : {}) };
            if (e.tempoByRange && own) e.tempoByRange = { [own]: e.tempoByRange };
            else delete e.tempoByRange;
          });
      });
    // E-160: Tempi statt Messarten. Meter werden je nach Gerät Pace, Split oder Meter je 10 s; Zeit geht immer und fällt weg.
    this.version(13)
      .stores({})
      .upgrade(async (tx) => {
        const distance: Record<string, string> = {
          run: 'pace',
          rower: 'split500',
          skiErg: 'split500',
          bikeErg: 'split1000',
          airbike: 'split1000',
        };
        await tx
          .table('exercises')
          .toCollection()
          .modify((e: { measures?: string[]; tempi?: string[]; equipment?: string }) => {
            if (!e.measures) return;
            e.tempi = e.measures
              .filter((m) => m !== 'seconds')
              .map((m) => (m === 'meters' ? (distance[e.equipment ?? ''] ?? 'meters') : m));
            delete e.measures;
          });
      });
    // E-166: Startübungen bekommen ihr etabliertes Equipment (Bench, Squat Rack, Slam Ball), solange es nicht geändert ist.
    this.version(14)
      .stores({})
      .upgrade(async (tx) => {
        const was: Record<string, string | undefined> = {
          'back-squat': 'barbell',
          'bench-press': 'barbell',
          'db-bench-press': 'dumbbell',
          'bulgarian-split-squat': undefined,
          'med-ball-slam': 'medBall',
        };
        const start = new Map(START_EXERCISES.filter((e) => e.id in was).map((e) => [e.id, e]));
        await tx
          .table('exercises')
          .where('id')
          .anyOf([...start.keys()])
          .modify((e: { id: string; equipment?: string; second?: string; extras?: unknown }) => {
            const s = start.get(e.id);
            if (!s || e.equipment !== was[e.id] || e.second !== undefined) return;
            if (s.equipment) e.equipment = s.equipment;
            if (s.second) e.second = s.second;
            if (s.extras) e.extras ??= s.extras;
          });
      });
    // E-168: Keine Wahl je Ort mehr; die Automatik entscheidet immer.
    this.version(15)
      .stores({})
      .upgrade((tx) =>
        tx
          .table('exercises')
          .toCollection()
          .modify((e: { gearAt?: unknown }) => {
            delete e.gearAt;
          }),
      );
    // E-169: Startübungen, deren Body Focus nicht aus den Mustern folgt, bekommen ihn; vorher gab es das Feld nicht.
    this.version(16)
      .stores({})
      .upgrade((tx) => {
        const start = new Map(START_EXERCISES.flatMap((e) => (e.focus ? [[e.id, e.focus] as const] : [])));
        return tx
          .table('exercises')
          .where('id')
          .anyOf([...start.keys()])
          .modify((e: { id: string; focus?: unknown }) => {
            const f = start.get(e.id);
            if (f) e.focus ??= f;
          });
      });
    // E-171: „Meine Übungen“ entfällt.
    this.version(17)
      .stores({})
      .upgrade((tx) =>
        tx
          .table('exercises')
          .toCollection()
          .modify((e: { mine?: unknown }) => {
            delete e.mine;
          }),
      );
    // E-174: Alle Startübungen mit Körpergewicht bekommen Zusatz, solange dort nichts gewählt ist. „Nur BW“ ist kein Wert
    // mehr, sondern der Standard (B-089).
    this.version(18)
      .stores({})
      .upgrade(async (tx) => {
        const start = new Map(START_EXERCISES.filter((e) => V18_EXTRAS.includes(e.id)).map((e) => [e.id, e.extras]));
        const bw = latestBodyweight(await tx.table('bodyweights').toArray())?.kg;
        await tx
          .table('exercises')
          .toCollection()
          .modify((e: Exercise) => {
            const extras = start.get(e.id);
            if (extras) e.extras ??= [...extras];
            if (!e.bwTotals || bw === undefined) return;
            const kept = Object.entries(e.bwTotals).filter(([, t]) => t !== bodyKg(e, bw));
            if (kept.length) e.bwTotals = Object.fromEntries(kept);
            else delete e.bwTotals;
          });
      });
    // E-176: Von Hand eingetragener Zusatz bleibt fest, „nur BW“ ebenso (B-089); nur Lasten aus einem Bereich des
    // Steckbriefs behalten ihre Gesamtlast.
    this.version(19)
      .stores({})
      .upgrade(async (tx) => {
        const lib = byId((await tx.table('exercises').toArray()) as Exercise[]);
        await changeWorkouts(tx, (w) => withoutHandTotals(w, lib));
      });
    // B-101: Pläne verloren beim Anlegen den Ort ihres Originals.
    this.version(20)
      .stores({})
      .upgrade(async (tx) => {
        const places = new Map(((await tx.table('workouts').toArray()) as StoredWorkout[]).map((w) => [w.id, w.place]));
        await tx
          .table('plans')
          .toCollection()
          .modify((p: PlannedWorkout, ref: { value: PlannedWorkout }) => {
            const place = p.workout.place ?? places.get(p.workout.id);
            if (place) ref.value = { ...p, workout: { ...p.workout, place } };
          });
      });
    // E-189: Lasten aus einem Bereich folgen dem Steckbrief; von Hand eingetragene bleiben fest.
    this.version(21)
      .stores({})
      .upgrade(async (tx) => {
        const lib = byId((await tx.table('exercises').toArray()) as Exercise[]);
        // Pläne von Beispielen kannten ihre Übungen nur beim Namen; verknüpft gelten sie nicht als später angelegt.
        const linked = <W extends Workout>(w: W) => (w.id.startsWith('sample-') ? linkExercises(w, START_EXERCISES) : w);
        await changeWorkouts(tx, (w) => withFromRange(linked(w), lib));
      });
    // E-193: Body Focus ist eine Liste, Hauptfokus zuerst. Unveränderte Startübungen bekommen ihre weiteren dazu.
    this.version(22)
      .stores({})
      .upgrade((tx) => {
        const start = new Map(START_EXERCISES.map((e) => [e.id, e.focus]));
        return tx
          .table('exercises')
          .toCollection()
          .modify((e: { id: string; focus?: unknown }) => {
            if (typeof e.focus !== 'string') return;
            const std = start.get(e.id);
            e.focus = std?.[0] === e.focus ? [...std] : [e.focus];
          });
      });
    // E-204: mehrere gleichwertige Muster statt Hauptmuster und Nebenmustern mit Faktor.
    this.version(23)
      .stores({})
      .upgrade((tx) =>
        tx
          .table('exercises')
          .toCollection()
          .modify((e: Exercise & WithFactors, ref: { value: Exercise }) => {
            ref.value = withoutFactors(e);
          }),
      );
    // E-245: Beim Bar Facing Burpee springt man über eine Langhantel; vorher galt er als Übung ohne Equipment (B-193).
    this.version(24)
      .stores({})
      .upgrade((tx) =>
        tx
          .table('exercises')
          .where('id')
          .equals('bar-facing-burpee')
          .modify((e: { equipment?: string; second?: string }) => {
            if (!e.equipment) e.second ??= 'barbell';
          }),
      );
    // E-251: neue Start-Tempi; ein selbst eingestelltes Tempo bleibt, je Einheit für sich.
    this.version(25)
      .stores({})
      .upgrade((tx) => {
        const start = byId(START_EXERCISES);
        return tx
          .table('exercises')
          .where('id')
          .anyOf([...V24_TEMPO.keys()])
          .modify((e: { id: string; tempo?: Exercise['tempo'] }) => {
            const [was, now] = [V24_TEMPO.get(e.id), start.get(e.id)?.tempo];
            const next = ([m, v]: [string, number]) => [m, v === was?.[m as TempoMeasure] ? now?.[m as TempoMeasure] : v];
            e.tempo = Object.fromEntries(Object.entries(e.tempo ?? {}).map(next));
          });
      });
    // E-273: eigene Sammlungen.
    this.version(26).stores({ collections: 'id' });
    // E-285: gespeicherte Module.
    this.version(27).stores({ modules: 'id' });
    // E-278: Kategorien; Standardübungen bekommen ihre dazu, alles andere daran bleibt.
    this.version(28)
      .stores({})
      .upgrade((tx) => {
        const start = byId(START_EXERCISES);
        return tx
          .table('exercises')
          .toCollection()
          .modify((e: { id: string; categories?: Exercise['categories'] }) => {
            const categories = start.get(e.id)?.categories;
            if (categories) e.categories ??= [...categories];
          });
      });
    // E-305: Beschreibung, Bewegungsstandard und Video der ersten Standardübungen.
    this.version(29)
      .stores({})
      .upgrade((tx) => {
        const start = byId(START_EXERCISES);
        return tx
          .table('exercises')
          .toCollection()
          .modify((e: Exercise) => {
            const { description, standard, video } = start.get(e.id) ?? {};
            if (description && standard && video) Object.assign(e, { description, standard, video });
          });
      });
  }
}

/** Liest Zeilen und prüft jede; Ungültiges bleibt gespeichert, wird ausgelassen und gemeldet, nie still übernommen (Doku 16, B-158). */
function validRows<T>(db: WorkoutDb, table: DataTable, rows: unknown[], parse: (x: unknown) => Parsed<T>): T[] {
  const out: T[] = [];
  for (const row of rows) {
    const r = parse(row);
    if (r.ok) out.push(r.value);
    else console.warn(`Unlesbare Zeile in „${table}“ wird ausgelassen:`, r.error);
  }
  if (out.length < rows.length) db.onUnreadable(table, rows.length - out.length);
  return out;
}

function checked<T>(x: T, parse: (x: unknown) => Parsed<T>, what: string): T {
  const r = parse(x);
  if (!r.ok) throw new Error(`${what} ungültig: ${r.error}`);
  return r.value;
}

/**
 * Ergänzt fehlende Standardübungen (nicht bei gleichem Namen). Vorhandene bleiben unangetastet, damit eigene Änderungen
 * (Hinweis, Tempo …) nie von einem Update überschrieben werden.
 */
export async function addMissingStandard(db: WorkoutDb, start: readonly Exercise[] = START_EXERCISES): Promise<number> {
  return db.transaction('rw', db.exercises, async () => {
    // Bei jedem Start: Die Kennungen genügen, solange keine fehlt.
    const have = new Set(await db.exercises.toCollection().primaryKeys());
    const absent = start.filter((e) => !have.has(e.id));
    if (!absent.length) return 0;
    // Gibt es schon eine Übung mit diesem Namen (eigene „Sled Push“), kommt die Standardübung nicht dazu (E-166).
    const names = new Set((await db.exercises.toArray()).map((e: { name?: string }) => (e.name ?? '').trim().toLowerCase()));
    const missing = absent.filter((e) => !names.has(e.name.toLowerCase()));
    if (missing.length) await db.exercises.bulkAdd(missing);
    return missing.length;
  });
}

/** Liest alle Übungen und prüft jede gegen das Schema; Ungültiges wird gemeldet und ausgelassen, nie still übernommen. */
export async function loadExercises(db: WorkoutDb): Promise<Exercise[]> {
  return validRows(db, 'exercises', await db.exercises.toArray(), parseExercise);
}

export async function saveExercise(db: WorkoutDb, e: Exercise): Promise<void> {
  await db.exercises.put(checked(e, parseExercise, 'Übung'));
}

/** Ändert eine Übung auf dem gespeicherten Stand (Transaktion), damit schnelle Änderungen sich nicht überschreiben (B-060). */
export async function updateExercise(db: WorkoutDb, id: string, change: (e: Exercise) => Exercise): Promise<void> {
  await db.transaction('rw', db.exercises, async () => {
    const r = parseExercise(await db.exercises.get(id));
    if (!r.ok) throw new Error('Übung nicht gefunden');
    await db.exercises.put(checked(change(r.value), parseExercise, 'Übung'));
  });
}

/** Alle geänderten Standardübungen auf einmal zurück auf den Standard (E-274). */
export async function resetStandardExercises(db: WorkoutDb): Promise<void> {
  await db.transaction('rw', db.exercises, async () => {
    const all = validRows(db, 'exercises', await db.exercises.toArray(), parseExercise);
    await db.exercises.bulkPut(resetExercises(all, START_EXERCISES).map((e) => checked(e, parseExercise, 'Übung')));
  });
}

export async function deleteExercise(db: WorkoutDb, id: string): Promise<void> {
  await db.exercises.delete(id);
}

const parsePlace = (x: unknown) => parseWith(LocationSchema, x);
const parseBodyweight = (x: unknown) => parseWith(BodyweightSchema, x);
/** Bis E-152 der aktive Ort; nur noch für die Übernahme (E-154). */
const ACTIVE = 'activeLocation';
/** Ort-Chip der Listen (E-151): Kennung eines Ortes oder „all“; fehlt = alle Orte (E-154). */
const FILTER_PLACE = 'filterPlace';

export interface EquipmentData {
  /** Orte nach Name. */
  locations: Location[];
  /** Ort des Ort-Chips; undefined = alle Orte (E-151). */
  filterId: string | undefined;
  bodyweights: Bodyweight[];
}

export async function loadEquipment(db: WorkoutDb): Promise<EquipmentData> {
  const [rows, chip, bws] = await Promise.all([db.locations.toArray(), db.settings.get(FILTER_PLACE), db.bodyweights.toArray()]);
  const locations = validRows(db, 'locations', rows, parsePlace).sort((a, b) => a.name.localeCompare(b.name, 'de'));
  return {
    locations,
    filterId: locations.some((l) => l.id === chip?.value) ? chip?.value : undefined,
    bodyweights: validRows(db, 'bodyweights', bws, parseBodyweight),
  };
}

/** Speichert einen Ort geprüft (P-19). */
export async function savePlace(db: WorkoutDb, place: Location): Promise<void> {
  await db.locations.put(checked(place, parsePlace, 'Ort'));
}

/**
 * Ändert einen Ort auf dem aktuellen Stand der Datenbank (B-050): Schnelle Änderungen hintereinander rechnen nie mit
 * einem veralteten Ort und überschreiben sich nicht gegenseitig.
 */
export async function updatePlace(db: WorkoutDb, id: string, change: (place: Location) => Location): Promise<void> {
  await db.transaction('rw', db.locations, async () => {
    const r = parsePlace(await db.locations.get(id));
    if (!r.ok) throw new Error('Ort nicht gefunden');
    await db.locations.put(checked(change(r.value), parsePlace, 'Ort'));
  });
}

/** Eigenes Equipment umbenennen samt Verweisen an allen Orten und in Übungen, in einer Transaktion (E-165, B-074). */
export async function renameOwnGear(db: WorkoutDb, placeId: string, gearId: string, name: string): Promise<void> {
  await db.transaction('rw', db.locations, db.exercises, async () => {
    const locs = validRows(db, 'locations', await db.locations.toArray(), parsePlace);
    const exs = validRows(db, 'exercises', await db.exercises.toArray(), parseExercise);
    const out = renameOwnEverywhere(locs, exs, placeId, gearId, name);
    if (!out.locations.length) throw new Error('Equipment nicht gefunden');
    await db.locations.bulkPut(out.locations.map((l) => checked(l, parsePlace, 'Ort')));
    await db.exercises.bulkPut(out.exercises.map((e) => checked(e, parseExercise, 'Übung')));
  });
}

export async function deleteLocation(db: WorkoutDb, id: string): Promise<void> {
  await db.locations.delete(id);
}

/** Wahl des Ort-Chips; undefined = alle Orte. Bleibt, bis sie geändert wird (Spezifikation Start). */
export async function setFilterPlace(db: WorkoutDb, id: string | undefined): Promise<void> {
  await db.settings.put({ key: FILTER_PLACE, value: id ?? 'all' });
}

export async function saveBodyweight(db: WorkoutDb, b: Bodyweight): Promise<void> {
  await db.bodyweights.put(checked(b, parseBodyweight, 'Körpergewicht'));
}

/**
 * Alle Zeilen, die neueste zuerst. Vorwärts gelesen und dann gedreht: Rückwärts holen ältere Browser (Safari) jede Zeile
 * einzeln (E-299).
 */
async function newestFirst<T>(db: WorkoutDb, table: DataTable, index: string, parse: (x: unknown) => Parsed<T>): Promise<T[]> {
  return validRows(db, table, await db.table<unknown>(table).orderBy(index).toArray(), parse).reverse();
}

/** Eigene Workouts, zuletzt geänderte zuerst. Was sich nicht starten lässt, ist ein Entwurf, egal wie es gespeichert ist (B-254). */
export async function loadWorkouts(db: WorkoutDb): Promise<StoredWorkout[]> {
  const rows = await newestFirst(db, 'workouts', 'updatedAt', parseWorkout);
  return rows.map((w) => (w.status === 'saved' && problems(w).length ? { ...w, status: 'draft' } : w));
}

export async function saveWorkout(db: WorkoutDb, w: StoredWorkout): Promise<void> {
  await db.workouts.put(checked(w, parseWorkout, 'Workout'));
}

export async function deleteWorkout(db: WorkoutDb, id: string): Promise<void> {
  await db.transaction('rw', db.workouts, db.collections, async () => {
    await db.workouts.delete(id);
    await removeMembers(db, (member) => member === id);
  });
}

/** Eigene Sammlungen nach Name. */
export async function loadCollections(db: WorkoutDb): Promise<Collection[]> {
  return validRows(db, 'collections', await db.collections.toArray(), parseCollection).sort((a, b) => a.name.localeCompare(b.name, 'de'));
}

export async function saveCollection(db: WorkoutDb, c: Collection): Promise<void> {
  await db.collections.put(checked(c, parseCollection, 'Sammlung'));
}

/** Ändert auf dem gespeicherten Stand, damit schnelle Tipps sich nicht überschreiben (wie B-060). */
export async function updateCollection(db: WorkoutDb, id: string, change: (c: Collection) => Collection): Promise<void> {
  await db.transaction('rw', db.collections, async () => {
    const r = parseCollection(await db.collections.get(id));
    if (!r.ok) throw new Error('Sammlung nicht gefunden');
    await saveCollection(db, change(r.value));
  });
}

export async function deleteCollection(db: WorkoutDb, id: string): Promise<void> {
  await db.collections.delete(id);
}

/** Nimmt gelöschte Workouts aus allen eigenen Sammlungen. Unlesbare Zeilen bleiben, wie sie sind (B-158). */
export async function removeMembers(db: WorkoutDb, gone: (workoutId: string) => boolean): Promise<void> {
  await db.collections
    .filter((c) => parseCollection(c).ok && c.workouts.some(gone))
    .modify((c: Collection, ref: { value: Collection }) => {
      ref.value = { ...c, workouts: c.workouts.filter((id) => !gone(id)) };
    });
}

/** Gespeicherte Module nach Name (E-285). */
export async function loadModules(db: WorkoutDb): Promise<SavedModule[]> {
  const rows = validRows(db, 'modules', await db.modules.toArray(), parseSavedModule);
  return rows.sort((a, b) => a.module.title.localeCompare(b.module.title, 'de'));
}

/**
 * Gleicher Name ersetzt. Gesucht wird auf dem gespeicherten Stand (Transaktion), damit zweimal zugleich nicht zwei daraus macht (B-257).
 * Zurück kommt die Kennung, unter der es jetzt steht, und was vorher dort war.
 */
export async function saveModule(
  db: WorkoutDb,
  m: SavedModule,
): Promise<{ readonly id: string; readonly before: SavedModule | undefined }> {
  return db.transaction('rw', db.modules, async () => {
    const before = findNamed(await loadModules(db), m.module.title);
    const id = before?.id ?? m.id;
    await db.modules.put(checked({ ...m, id }, parseSavedModule, 'Modul'));
    return { id, before };
  });
}

/** Prüft den Namen wie `saveModule` auf dem gespeicherten Stand; Gelöschtes legt es nicht wieder an. */
export async function renameModule(db: WorkoutDb, id: string, name: string): Promise<void> {
  await db.transaction('rw', db.modules, async () => {
    const all = await loadModules(db);
    const m = all.find((x) => x.id === id);
    if (!m) throw new Error('Modul nicht gefunden');
    if ((findNamed(all, name) ?? m) !== m) throw new Error('Diesen Namen gibt es schon');
    await db.modules.put(checked(toSaved(id, m.module, name), parseSavedModule, 'Modul'));
  });
}

export async function deleteModule(db: WorkoutDb, id: string): Promise<void> {
  await db.modules.delete(id);
}

/** Verlauf, neueste Durchführung zuerst. */
export async function loadHistory(db: WorkoutDb): Promise<HistoryEntry[]> {
  return newestFirst(db, 'history', 'endedAt', parseHistoryEntry);
}

/** Eine Durchführung und die dabei bestätigten Gewichte und 1RM: alles oder nichts, in einer Transaktion (B-142). */
export async function saveFinished(
  db: WorkoutDb,
  r: HistoryEntry,
  exercises: readonly Exercise[],
  steps: readonly Step[] = [],
): Promise<Before> {
  return db.transaction('rw', db.exercises, db.history, db.workouts, db.plans, async () => {
    const before = (await db.exercises.bulkGet(exercises.map((e) => e.id))).flatMap((e) => e ?? []);
    await db.exercises.bulkPut(exercises.map((e) => checked(e, parseExercise, 'Übung')));
    await db.history.put(checked(r, parseHistoryEntry, 'Verlaufseintrag'));
    if (!steps.length) return { exercises: before, workouts: [], plans: [] };
    // „Nächstes Mal“ (E-288).
    const lib = byId(await loadExercises(db));
    const changed = await changeWorkout(db, r.workoutId, (w) => applyFitting(w, steps, lib), r.date, r.endedAt, r.planId);
    return { ...changed, exercises: before };
  });
}

/** Was vor einer Änderung dastand, für „Rückgängig“ (E-297). */
export interface Before {
  readonly exercises: readonly Exercise[];
  readonly workouts: readonly StoredWorkout[];
  readonly plans: readonly PlannedWorkout[];
}

/** Ändert das eigene Workout und seine Kopien ab einem Tag, nicht den gerade gemachten Plan. */
async function changeWorkout(
  db: WorkoutDb,
  id: string,
  change: <W extends Workout>(w: W) => W,
  from: string,
  now: number,
  donePlan?: string,
): Promise<Before> {
  const own = parseWorkout(await db.workouts.get(id));
  if (!own.ok) return { exercises: [], workouts: [], plans: [] };
  const next = change(own.value);
  if (next !== own.value) await db.workouts.put(checked({ ...next, updatedAt: now }, parseWorkout, 'Workout'));
  const plans: PlannedWorkout[] = [];
  for (const row of await db.plans.where('date').aboveOrEqual(from).toArray()) {
    const p = parsePlannedWorkout(row);
    if (!p.ok || p.value.workout.id !== id || p.value.id === donePlan) continue;
    const workout = change(p.value.workout);
    if (workout === p.value.workout) continue;
    await db.plans.put(checked({ ...p.value, workout }, parsePlannedWorkout, 'Geplantes Workout'));
    plans.push(p.value);
  }
  return { exercises: [], workouts: next === own.value ? [] : [own.value], plans };
}

/** Zurück auf einen früheren Stand (E-297), auch in Plänen ab `today`, die noch wie das Workout sind. */
export async function takeBack(db: WorkoutDb, id: string, then: Workout, today: string, now: number): Promise<Before> {
  return db.transaction('rw', db.workouts, db.plans, async () => {
    const own = parseWorkout(await db.workouts.get(id));
    if (!own.ok) throw new Error('Workout nicht gefunden');
    const same = (w: Workout) => {
      const { list, rebuilt } = changesBetween(own.value, w);
      return !list.length && !rebuilt;
    };
    return changeWorkout(db, id, (w) => (same(w) && backTo(w, then)) || w, today, now);
  });
}

/** „Rückgängig“: stellt hin, was vorher dastand. Inzwischen Gelöschtes bleibt gelöscht, von einer Übung kommen nur die Arbeitsgewichte zurück. */
export async function restoreBefore(db: WorkoutDb, { exercises, workouts, plans }: Before): Promise<void> {
  await db.transaction('rw', db.exercises, db.workouts, db.plans, async () => {
    for (const w of workouts) if (await db.workouts.get(w.id)) await db.workouts.put(w);
    for (const p of plans) if (await db.plans.get(p.id)) await db.plans.put(p);
    for (const { id, weights, bwTotals } of exercises) {
      const now = await db.exercises.get(id);
      if (!now) continue;
      const { weights: _, bwTotals: __, ...rest } = now;
      await db.exercises.put(
        checked({ ...rest, ...(weights ? { weights } : {}), ...(bwTotals ? { bwTotals } : {}) }, parseExercise, 'Übung'),
      );
    }
  });
}

/** Ändert einen Eintrag auf dem gespeicherten Stand (E-180). */
export async function updateHistoryEntry(db: WorkoutDb, id: string, change: (e: HistoryEntry) => HistoryEntry): Promise<void> {
  await db.transaction('rw', db.history, async () => {
    const r = parseHistoryEntry(await db.history.get(id));
    if (!r.ok) throw new Error('Verlaufseintrag nicht gefunden');
    await db.history.put(checked(change(r.value), parseHistoryEntry, 'Verlaufseintrag'));
  });
}

export async function deleteHistoryEntry(db: WorkoutDb, id: string): Promise<void> {
  await db.history.delete(id);
}

/** Geplante Workouts nach Tag. */
export async function loadPlans(db: WorkoutDb): Promise<PlannedWorkout[]> {
  return validRows(db, 'plans', await db.plans.orderBy('date').toArray(), parsePlannedWorkout);
}

export async function savePlan(db: WorkoutDb, p: PlannedWorkout): Promise<void> {
  await db.plans.put(checked(p, parsePlannedWorkout, 'Geplantes Workout'));
}

/** Ändert einen Plan auf dem gespeicherten Stand (E-183); einen entfernten legt es nicht wieder an. */
export async function updatePlan(db: WorkoutDb, id: string, change: (p: PlannedWorkout) => PlannedWorkout): Promise<void> {
  await db.transaction('rw', db.plans, async () => {
    const r = parsePlannedWorkout(await db.plans.get(id));
    if (!r.ok) throw new Error('Geplantes Workout nicht gefunden');
    await db.plans.put(checked(change(r.value), parsePlannedWorkout, 'Geplantes Workout'));
  });
}

export async function deletePlan(db: WorkoutDb, id: string): Promise<void> {
  await db.plans.delete(id);
}

export async function loadGoals(db: WorkoutDb): Promise<WeekGoals[]> {
  return validRows(db, 'goals', await db.goals.toArray(), parseWeekGoals);
}

/** Alle Wochen oder keine (E-325); ohne Namen und Ziele bleibt kein Eintrag. */
export async function saveGoals(db: WorkoutDb, weeks: readonly WeekGoals[]): Promise<void> {
  const rows = weeks.filter((g) => !isBlank(g)).map((g) => checked(g, parseWeekGoals, 'Wochenziel'));
  await db.transaction('rw', db.goals, async () => {
    await db.goals.bulkPut(rows);
    await db.goals.bulkDelete(weeks.filter(isBlank).map((g) => g.week));
  });
}

/** Ändert nur die Namen der Wochen (Montag → Name) und gibt die alten zurück; alle oder keiner (E-310). */
export async function renameWeeks(db: WorkoutDb, names: ReadonlyMap<string, string | undefined>): Promise<Map<string, string | undefined>> {
  return db.transaction('rw', db.goals, async () => {
    const old = await Promise.all(
      [...names.keys()].map(async (week) => {
        const row = await db.goals.get(week);
        return row ? checked(row, parseWeekGoals, 'Wochenziel') : emptyGoals(week);
      }),
    );
    const next = old.map((g) => named(g, names.get(g.week)));
    await saveGoals(db, next);
    return new Map(old.map((g) => [g.week, g.atp]));
  });
}
