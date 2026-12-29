// Übungs-Steckbrief (Doku 12, E-047, E-048).
import { cached } from '../cached';
import { daysBetween } from '../calendar/dates';
import { type Parsed, parseWith } from '../parse';
import { RANGES } from '../rules/ranges';
import * as z from '../schema';
import { EXTRA_TYPES, type ExtraType, type Measure, type SideFlow, TEMPO_KINDS, type TempoKind } from '../timer/model';
import { VideoSchema } from './video';

/** Die neun Bewegungsmuster; Push und Pull werden immer mit Richtung gespeichert (Doku 13, E-021, E-025). */
export const PATTERNS = ['squat', 'lunge', 'hinge', 'pushH', 'pushV', 'pullH', 'pullV', 'core', 'carry', 'gait', 'jump'] as const;
export type Pattern = (typeof PATTERNS)[number];

/** Muster ohne Richtung: So werden sie gezählt, gefiltert und als Wochenziel gesetzt (Doku 13). */
export const PATTERN_FAMILIES = ['squat', 'lunge', 'hinge', 'push', 'pull', 'core', 'carry', 'gait', 'jump'] as const;
export type PatternFamily = (typeof PATTERN_FAMILIES)[number];

/** Tag-Kategorie „Body Focus“ (E-169): welche Körperregionen die Übung trainiert, die wichtigste zuerst (E-193). */
export const BODY_FOCUS = ['upper', 'lower', 'full', 'core'] as const;
export type BodyFocus = (typeof BODY_FOCUS)[number];
/** Full schließt die anderen ein und steht deshalb allein. */
const validFocus = (list: readonly BodyFocus[]): boolean =>
  list.length > 0 && new Set(list).size === list.length && (list.length === 1 || !list.includes('full'));

/**
 * Tag-Kategorie „Kategorie“ (E-278): wofür eine Übung gut ist. „Ohne Sprünge“ steht nicht dabei, das folgt aus dem Muster
 * Jump (`fitsCategories`), also muss es niemand pflegen.
 */
export const EXERCISE_CATEGORIES = ['warmup', 'mobility', 'skill', 'explosive', 'grip'] as const;
export type ExerciseCategory = (typeof EXERCISE_CATEGORIES)[number];

export function familyOf(p: Pattern): PatternFamily {
  if (p === 'pushH' || p === 'pushV') return 'push';
  if (p === 'pullH' || p === 'pullV') return 'pull';
  return p;
}

/** Die Muster einer Familie: Push H und Push V, sonst nur sie selbst. */
export const patternsOf = (f: PatternFamily): readonly Pattern[] => PATTERNS.filter((p) => familyOf(p) === f);

/** Die Richtungen eines Musters, bei Push und Pull horizontal und vertikal (E-268); die übrigen haben keine. */
export const directionsOf = (f: PatternFamily): readonly Pattern[] => (f === 'push' || f === 'pull' ? patternsOf(f) : []);

/** Muster ohne Richtung, bei denen eine Übung mit Wdh und Einheiten voll zählt (E-204): Thruster = Squat und Push. */
export const countedFamilies = (e: Pick<Exercise, 'patterns'>): readonly PatternFamily[] => countedPatterns(e).map(familyOf);

/** Wie `countedFamilies` mit Richtung. Ältere Übungen können noch beide haben (E-268): Dann zählt nur die erste, sonst zählte eine Menge doppelt (E-203). */
export const countedPatterns = ({ patterns }: Pick<Exercise, 'patterns'>): readonly Pattern[] =>
  patterns.filter((p, i) => patterns.findIndex((q) => familyOf(q) === familyOf(p)) === i);

/** Muster in fester Reihenfolge, damit dieselbe Wahl immer gleich gespeichert ist (P-29). */
export const sortedPatterns = (list: readonly Pattern[]): Pattern[] => PATTERNS.filter((p) => list.includes(p));

/** Geräte als feste Schlüssel; die Namen stehen in i18n/de.ts. */
export const EQUIPMENT = [
  'kettlebell',
  'dumbbell',
  'barbell',
  'pullupBar',
  'rings',
  'jumpRope',
  'box',
  'wallBall',
  'medBall',
  'slamBall',
  'sandbag',
  'climbingRope',
  'ghd',
  'parallettes',
  'dipBar',
  'rower',
  'airbike',
  'skiErg',
  'bikeErg',
  'sled',
  'bench',
  'rack',
  'run',
] as const;
export type Equipment = (typeof EQUIPMENT)[number];

