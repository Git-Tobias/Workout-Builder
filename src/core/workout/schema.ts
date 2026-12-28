// Gespeicherte Workouts (Doku 15). Das Modell ist das des Timers; hier kommt die Prüfung beim Lesen dazu.
import { MAX_KG, MAX_TEMPO } from '../library/exercise';
import { type Parsed, parseWith } from '../parse';
import * as z from '../schema';
import { EXTRA_TYPES, TARGET_RPES, TEMPO_KINDS, type Workout } from '../timer/model';

/** Längste Gerätebeschriftung eines Eintrags (B-057). */
export const EQUIP_LABEL_MAX = 240;

/** Grenzen eines Workouts; der Editor nimmt nicht mehr an, als sich speichern lässt (B-110, B-111). */
export const MAX_MODULES = 20;
export const MAX_ENTRIES = 40;
export const MAX_SCHEMA = 50;
export const MAX_ROUNDS = 200;
export const MAX_NAME = 80;
/** Eigener Titel eines Moduls, zugleich der Name eines gespeicherten (E-285). */
export const MAX_TITLE = 60;
/** So viele Gewichte je Runde kennt ein Eintrag; danach bleibt es beim letzten. */
export const MAX_STEPS = 50;

const id = z.string().check(z.minLength(1), z.maxLength(64));
const sec = z.number().check(z.int(), z.gte(0), z.lte(24 * 3600));
const rounds = z.number().check(z.int(), z.gte(1), z.lte(MAX_ROUNDS));
const measure = z.enum(['reps', 'seconds', 'calories', 'meters']);

const DoseSchema = z.discriminatedUnion('mode', [
  z.object({ mode: z.literal('schema'), factor: z.number().check(z.gt(0), z.lte(10)) }),
  z.object({ mode: z.literal('fixed'), value: z.number().check(z.gt(0), z.lte(100000)) }),
  z.object({ mode: z.literal('max') }),
]);

const LoadSchema = z.object({
  range: z.exactOptional(z.enum(['Heavy', 'Moderate', 'Light', 'Volume'])),
  fromRange: z.exactOptional(z.literal(true)),
  byRpe: z.exactOptional(z.literal(true)),
  kg: z.exactOptional(z.number().check(z.gt(0), z.lte(MAX_KG))),
  kind: z.exactOptional(z.enum(['external', 'added', 'assist', 'bodyweight'])),
  count: z.exactOptional(z.number().check(z.int(), z.gte(1), z.lte(4))),
  via: z.exactOptional(z.enum(EXTRA_TYPES)),
  gearId: z.exactOptional(z.string().check(z.minLength(1), z.maxLength(80))),
  total: z.exactOptional(z.number().check(z.gt(0), z.lte(MAX_KG))),
  want: z.exactOptional(z.number().check(z.gt(0), z.lte(MAX_KG))),
});

/** Gerät samt Zusatz, z. B. „Pull-up Bar + Rot + Gelb“ (E-156); länger kürzt die Beschriftung (B-057). */
const equipment = z.exactOptional(z.string().check(z.maxLength(EQUIP_LABEL_MAX)));

const RampSchema = z.object({
  by: z.number().check(z.gte(-MAX_KG), z.lte(MAX_KG)),
  steps: z.array(z.object({ load: LoadSchema, equipment })).check(z.maxLength(MAX_STEPS)),
});

/** Kürzer wäre neben der Runde kein Platz (E-264). */
export const MIN_INSERT_SEC = 30;
const InsertSchema = z.object({ everySec: z.number().check(z.gte(MIN_INSERT_SEC), z.lte(3600)), sec: z.exactOptional(sec) });