/** Namen des Standard-Equipments, englisch wie die Übungen (E-154); keine Übersetzung, darum hier im Kern. */
export const EQUIPMENT_NAME: Record<Equipment, string> = {
  kettlebell: 'Kettlebell',
  dumbbell: 'Dumbbell',
  barbell: 'Barbell',
  pullupBar: 'Pull-up Bar',
  rings: 'Rings',
  jumpRope: 'Jump Rope',
  box: 'Plyo Box',
  wallBall: 'Wall Ball',
  medBall: 'Medicine Ball',
  slamBall: 'Slam Ball',
  sandbag: 'Sandbag',
  climbingRope: 'Climbing Rope',
  ghd: 'GHD',
  parallettes: 'Parallettes',
  dipBar: 'Dip Bar',
  rower: 'Rower',
  airbike: 'Airbike',
  skiErg: 'SkiErg',
  bikeErg: 'BikeErg',
  sled: 'Sled',
  bench: 'Bench',
  rack: 'Squat Rack',
  run: 'Running',
};

/** Heißt eigenes Equipment wie Standard-Equipment („sled“), ist es dieses Gerät (E-166, B-075). */
export const standardFor = (name: string): Equipment | undefined =>
  EQUIPMENT.find((e) => EQUIPMENT_NAME[e].toLowerCase() === name.trim().toLowerCase());

/**
 * Gerät einer Übung (E-165): Standard-Equipment oder eigenes Equipment unter seinem Namen („own:Sled“). Gleicher Name =
 * dasselbe Gerät, an jedem Ort; es gibt keine eigene Liste dafür.
 */
export type OwnKind = `own:${string}`;
export type Kind = Equipment | OwnKind;
const OWN = 'own:';
export const ownKind = (name: string): OwnKind => `${OWN}${name.trim()}`;
export const isOwnKind = (k: string): k is OwnKind => k.startsWith(OWN);
export const ownName = (k: OwnKind): string => k.slice(OWN.length);
/**
 * Schlüssel eines Geräts: eigene Namen ohne Groß- und Kleinschreibung, ein eigener Name wie Standard-Equipment ist
 * dieses („own:sled“ = „sled“, E-166, B-079). Nimmt auch Arten von Equipment ohne Übungsart („vest“) unverändert.
 */
export const kindKey = (k: string): string => {
  if (!isOwnKind(k)) return k;
  const name = ownName(k);
  return standardFor(name) ?? `${OWN}${name.trim().toLowerCase()}`;
};

/** Dasselbe Gerät? Über `kindKey`, in beide Richtungen. */
export const sameKind = (a: Kind, b: Kind): boolean => a === b || kindKey(a) === kindKey(b);
const isKind = (v: unknown): v is Kind =>
  typeof v === 'string' &&
  ((EQUIPMENT as readonly string[]).includes(v) || (isOwnKind(v) && v.length > OWN.length && v.length <= OWN.length + 40));
export const KindSchema = z.custom<Kind>(isKind);

/** Messarten mit Tempo; Sekunden haben keins (E-159). */
export const TEMPO_MEASURES = ['reps', 'calories', 'meters'] as const satisfies readonly Measure[];
export type TempoMeasure = (typeof TEMPO_MEASURES)[number];
export const hasTempo = (m: Measure): m is TempoMeasure => m !== 'seconds';

/** Einheit, in der ein Tempo im Workout zählt (E-160). */
export const measureOfKind = (k: TempoKind): TempoMeasure => {
  if (k === 'reps') return 'reps';
  return k === 'calories' || k === 'calHour' ? 'calories' : 'meters';
};
/** Zusammengehörige Tempi: je Einheit ist höchstens eins wählbar (E-169). */
export const kindsOfMeasure = (m: TempoMeasure): TempoKind[] => TEMPO_KINDS.filter((k) => measureOfKind(k) === m);
const validTempi = (t: readonly TempoKind[]): boolean => new Set(t.map(measureOfKind)).size === t.length;
const SIDE_FLOWS = ['sequential', 'alternating', 'perRound'] as const satisfies readonly SideFlow[];

/** Schwerste Last, die sich eintragen lässt; gilt überall gleich. */
export const MAX_KG = 500;
const kg = z.number().check(z.gt(0), z.lte(MAX_KG));
export const MAX_REPS_LIMIT = 999;
const maxReps = z.number().check(z.int(), z.gte(1), z.lte(MAX_REPS_LIMIT));
/** Zeichen in Beschreibung und Bewegungsstandard (E-305). */
export const MAX_DESCRIPTION = 400;
/** Ein Wert je Arbeitsgewicht-Bereich, jeder optional. */
const perRange = <T>(t: z.Schema<T>) => z.partialRecord(z.enum(RANGES), t);
/** Größtes speicherbares Tempo je 10 s. */
export const MAX_TEMPO = 200;
const tempoValue = z.number().check(z.gt(0), z.lte(MAX_TEMPO));

/** Schema der gespeicherten Übung. Alles, was aus der Datenbank, einem Import oder dem Sync kommt, läuft hier durch (Doku 16). */
export const ExerciseSchema = z.object({
  /** Feste Kennung; Standardübungen haben lesbare Kennungen („kb-swing“), eigene zufällige. */
  id: z.string().check(z.minLength(1)),
  /** Englischer Name wie in Liftosaur (E-023). */
  name: z.string().check(z.minLength(1), z.maxLength(80)),
  aliases: z.optional(z.array(z.string())),
  /** Bewegungsmuster, jedes zählt voll (E-204); leer bei Ergometern (E-027). */
  patterns: z.array(z.enum(PATTERNS)).check(z.refine((l) => new Set(l).size === l.length, 'Kein Muster doppelt.')),
  /** Gewählte Tempi, das erste ist der Standard (E-160); je Einheit höchstens eins (E-169). Leer = nur nach Zeit. */
  tempi: z.array(z.enum(TEMPO_KINDS)).check(z.refine(validTempi, 'Je Einheit höchstens ein Tempo.')),
  /** Eigene Wahl des Body Focus (E-169), Hauptfokus zuerst (E-193); fehlt = Vorschlag aus den Mustern (`focusOf`). */
  focus: z.exactOptional(z.array(z.enum(BODY_FOCUS)).check(z.refine(validFocus, 'Body Focus ohne Doppelte, Full nur allein.'))),
  /** Kategorien in fester Reihenfolge (E-278); fehlt = keine. Geschrieben über `withCategories`. */
  categories: z.exactOptional(
    z.array(z.enum(EXERCISE_CATEGORIES)).check(z.refine((l) => l.length > 0 && new Set(l).size === l.length, 'Keine Kategorie doppelt.')),
  ),
  equipment: z.optional(KindSchema),
  /** Weiteres Equipment, das die Übung braucht, ohne Gewicht, z. B. Plyo Box beim DB Step-up (E-165), Barbell beim Bar Facing Burpee (E-245). */
  second: z.exactOptional(KindSchema),
  /** Nur bei eigenem Equipment: hat es Gewichte? Folgt der Wahl „Gewichte“ am Ort (E-165, E-166). */
  ownWeights: z.exactOptional(z.boolean()),
  /** Gleichzeitig benötigte Geräte, z. B. 2 bei Double KB (E-127). */
  equipmentCount: z.number().check(z.int(), z.gte(1), z.lte(4)),
  unilateral: z.boolean(),
  /** Vorwahl des Seitenablaufs neuer Einträge (E-127); gewählt wird er nur im Editor (E-169). */
  sides: z.optional(z.enum(SIDE_FLOWS)),
  /** Grundtempo je Messart in Wdh, Cal oder m je 10 s (E-099, E-100, E-159); fehlt eine Messart, gilt der Vorschlag. */
  tempo: z.partialRecord(z.enum(TEMPO_MEASURES), tempoValue),
  /** Dauerhafter Hinweis, im Workout klein bei der Übung (E-049). */
  cue: z.optional(z.string().check(z.maxLength(140))),
  /** Ausführung (E-305): kurze Beschreibung, Bewegungsstandard mit einem Punkt je Zeile, YouTube-Video. */
  description: z.exactOptional(z.string().check(z.maxLength(MAX_DESCRIPTION))),
  standard: z.exactOptional(z.string().check(z.maxLength(MAX_DESCRIPTION))),
  video: z.exactOptional(VideoSchema),
  /** 1RM je Hand bzw. Gerät, selbst eingegeben (E-075), mit Datum (ISO). Weitere Referenzwerte folgen (E-022). */
  oneRm: z.optional(z.object({ kg, date: z.string() })),
  /** Vier Arbeitsgewichte in kg je Gerät (E-071, E-075); nur bei Geräten mit Gewicht (E-159). */
  weights: z.optional(perRange(kg)),
  /** Eigenes Tempo je Messart und Bereich; fehlt ein Wert, gilt der Vorschlag aus dem Grundtempo (E-099, E-159). */
  tempoByRange: z.optional(z.partialRecord(z.enum(TEMPO_MEASURES), perRange(tempoValue))),
  /** Zusatz, der zu dieser Körpergewichtsübung passt (E-157); nur diese bietet der Editor an. Fehlt = keiner. */
  extras: z.exactOptional(z.array(z.enum(EXTRA_TYPES))),
  /** Körperanteil in %, den die Übung bewegt (E-157), nur zum Rechnen; fehlt = 100. */
  bodyPct: z.exactOptional(z.number().check(z.int(), z.gte(5), z.lte(100))),
  /** BW-Arbeitsgewichte als Gesamtlast je Bereich (E-157, E-158): Körpergewicht × Anteil ± Zusatz; der Zusatz folgt dem Körpergewicht. */
  bwTotals: z.exactOptional(perRange(kg)),
  /** 1RM bei Körpergewicht als Gesamtlast (E-175); eigenes Feld, damit ein Wechsel des Equipments es nicht umdeutet. */
  bwOneRm: z.exactOptional(z.object({ kg, date: z.string() })),
  /** Max-Wdh am Stück nur mit Körpergewicht, bei einseitigen Übungen je Seite (E-267). */
  maxReps: z.exactOptional(z.object({ reps: maxReps, date: z.string() })),
  /** Frühere Werte mit ihrem Tag, der älteste zuerst (E-290); geschrieben nur über `withRecord`. */
  pastOneRm: z.exactOptional(z.array(z.object({ kg, date: z.string() }))),
  pastBwOneRm: z.exactOptional(z.array(z.object({ kg, date: z.string() }))),
  pastMaxReps: z.exactOptional(z.array(z.object({ reps: maxReps, date: z.string() }))),
  /** Favorit (E-279); der Feldname bleibt, damit Gespeichertes ohne Umstellung gilt (E-308). */
  mine: z.exactOptional(z.literal(true)),
  source: z.enum(['standard', 'own']),
  /** Schema-Version des gespeicherten Objekts (Doku 16, Regeln fürs Modell). */
  v: z.literal(1),
});