const EntrySchema = z.object({
  id,
  exerciseId: z.exactOptional(id),
  name: z.string().check(z.minLength(1), z.maxLength(MAX_NAME)),
  measure,
  dose: DoseSchema,
  load: z.exactOptional(LoadSchema),
  ramp: z.exactOptional(RampSchema),
  insert: z.exactOptional(InsertSchema),
  equipment,
  sides: z.exactOptional(z.enum(['sequential', 'alternating', 'perRound'])),
  side: z.exactOptional(z.enum(['L', 'R'])),
  prepSec: z.exactOptional(sec),
  cue: z.exactOptional(z.string().check(z.maxLength(140))),
  note: z.exactOptional(z.string().check(z.maxLength(140))),
  target: z.exactOptional(z.object({ kind: z.enum(TEMPO_KINDS), per10: z.number().check(z.gt(0), z.lte(MAX_TEMPO)) })),
  rpe: z.exactOptional(z.literal(TARGET_RPES)),
});

const FormatSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('forTime'), rounds, capSec: z.exactOptional(sec), roundRestSec: z.exactOptional(sec) }),
  z.object({ kind: z.literal('amrap'), durationSec: sec }),
  z.object({ kind: z.literal('amrapUntilCap') }),
  z.object({ kind: z.literal('everyX'), intervalSec: sec, rounds, turns: z.exactOptional(z.literal(true)) }),
  z.object({
    kind: z.literal('intervals'),
    workSec: sec,
    restSec: sec,
    rounds,
    stepSec: z.exactOptional(z.number().check(z.int(), z.gte(-3600), z.lte(3600))),
    skipLastRest: z.boolean(),
  }),
  z.object({ kind: z.literal('rest'), durationSec: sec }),
]);

const TransitionSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('direct') }),
  z.object({ kind: z.literal('rest'), sec }),
  z.object({ kind: z.literal('countdown'), sec }),
]);

export const ModuleSchema = z.object({
  id,
  role: z.string().check(z.maxLength(40)),
  title: z.string().check(z.maxLength(MAX_TITLE)),
  format: FormatSchema,
  schema: z.exactOptional(z.array(z.number().check(z.gt(0), z.lte(10000))).check(z.minLength(1), z.maxLength(MAX_SCHEMA))),
  entries: z.array(EntrySchema).check(z.maxLength(MAX_ENTRIES)),
  transition: TransitionSchema,
});

const workoutShape = {
  id,
  name: z.string().check(z.maxLength(MAX_NAME)),
  description: z.exactOptional(z.string().check(z.maxLength(1000))),
  modules: z.array(ModuleSchema).check(z.maxLength(MAX_MODULES)),
  /** Ort des Workouts (E-154); fehlt = kein Ort. */
  place: z.exactOptional(z.string().check(z.minLength(1))),
};

/** Ein Workout, wie der Timer es bekommt; auch der Stand eines laufenden Workouts wird damit geprüft. */
export const WorkoutSchema = z.object({ ...workoutShape, today: z.exactOptional(z.enum(['lighter', 'heavier'])) });
export const parseWorkout = (x: unknown): Parsed<Workout> => parseWith(WorkoutSchema, x);

export const StoredWorkoutSchema = z.object({
  ...workoutShape,
  /** Entwurf (Autosave) oder in der Bibliothek gespeichert (Doku 15 „Damit es schnell geht“). */
  status: z.enum(['draft', 'saved']),
  updatedAt: z.number(),
  v: z.literal(1),
});

/** Workout des Timers plus Status und Zeitstempel; das Schema oben prüft genau diese Form. */
export type StoredWorkout = Workout & { readonly status: 'draft' | 'saved'; readonly updatedAt: number; readonly v: 1 };

export const parseStoredWorkout = (x: unknown): Parsed<StoredWorkout> => parseWith(StoredWorkoutSchema, x);

/** Der Timer braucht nur das Workout; Status und Zeitstempel bleiben in der Bibliothek. */
export function toWorkout(s: StoredWorkout): Workout {
  const { status: _s, updatedAt: _u, v: _v, ...w } = s;
  return w;
}