export type Exercise = z.Infer<typeof ExerciseSchema>;

/** Geräte mit Gewicht: die Übung hat Arbeitsgewichte (E-159). */
const WEIGHTED: ReadonlySet<Equipment> = new Set([
  'kettlebell',
  'dumbbell',
  'barbell',
  'wallBall',
  'medBall',
  'slamBall',
  'sandbag',
  'sled',
]);
/** Ergometer: weder Gewicht noch Zusatz, nur Tempo (E-159). */
const ERGOMETERS: ReadonlySet<Equipment> = new Set(['rower', 'airbike', 'skiErg', 'bikeErg']);
const ENDURANCE: ReadonlySet<string> = new Set([...ERGOMETERS, 'run']);

/**
 * Ausdauer: Ergometer und Laufen (E-173). Man arbeitet mit beiden Seiten, darum gibt es kein „Einseitig“; sonst gilt
 * dasselbe wie für alle (E-174). Eigenes Equipment namens „Rower“ ist der Rower (E-166, B-087).
 */
export const isEndurance = (e: Pick<Exercise, 'equipment'>): boolean => !!e.equipment && ENDURANCE.has(kindKey(e.equipment));

/** Bietet der Editor die Wahl des Seitenablaufs an (E-169)? Bei Ausdauer nie, auch wenn es gespeichert ist (E-173). */
export const isUnilateral = (e: Pick<Exercise, 'equipment' | 'unilateral'>): boolean => e.unilateral && !isEndurance(e);

/** Was die Last einer Übung ausmacht; folgt allein aus dem Gerät (E-159). */
export type LoadKind = 'weights' | 'body' | 'none';

type LoadOf = Pick<Exercise, 'equipment' | 'ownWeights'>;

export function loadKindOf(e: LoadOf): LoadKind {
  const q = e.equipment;
  if (q && isOwnKind(q)) return e.ownWeights ? 'weights' : 'body';
  if (q && WEIGHTED.has(q)) return 'weights';
  if (q && ERGOMETERS.has(q)) return 'none';
  return 'body';
}

export const hasWeights = (e: LoadOf): boolean => loadKindOf(e) === 'weights';

/** „Anzahl gleichzeitig“ (E-127) nur bei Equipment mit Gewichten; eigenes kann an jedem Ort welche bekommen (E-174). */
export function isCountable(e: Pick<Exercise, 'equipment'>): boolean {
  const k = kindKey(e.equipment ?? '');
  return isOwnKind(k) || (WEIGHTED as ReadonlySet<string>).has(k);
}

/** Zusatz, der zur Übung passt; nur Körpergewichtsübungen haben einen (E-157, E-159). */
export const extrasOf = (e: LoadOf & Pick<Exercise, 'extras'>): readonly ExtraType[] => (loadKindOf(e) === 'body' ? (e.extras ?? []) : []);

/** Einheiten der gewählten Tempi, Standard zuerst (E-160). */
export const tempoMeasuresOf = (e: Pick<Exercise, 'tempi'>): TempoMeasure[] => e.tempi.map(measureOfKind);

/** Messarten im Editor: die Einheiten der Tempi und immer Zeit (E-160). */
export const measuresOf = (e: Pick<Exercise, 'tempi'>): Measure[] => [...tempoMeasuresOf(e), 'seconds'];

/** Messart neuer Einträge: die Einheit des Standard-Tempos, ohne Tempo Zeit. */
export const standardMeasureOf = (e: Pick<Exercise, 'tempi'>): Measure => tempoMeasuresOf(e)[0] ?? 'seconds';

/** Wählbare Ziel-Tempi eines Eintrags: die Tempi außer Wdh; ein gespeichertes bleibt wählbar (B-066). */
export function targetKindsOf(e: Pick<Exercise, 'tempi'> | undefined, current?: TempoKind): TempoKind[] {
  const list: TempoKind[] = (e?.tempi ?? []).filter((k) => k !== 'reps');
  return current && !list.includes(current) ? [current, ...list] : list;
}

/** Das gewählte Tempo einer Einheit, z. B. „split500“ für Meter beim Rudern. */
export const kindOf = (e: Pick<Exercise, 'tempi'>, m: Measure): TempoKind | undefined => e.tempi.find((k) => measureOfKind(k) === m);

/** Bereiche Heavy bis Volume (E-071, E-157): mit Gewichten oder mit Zusatz bei Körpergewicht, ohne Ausnahme (E-174). */
export const hasRanges = (e: LoadOf & Pick<Exercise, 'extras'>): boolean => hasWeights(e) || extrasOf(e).length > 0;

/** Folgt der Zusatz dem Körpergewicht (Gesamtlast, E-158)? */
export const followsBody = (e: LoadOf): boolean => loadKindOf(e) === 'body';

/** 1RM der Übung: je Hand bzw. Stück, bei Körpergewicht die Gesamtlast (E-175). */
export const oneRmOf = (e: LoadOf & Pick<Exercise, 'oneRm' | 'bwOneRm'>): Exercise['oneRm'] => (hasWeights(e) ? e.oneRm : e.bwOneRm);

/** Ein 1RM und Max-Wdh gelten zwölf Wochen, danach fragt der Steckbrief nach (E-109, E-267). */
export const isOld = (date: string, today: string): boolean => daysBetween(date, today) > 84;

/** Wert nach „Übernehmen“: Derselbe behält sein Datum; war er veraltet, ist er damit bestätigt und zählt ab heute (E-258). */
const dated = <T extends { readonly date: string }>(old: T | undefined, next: T, same: boolean): T =>
  old && same && !isOld(old.date, next.date) ? old : next;
export const oneRmFrom = (old: Exercise['oneRm'], kg: number, today: string): NonNullable<Exercise['oneRm']> =>
  dated(old, { kg, date: today }, old?.kg === kg);
export const maxRepsFrom = (old: Exercise['maxReps'], reps: number, today: string): NonNullable<Exercise['maxReps']> =>
  dated(old, { reps, date: today }, old?.reps === reps);

/** Gibt es etwas zur Ausführung zu zeigen (E-305)? */
export const hasHowTo = (e: Pick<Exercise, 'description' | 'standard' | 'video' | 'cue'>): boolean =>
  !!(e.description || e.standard || e.video || e.cue);

/** Zählt die Übung Wdh? Nur dann sagen die Wdh der Bereiche und das 1RM etwas (E-174). */
export const countsReps = (e: Pick<Exercise, 'tempi'>): boolean => e.tempi.includes('reps');

/** Hat die Übung Max-Wdh? Mit Gewicht hingen sie am Gewicht, das sagt das 1RM (E-267). */
export const takesMaxReps = (e: LoadOf & Pick<Exercise, 'tempi'>): boolean => followsBody(e) && countsReps(e);

/** Liest unbekannte Daten als Übung; Ungültiges wird gemeldet statt still übernommen. */
export const parseExercise = (x: unknown): Parsed<Exercise> => parseWith(ExerciseSchema, x);

/** Übungen nach Kennung; je Liste nur einmal gebaut, weil fast jede Rechnung danach fragt. */
export const byId = cached((list: readonly Exercise[]): ReadonlyMap<string, Exercise> => new Map(list.map((e) => [e.id, e])));
