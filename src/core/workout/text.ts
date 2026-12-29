// Workout als Text (E-067, Doku 15 „Schnelleingabe als Text“): Tobis Schreibweise lesen und schreiben.
// Lesen ist bewusst nachsichtig (Deutsch und Englisch, Mehrzahl, Groß/klein); was unklar bleibt, zeigt der
// Editor zur Kontrolle. Die Schlüsselwörter sind Teil der Schreibweise, keine Oberflächentexte.
import type { Location } from '../equipment/location';
import { type Exercise, hasWeights, MAX_KG, MAX_TEMPO, standardMeasureOf, tempoMeasuresOf } from '../library/exercise';
import { findExercise, similarExercises } from '../library/match';
import { fromPace, paceUnit, toPace } from '../rules/pace';
import { allowsInsert, insertOf, MIN_WORK_SEC, resolveDose, roundRest, workSteps } from '../timer/dose';
import { formatClock } from '../timer/format';
import {
  type DoseSpec,
  type Entry,
  type ExtraType,
  type Format,
  type Load,
  type Measure,
  type Module,
  type SideFlow,
  TARGET_RPES,
  type Target,
  type TempoKind,
  type Workout,
  type WorkRange,
} from '../timer/model';
import { align } from './align';
import { keepRange, sameLoad } from './body';
import {
  allowsSchema,
  asInsert,
  defaultDose,
  defaultFormat,
  entryFrom,
  entryLoad,
  followedRange,
  isOpenRpe,
  MAX_WORK_SEC,
  newModule,
  startRange,
  targetKg,
  usesLoad,
  withInsertLast,
  withRpe,
  withSchema,
  withSteps,
} from './edit';
import { MAX_ENTRIES, MAX_MODULES, MAX_NAME, MAX_ROUNDS, MAX_SCHEMA, MAX_STEPS, MIN_INSERT_SEC } from './schema';

export interface TextOptions {
  readonly exercises: readonly Exercise[];
  readonly location?: Location | undefined;
  /** Aktuelles Körpergewicht für BW-Gesamtlasten (E-158). */
  readonly bodyweight?: number | undefined;
  /** Gerät unter dem Namen am Ort, mit Last samt Zusatz (E-156); kommt aus der Oberfläche, damit der Kern ohne Texte bleibt. */
  readonly equipLabel: (e: Exercise, load?: Load) => string | undefined;
  readonly newId: () => string;
  /** Module vor dem Text: Was darin unverändert dasteht oder gar nicht vorkommt, bleibt, wie es war (B-063, B-113, B-147). */
  readonly before?: readonly Module[];
}

export interface UnknownName {
  /** Zeile im Text, ab 1. */
  readonly line: number;
  readonly name: string;
  readonly suggestions: readonly string[];
}

/** Zeile oder Teil davon, der im Workout nicht vorkommt (B-206). */
export interface UnreadLine {
  readonly line: number;
  readonly text: string;
}

export interface ParsedText {
  readonly name?: string;
  readonly modules: readonly Module[];
  readonly unknown: readonly UnknownName[];
  readonly unread: readonly UnreadLine[];
}

// —— Lesen ——

const ROLES: readonly (readonly [RegExp, string])[] = [
  [/^(?:warm[\s-]?up|aufwärmen)\b/i, 'Warm-up'],
  [/^buy[\s-]?in\b/i, 'Buy-in'],
  [/^(hauptteil|main|wod|metcon)\b/i, 'Hauptteil'],
  [/^finisher\b/i, 'Finisher'],
  [/^(?:buy|cash)[\s-]?out\b/i, 'Buy-out'],
  [/^cool[\s-]?down\b/i, 'Cool-down'],
];

const num = (s: string) => Number(s.replace(',', '.'));

/** Unsinnige Zahlen auf das begrenzen, was sich speichern lässt (B-111). */
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const MIN_SEC = 5;
const MAX_SEC = 24 * 3600;
/** Grenzen des Speichers: eine Schema-Stufe und eine Menge je Runde (mit Faktor bis zum Zehnfachen der Stufe). */
const MAX_STEP = 10_000;
const MAX_AMOUNT = 100_000;
const MAX_PIECES = 4;
const MAX_FACTOR = 10;
const rounds = (s: string | undefined, fallback: number) => clamp(s ? num(s) : fallback, 1, MAX_ROUNDS);
const duration = (sec: number) => clamp(Math.round(sec), MIN_SEC, MAX_SEC);

/** „12“ → 12 min, „12:30“ → 12:30, mit Einheit s/min; ohne Einheit gilt `unit`. */
function seconds(v: string, unit: string | undefined, fallback: 'min' | 's'): number {
  if (v.includes(':')) {
    const [m = '0', s = '0'] = v.split(':');
    return num(m) * 60 + num(s);
  }
  const u = unit?.toLowerCase().startsWith('s') ? 's' : unit ? 'min' : fallback;
  return Math.round(num(v) * (u === 'min' ? 60 : 1));
}

const T = String.raw`(\d+(?::\d{2}|[.,]\d+)?)`;
/** Einheit einer Zeit; „10 Sit-ups“ sind keine 10 s (B-225). */
const UNIT_T = String.raw`(?:\s*(min|s)(?![a-zäöü]))?`;
const ROUNDS = 'rounds?|runden?|rds?|sets?|sätze|satz';
const TIMES = `${ROUNDS}|mal|times`;
/** „40/20“ in Sekunden, „3:00/1:00“, „3/1 min“, „40 s/20 s“ */
const WORK_REST = String.raw`${T}\s*(min|s)?\s*\/\s*${T}${UNIT_T}`;
/** „60-45-30“, auch mit „1:30“ oder einer Einheit hinter jeder Zahl: die Arbeit je Stufe (E-265). */
const WORK_ROW = String.raw`(\d+(?::\d{2})?(?:\s*(?:s|min)?\s*[-–]\s*\d+(?::\d{2})?)+)`;
const ROW_REST = String.raw`\s*(?:\/|[,;]?\s*(?:mit\s+|with\s+)?(?:pause|rest)\s*:?)\s*${T}${UNIT_T}`;
const WORK_ROWS = [
  new RegExp(String.raw`^interval(?:le?|ls?|s)?\s*:?\s*${WORK_ROW}${UNIT_T}(?:${ROW_REST})?`, 'i'),
  // Ohne „Intervalle“ davor nur mit Einheit und Pause; „60-45-30 s Plank“ ist ein Schema.
  new RegExp(String.raw`^${WORK_ROW}\s*(min|s)${ROW_REST}`, 'i'),
];
/** Alle Zeiten der Reihe in s; `even`, wenn die Schritte gleich sind und jede eine Arbeit sein kann. */
function workRow([, row = '', unit]: RegExpMatchArray) {
  const secs = row.split(/\s*[-–]\s*/).map((x) => {
    const own = x.match(/^([\d:]+)\s*(s|min)?/);
    return seconds(own?.[1] ?? '', own?.[2] ?? unit, 's');
  });
  const by = (secs[1] ?? 0) - (secs[0] ?? 0);
  const even =
    by !== 0 && secs.length <= MAX_STEPS && secs.every((x, i) => x >= MIN_WORK_SEC && x <= MAX_WORK_SEC && x === (secs[0] ?? 0) + i * by);
  return { secs, by, even };
}
/** Ungleiche Schritte kennt die App nicht: Es gilt die erste Zeit, und die Zeile wird gemeldet. */
function workRowFormat(m: RegExpMatchArray): Format {
  const { secs, by, even } = workRow(m);
  const f = intervals(secs.length, [String(secs[0]), 's', m[3] ?? '0', m[4] ?? 's']);
  return even ? { ...f, stepSec: by } : f;
}

const FORMATS: readonly (readonly [RegExp, (m: RegExpMatchArray) => Format])[] = [
  ...WORK_ROWS.map((re) => [re, workRowFormat] as const),
  [
    // Eine Runde Tabata sind 30 s.
    /^tabata\b(?:\s*[x×]\s*(\d+)|\s*[:,]?\s*(\d+)\s*min\b)?/i,
    (m) => ({ kind: 'intervals', workSec: 20, restSec: 10, rounds: rounds(m[1], m[2] ? 2 * num(m[2]) : 8), skipLastRest: true }),
  ],
  [/^amrap\s+in\s+der\s+restzeit\b/i, () => ({ kind: 'amrapUntilCap' })],
  [
    new RegExp(String.raw`^amrap\b(?:\s*${T}${UNIT_T})?`, 'i'),
    (m) => (m[1] ? { kind: 'amrap', durationSec: duration(seconds(m[1], m[2], 'min')) } : defaultFormat('amrap')),
  ],
  [new RegExp(String.raw`^x\s*(?:${ROUNDS})\b`, 'i'), () => defaultFormat('amrap')],
  [
    // „3 Runden, 5 Stationen, 40/20 s“ sind reihum 15 Intervalle.
    new RegExp(
      String.raw`^(?:(\d+)\s*(?:${ROUNDS})\b\s*(?:[,:/]|of\b|à|mit\b)?\s*)?(\d+)\s*station(?:en|s)?\b\s*(?:[,:(]|à|je\b|jeweils\b|mit\b|of\b|at\b)?\s*${WORK_REST}`,
      'i',
    ),
    (m) => intervals(rounds(m[1], 1) * rounds(m[2], 1), m.slice(3)),
  ],
  [new RegExp(String.raw`^(\d+)\s*(?:${ROUNDS})\b(?:\s*for\s*time)?`, 'i'), (m) => ({ kind: 'forTime', rounds: rounds(m[1], 1) })],
  [
    new RegExp(String.raw`^for\s*time\b(?:\s*[:,–-]?\s*(\d+)\s*(?:${ROUNDS})\b)?`, 'i'),
    (m) => ({ kind: 'forTime', rounds: rounds(m[1], 1) }),
  ],
  [
    // „E2MOM x 12“ = 12 Fenster, „E2MOM 20 min“ und „E2MOM 20“ = 20 Minuten, also 10 Fenster (B-112).
    new RegExp(String.raw`^e(\d*(?::\d{2})?)mom\b(?:\s*([x×])?\s*(\d+)(?:\s*(min|${ROUNDS})\b)?)?`, 'i'),
    (m) => {
      const sec = seconds(m[1] || '1', 'min', 'min');
      const inMinutes = !!m[3] && !m[2] && (num(m[3]) * 60) % sec === 0;
      return everyX(sec, m[3], m[4] ?? (inMinutes ? 'min' : undefined));
    },
  ],
  [
    // „Alle 90 s x 8“, „Every 2 min for 20 min“, „Alle 2 min, 10 Runden“
    new RegExp(
      String.raw`^(?:alle|every)\s*${T}\s*(s|min)?(?:\s*[x×]\s*(\d+)(?:\s*(?:${ROUNDS})\b)?|\s*,?\s*(?:(?:for|für|[x×])\s*)?(\d+)\s*(min|${ROUNDS}|mal)\b)`,
      'i',
    ),
    (m) => everyX(seconds(m[1] ?? '60', m[2], 's'), m[3] ?? m[4], m[5]),
  ],
  // „Alle 2 min“ ohne Zahl
  [
    /^(?:alle|every)\s*(\d+(?::\d{2}|(?:[.,]\d+)?(?=\s*(?:min|s)\b)))\s*(min|s)?\s*:?$/i,
    (m) => everyX(seconds(m[1] ?? '60', m[2], 's'), undefined, undefined),
  ],
  [new RegExp(String.raw`^(\d+)\s*[x×]\s*${WORK_REST}`, 'i'), (m) => intervals(rounds(m[1], 8), m.slice(2))],
  [
    new RegExp(String.raw`^(?:pause|rest)\b(?:\s*:?\s*${T}${UNIT_T})?`, 'i'),
    (m) => ({ kind: 'rest', durationSec: m[1] ? duration(seconds(m[1], m[2], 'min')) : 120 }),
  ],
];

/** `parts`: was `WORK_REST` gelesen hat; ohne eigene Einheit gilt für die Arbeit die der Pause. */
function intervals(
  count: number,
  [work = '20', workUnit, rest = '10', unit]: readonly (string | undefined)[],
): Extract<Format, { kind: 'intervals' }> {
  return {
    kind: 'intervals',
    rounds: clamp(count, 1, MAX_ROUNDS),
    workSec: duration(seconds(work, workUnit ?? unit, 's')),
    restSec: clamp(seconds(rest, unit, 's'), 0, MAX_SEC),
    skipLastRest: true,
  };
}

/** Alle `sec` ein Fenster, `count` Mal oder `count` Minuten lang. */
function everyX(sec: number, count: string | undefined, unit: string | undefined): Format {
  const intervalSec = duration(Math.max(1, sec));
  const n = num(count ?? '10');
  return {
    kind: 'everyX',
    intervalSec,
    rounds: clamp(unit?.toLowerCase() === 'min' ? Math.round((n * 60) / intervalSec) : n, 1, MAX_ROUNDS),
  };
}

const BETWEEN = String.raw`(?:zwischen\s+den\s+runden|nach\s+jeder\s+runde|between\s+rounds|after\s+each\s+round)`;
/** Dauer mit oder ohne Einheit; „20:00“ oder „20 min“ ist auch ohne Zusammenhang eine Zeit. */
const TIME = String.raw`\d+(?::\d{2})?(?:\s*(?:min|s)\b)?`;
const CLOCK = String.raw`\d+:\d{2}|\d+\s*min\b`;

/** Andere Schreibweisen vom Whiteboard und aus dem Netz in die, die `FORMATS` liest (B-164, E-246, B-224), der Reihe nach. */
const SPELLINGS: readonly (readonly [RegExp, string])[] = [
  [/(\d)\s*(?:-?\s*(?:minutes?|minuten?|mins?)(?![a-zäöü])\.?|['′])/gi, '$1 min'],
  [/(\d)\s*-?\s*(?:seconds?|sekunden?|sec|sek|s)(?![a-zäöü])\.?/gi, '$1 s'],
  [/\b1\s*(?:h|std|stunde|hour)(?![a-zäöü])\.?/i, '60 min'],
  // „AMRAP (12 min)“, „For Time (3 Runden)“
  [/^(amrap|e[\d:]*mom|tabata|for\s*time|rft)\s*\((\d[^()]*)\)/i, '$1 $2'],
  // „Tabata, 4 Runden“, „Tabata 4x“, „EMOM (10 mal)“, „Alle 90 s, 8 Sätze“ (B-225)
  [
    new RegExp(
      String.raw`^(tabata|e[\d:]*mom|(?:alle|every)\s*${TIME})[\s,:(–-]*(?:for\s+|für\s+|[x×]\s*)?(\d+)\s*(?:[x×]\s*(?=:?$)|(?:${TIMES})\b)\)?`,
      'i',
    ),
    '$1 x $2',
  ],
  // „Complete as many rounds as possible in 20 minutes of:“, „AMRAP: 12 min“; „AMRAP: 15 KB Swings“ nennt schon die Übung.
  [/^(?:complete\s+)?as\s+many\s+(?:rounds|reps)(?:\s+and\s+reps)?\s+as\s+possible\b/i, 'AMRAP'],
  [/^(?:every|jede)\s+minute(?:\s+on\s+the\s+minute)?\b/i, 'EMOM'],
  [/^(amrap|e[\d:]*mom)\s+(?:in|for|für)\s+(?=\d)/i, '$1 '],
  [new RegExp(String.raw`^(amrap|e[\d:]*mom)\s*(?:[:–-]|of\b)\s*(?=\d+(?::\d{2}|\s*(?:min|${ROUNDS}))(?![\da-zäöü]))`, 'i'), '$1 '],
  // „RFT 3“, „RFT: 3 Runden“; „RFT 20 min“ nennt keine Runden, „RFT 21-15-9“ ein Schema.
  [/\bauf\s+zeit\b/i, 'for time'],
  [/(\d)rft\b/i, '$1 rft'],
  [/\brft\b/i, 'rounds for time'],
  [/,?\s+each\s+(?=for\s*time\b)/i, ' '],
  // „For Time x 3“, „For Time 3 mal“, „3x:“
  [
    new RegExp(String.raw`^for\s*time\s*[,:(–-]?\s*(?:[x×]\s*(\d+)(?:\s*(?:${TIMES})\b)?|(\d+)\s*(?:mal|times)\b)\)?`, 'i'),
    '$1$2 rounds for time',
  ],
  [/^(\d+)\s*(?:[x×]|mal|times)\s*:$/i, '$1 rounds for time'],
  [
    new RegExp(String.raw`^(?:rounds|runden)\s+for\s*time\s*[:x×]?\s*(\d+)(?![\d:-]|\s*(?:min|s)\b)(?:\s*(?:${ROUNDS})\b)?`, 'i'),
    '$1 rounds for time',
  ],
  [/^(?:rounds|runden)\s+for\s*time\b/i, 'For Time'],
  [new RegExp(String.raw`^(${CLOCK})\s+(?:rounds\s+)?for\s*time\b`, 'i'), 'For Time $1'],
  [/\s+(?:of|von)\s*:?\s*$/i, ''],
  [new RegExp(String.raw`(?:\b(?:with|mit)\s+(?:(?:an?|einem)\s+)?)?(${CLOCK})\s*(?:time[\s-]*)?(?:cap|limit)\b`, 'i'), 'Cap $1'],
  // Eine Zeit allein neben For Time ist das Cap: „3 RFT 20 min“, „For Time in 20:00“; „For Time: 1 min Plank“ nennt schon die Übung.
  [
    new RegExp(
      String.raw`^((?:\d+\s*(?:${ROUNDS})\s+)?for\s*time(?:\s*[:,]?\s*\d+\s*(?:${ROUNDS})\b)?)[\s:,/(–-]*(?:in\s+)?(${CLOCK})\)?(?=\s*(?:[:;,\d]|$))`,
      'i',
    ),
    '$1, Cap $2',
  ],
  [/^(?:intervalle?|intervals?)\s+(?=\d)(?!\d+(?::\d{2})?\s*(?:s|min)?\s*-\s*\d)/i, ''],
  [new RegExp(String.raw`(${TIME})\s*(?:arbeit|work|on|an)\s*[,/]?\s*(${TIME})\s*(?:pause|rest|off|aus)\b`, 'i'), '$1/$2'],
  [new RegExp(String.raw`^(\d+\s*[x×]\s*(?:${CLOCK}|\d+\s*s\b))\s*(?:[,/]|mit|with)\s*(${TIME})\s+(?:pause|rest)\b`, 'i'), '$1/$2'],
  // „5 x 500 m Row, 2 min Pause“: Strecken brauchen keine Uhr, die Pause steht zwischen den Runden.
  [/^(\d+)\s*[x×]\s*(?=\d+(?:[.,]\d+)?\s*(?:k?m|meters?|k?cal|kal)\b.*\b(?:pause|rest)\b)/i, '$1 rounds for time '],
  // „2 min rest“, „1-2 min rest“, „4 Runden, 2 min Pause“, „mit jeweils 90 s Pause“, „1 min Pause zwischen den Runden“
  [new RegExp(String.raw`^(${TIME})\s+(?:pause|rest)\b`, 'i'), 'Pause $1'],
  [/^(\d+)\s*(?:-|bis|to)\s*\d+\s*(min|s)\s+(?:pause|rest)\b/i, 'Pause $1 $2'],
  [new RegExp(String.raw`(?:,|\s(?:mit|with|jeweils|je))+\s+(${TIME})\s+(?:pause|rest)\b`, 'i'), ', Pause $1'],
  [new RegExp(String.raw`(${TIME})\s+(?:pause|rest)\s+${BETWEEN}`, 'i'), 'Pause $1'],
  // „Tabata 8 x 20/10“ sagt dasselbe zweimal.
  [new RegExp(String.raw`^tabata\s*[:,]?\s*(?=\d+\s*[x×]\s*${TIME}\s*\/)`, 'i'), ''],
  [/^tabata\s*[:,]?\s*20(?:\s*s)?\s*\/\s*10(?:\s*s)?(?![\da-zäöü])/i, 'Tabata'],
  // „5 Runden 40/20“, „5x40s/20s“, „40/20 x 5“; „5 Runden 15/12 cal Airbike“ ist eine Übung.
  [
    new RegExp(
      String.raw`^(\d+)\s*(?:[x×]|(?:${ROUNDS})\b(?:\s+of\b)?)\s*:?\s*(${TIME})\s*\/\s*(${TIME})(?![\d:]|\s*(?:k?cal|kal|m|meter|kg|wdh|reps?)\b)`,
      'i',
    ),
    '$1 x $2/$3',
  ],
  [
    new RegExp(
      String.raw`^(${TIME})\s*\/\s*(${TIME})[\s,:(–-]*(?:[x×]\s*(\d+)(?:\s*(?:${TIMES})\b)?|(?:for|für)?\s*(\d+)\s*(?:${TIMES})\b)\)?`,
      'i',
    ),
    '$3$4 x $1/$2',
  ],
  // „5 Stationen, 40/20, 3 Runden“
  [
    new RegExp(
      String.raw`^(\d+\s*station(?:en|s)?\b\D*${TIME}\s*\/\s*${TIME})[\s,:(–-]*(?:for\s+|für\s+|[x×]\s*)?(\d+)\s*(?:${TIMES})\b\)?`,
      'i',
    ),
    '$2 Runden $1',
  ],
  [/^(\d+(?::\d{2})?)\s*(?:min\b)?\s*(amrap|e\d*mom)\b/i, '$2 $1 min'],
  [/^(?:alternating|abwechselndes)\s+(e[\d:]*mom(?:\s*[x×]?\s*\d+(?:\s*min\b)?)?)/i, '$1 im Wechsel'],
  [/^(amrap|emom)(?=\d)/i, '$1 '],
  [/^(\d+(?:-\d+)+)(?:\s*(?:reps?|wdh))?(?:\s+for\s*time\b|(?=[\s,(]*cap\b))/i, 'For Time $1'],
];
const respelled = (s: string) => SPELLINGS.reduce((t, [re, to]) => t.replace(re, to), s);

const LADDER = /\b(\d{1,3})\s*(?:bis|(?:down\s+)?to)\s*(\d{1,3})\b(?!\s*(?:-|min|s\b|se[ck]|kg|rounds|runden|rpe))/i;
const DOTS = /\b(\d+)-(\d+)((?:-\d+)*)\s*-?\s*(?:…|\.{2,})\s*-?\s*(\d+)\b/;
/** Alle Stufen von `from` bis `to`, wenn sie aufgehen und ins Schema passen. */
function ladder(from: number, to: number, step: number): string | undefined {
  const n = (to - from) / step;
  return Number.isInteger(n) && n > 0 && n < MAX_SCHEMA ? Array.from({ length: n + 1 }, (_, i) => from + i * step).join('-') : undefined;
}
/** „10 bis 1“ und „10-9-8-…-1“ sind alle Stufen dazwischen (B-224). Aufwärts nur ab 1: „8 bis 10 Push-ups“ ist ein Bereich. */
const allSteps = (line: string) =>
  line
    .replace(DOTS, (all, a: string, b: string, _more, end: string) => ladder(+a, +end, +b - +a) ?? all)
    .replace(LADDER, (all, a: string, b: string) =>
      +a > +b || (+a === 1 && +b > 2) ? (ladder(+a, +b, +a > +b ? -1 : 1) ?? all) : `${a}-${b}`,
    );
/** „8-10 Push-ups“ ohne Schema ist ein Bereich, es gilt die erste Zahl; „10-8“ sind zwei Stufen. */
const isRange = (values: readonly number[]) => values.length === 2 && (values[0] ?? 0) < (values[1] ?? 0);

const DEATH_BY_ROUNDS = 20;
/** „Death By Burpees“: EMOM, jede Minute eine Wdh mehr, bei „10 m Run“ je 10 m (E-102); beendet wird von Hand. */
function deathBy(line: string): readonly string[] | undefined {
  const m = line.match(/^death\s+by\b\s*:?\s*(?:(\d+)\s*-?\s*(?:meters?|m)\s+)?(?=$|[a-zäöü])(.*)$/i);
  if (!m) return undefined;
  const step = Number(m[1] ?? 1);
  const amounts = ladder(step, step * DEATH_BY_ROUNDS, step);
  return m[1] ? [`EMOM x ${DEATH_BY_ROUNDS}`, `${amounts} m ${m[2]}`] : [`EMOM x ${DEATH_BY_ROUNDS} ${amounts}`, m[2] ?? ''];
}

/** „21-15-9“ oder „21-15-9 reps for time of:“ allein in einer Zeile (B-204). */
const SCHEMA_LINE = /^(\d+(?:\s*-\s*\d+)+)(?:\s*(?:reps?|wdh))?(?:\s+(?:for\s*time|auf\s+zeit))?(?:\s+of)?\s*:?$/i;
/** Schema mit Übungen dahinter: „21-15-9 KB Thrusters und Pull-ups“ (B-224). */
const SCHEMA_START = /^\d+(?:-\d+)+\s*:?\s+[a-z]/i;
const steps = (schema: string) =>
  schema
    .split('-')
    .slice(0, MAX_SCHEMA)
    .map((v) => clamp(Number(v), 1, MAX_STEP));

/** Hinter „8-10“ steht eine Übung und nicht der Rest der Kopfzeile. */
const NAME_AFTER = /^\s+(?!(?:time|cap|tc|zeitlimit|for|pause|rest)\b)[a-zäöü]/i;

/** „EMOM 12 im Wechsel“, direkt hinter dem Timer; „10 KB Snatch alternating“ meint die Seiten (E-255). */
const TURNS = /^[\s,(–-]*(?:im\s+wechsel|abwechselnd|reihum|alternating)\b\)?/i;
/** Fenster eines EMOM vor der Übung: „ungerade“, „Odd minutes -“, „Min 1:“, „Min 1+3:“, „Min 1 und 3:“, „2. Minute:“. */
const WINDOW =
  /(?:^[-•*–\s]*|[\s,;|]+(?:und\s+|and\s+)?)((?:(?:un)?gerade|odd|even)(?:\s+min(?:uten?|utes?)?\b)?|min(?:uten?|utes?)?\.?\s*\d+(?:\s*(?:[/+&,]|und|and)\s*\d+)*|\d+\.\s*min(?:ute)?)(?![\wäöü-])\s*[:–-]?\s*/i;

/** Was in bestimmten Fenstern dran ist: „Min 1+3“ ist `at` 1 und 3 von mindestens 3, „ungerade“ 1 von 2. */
interface Window {
  readonly line: number;
  readonly label: string;
  readonly at: readonly number[];
  readonly of: number;
  readonly text: string;
}

/** Alle Fenster der Zeile, wenn sie mit einem beginnt. */
function windowsIn(line: number, raw: string): Window[] {
  const [before, ...parts] = raw.split(WINDOW);
  return parts.flatMap((label, i) => {
    if (before || i % 2) return [];
    const numbers = label.match(/\d+/g)?.map(Number);
    const at = numbers ?? [/^(?:un|odd)/i.test(label) ? 1 : 2];
    return [{ line, label: label.trim(), at, of: numbers ? Math.max(...numbers) : 2, text: parts[i + 1]?.trim() ?? '' }];
  });
}

/**
 * Die Fenster in der Reihenfolge ihrer Nummern, so weit, bis sie sich wiederholen: „Min 1+2: A, Min 3: B“ sind A, A, B (E-255).
 * undefined, wenn eines fehlt oder doppelt belegt ist, denn das geht nicht reihum.
 */
function inTurns(windows: readonly Window[], rounds: number): readonly Window[] | undefined {
  const count = Math.max(...windows.map((w) => w.of));
  if (count > MAX_ENTRIES) return undefined;
  const slots = Array.from({ length: count }, (_, i) => windows.filter((w) => w.at.includes(i + 1)));
  if (slots.some((s) => s.length !== 1)) return undefined;
  const all = slots.flat();
  const repeats = (n: number) => (count % n === 0 || count >= rounds) && all.every((w, i) => w === all[i % n]);
  return all.slice(0, all.findIndex((_, i) => repeats(i + 1)) + 1);
}

const CAP = new RegExp(String.raw`\b(?:time[\s-]*cap|zeitlimit|cap|tc)\s*(?::|of\b|von\b)?\s*${T}${UNIT_T}`, 'i');
const ROUND_REST = new RegExp(String.raw`\b(?:runden)?(?:pause|rest)\s*${T}\s*(min|s)?\b(?:\s*${BETWEEN})?`, 'i');
/** Dasselbe allein in einer Zeile. */
const CAP_LINE = new RegExp(`^${CAP.source}$`, 'i');
const ROUND_REST_LINE = new RegExp(
  String.raw`^(?:(?:pause|rest)\s*:?\s*)?${T}\s*(min(?:uten?|utes?)?|sekunden?|seconds?|sek|sec|s)?\s+(?:(?:pause|rest)\s+)?${BETWEEN}\.?$`,
  'i',
);

interface Header {
  readonly role: string;
  /** Rolle bzw. Timer stehen wirklich da, statt vorbelegt zu sein. */
  readonly named: boolean;
  readonly timed: boolean;
  readonly format: Format;
  readonly schema?: readonly number[];
  /** Übung in derselben Zeile („Buy-in: Tabata Airbike“). */
  readonly inline: string;
  /** Der Timer ist nur ungefähr gelesen, die Zeile wird gemeldet. */
  readonly partly: boolean;
}

/** Cap und Pause zwischen den Runden gibt es nur bei For Time; mit 0 gelten sie als nicht angegeben (B-111). */
function withLimits(f: Format, cap: RegExpMatchArray | null, pause: RegExpMatchArray | null): Format {
  if (f.kind !== 'forTime') return f;
  const sec = (m: RegExpMatchArray | null) => (m?.[1] ? seconds(m[1], m[2], 'min') : 0);
  return {
    ...f,
    ...(sec(cap) > 0 ? { capSec: duration(sec(cap)) } : {}),
    ...(sec(pause) > 0 ? { roundRestSec: duration(sec(pause)) } : {}),
  };
}

/** „For Time (20 min cap)“ und darunter „5 rounds of:“ sind ein Timer (B-224); zwei Rundenzahlen sind zwei. */
function sameForTime(a: Format, b: Format): Format | undefined {
  if (a.kind !== 'forTime' || b.kind !== 'forTime' || Math.min(a.rounds, b.rounds) > 1) return undefined;
  return { ...a, ...b, rounds: Math.max(a.rounds, b.rounds) };
}

/** Kopfzeile eines Moduls: Rolle und/oder Timer am Anfang, Schema und Cap irgendwo dahinter. */
function parseHeader(line: string): Header | undefined {
  let rest = line.trim();
  let role: string | undefined;
  for (const [re, r] of ROLES) {
    const m = rest.match(re);
    if (m) {
      role = r;
      rest = rest.slice(m[0].length).replace(/^\s*[:\-–]?\s*/, '');
      break;
    }
  }
  // Eigene Rolle vor dem Doppelpunkt („Timer: 8 x 20/10“), wenn danach ein Timer steht; „EMOM: 10 Runden“ ist selbst einer.
  const own = role ? undefined : rest.match(/^([a-zäöü][\w äöüß-]{0,23}):\s*/i);
  const isTimer = (s: string) => FORMATS.some(([re]) => re.test(respelled(s)));
  if (own?.[1] && !isTimer(own[1]) && isTimer(rest.slice(own[0].length))) {
    role = own[1].trim();
    rest = rest.slice(own[0].length);
  }
  rest = respelled(rest);
  let format: Format | undefined;
  let partly = false;
  for (const [re, make] of FORMATS) {
    const m = rest.match(re);
    if (m) {
      format = make(m);
      partly = WORK_ROWS.includes(re) && !workRow(m).even;
      rest = rest.slice(m[0].length);
      break;
    }
  }
  if (!role && !format) return undefined;
  if (format?.kind === 'everyX' && TURNS.test(rest)) {
    format = { ...format, turns: true };
    rest = rest.replace(TURNS, '');
  }
  const found = rest.match(/\b(\d+(?:-\d+)+)\b(?:\s*(?:reps?|wdh)\b)?/);
  const schemaMatch =
    found?.[1] && isRange(steps(found[1])) && NAME_AFTER.test(rest.slice((found.index ?? 0) + found[0].length)) ? null : found;
  if (schemaMatch) rest = rest.replace(schemaMatch[0], '');
  const cap = rest.match(CAP);
  if (cap) rest = rest.replace(cap[0], '');
  rest = rest.replace(/\bfor\s*time\b/i, '');
  // „5 Runden For Time, Pause 3“ = Pause zwischen den Runden (E-186).
  const pause = format?.kind === 'forTime' ? rest.match(ROUND_REST) : null;
  if (pause) rest = rest.replace(pause[0], '');
  let f = withLimits(format ?? (role === undefined ? defaultFormat('amrap') : { kind: 'forTime', rounds: 1 }), cap, pause);
  const inline = rest.replace(/^\s*\(([^()]*)\)\s*:?\s*$/, '$1').replace(/^[\s:,;\-–()]+(?:of\s+|(?:à|a|je)\s+(?=\d))?|[\s:,;]+$/gi, '');
  // Eine Zahl allein hinter dem Timer ist ein Schema mit einer Stufe (B-146); „5 Runden For Time 10“ bleibt bei 5 Runden.
  const single = format && !(f.kind === 'forTime' && f.rounds > 1) && /^\d+$/.test(inline) ? inline : undefined;
  const written = allowsSchema(f.kind) ? (schemaMatch?.[1] ?? single) : undefined;
  const schema = written ? steps(written) : undefined;
  if (f.kind === 'forTime' && schema) f = { ...f, rounds: schema.length };
  const named = role !== undefined;
  return {
    role: f.kind === 'rest' ? 'Pause' : (role ?? 'Hauptteil'),
    named,
    timed: !!format,
    format: f,
    ...(schema ? { schema } : {}),
    // Als Schema gelesen heißt gelesen, sonst käme die Zahl noch einmal als Übung an.
    inline: single && written === single ? '' : inline,
    partly,
  };
}

/** Was eine Einheit zählt und wie viel davon: km, Meilen (im CrossFit 1600 m) und Fuß in Metern, Minuten in Sekunden. */
function unitOf(word: string): readonly [Measure, number] {
  const u = word.toLowerCase();
  if (/[ck]al/.test(u)) return ['calories', 1];
  if (u.startsWith('min')) return ['seconds', 60];
  if (u.startsWith('s')) return ['seconds', 1];
  if (u.startsWith('k')) return ['meters', 1000];
  if (u.startsWith('f')) return ['meters', 0.3048];
  if (/^mi|^mei/.test(u)) return ['meters', 1600];
  return u.startsWith('m') ? ['meters', 1] : ['reps', 1];
}
const UNIT = 'k?cal|kal|calories|kalorien|km?|miles?|meilen?|meters?|ft|feet|foot|min|m|sekunden?|sek|seconds?|sec|s|wdh|reps?';
const AMOUNT = String.raw`max|\d+:\d{2}|\d+(?:[.,]\d+)?(?:-\d+)*`;
/** Die Menge steht vorn („400 m Run“, „400-m run“, „0:30 Plank“) oder hinten („Run 400 m“, „KB Swing x 15“, E-246); „1-Arm Row“ hat keine. */
const DOSE = new RegExp(String.raw`^(?!1-arm\b)(${AMOUNT})\s*(?:[x×]|-(?=[a-z]))?\s*(${UNIT})?(?![a-zäöü])\.?\s*`, 'i');
const DOSE_LAST = new RegExp(String.raw`^(.*?[a-zäöüß)])[\s:,]*(?:\s[x×]\s*)?(${AMOUNT})\s*[x×]?\s*(${UNIT})?\.?$`, 'i');
/** „24/16 kg“, „15/12 cal“ (Männer/Frauen): Es gilt der erste Wert. */
const PAIR =
  /(\d+(?:[.,]\d+)?)\s*\/\s*\d+(?:[.,]\d+)?(?=\s*-?\s*(?:kg|lbs?|pounds?|#|k?cal|kal|calories|kalorien|m|meters?)(?![a-zäöü]))/gi;
/** Pfund aus US-Workouts, auf 0,5 kg gerundet: „95 lb“ = 43 kg. */
const POUNDS = /(\d+(?:[.,]\d+)?)\s*-?\s*(?:lbs?|pounds?|#)(?![a-zäöü])\.?/gi;
const toKg = (_: string, pounds: string) => `${Math.round(num(pounds) * 0.9072) / 2} kg`;
const LOAD =
  /\s*(?:w\/|with|mit|@)?\s*([+\-−])?\s*(?:(\d+)\s*[x×]\s*)?(\d+(?:[.,]\d+)?)\s*kg\b(?:\s+(dip[\s-]*belt|dip-gürtel|weight\s*vest|vest|weste|backpack|rucksack|carry|tragen|bands?))?/i;
/** Gewicht je Runde (E-262): „+10kg je Runde“, „-4 kg per round“; mehr Gewicht heißt bei Bändern weniger Hilfe. */
const RAMP = /\s*([+\-−])\s*(\d+(?:[.,]\d+)?)\s*kg\s*(?:je|pro|per|each|every|\/)\s*(?:runde|round|rd)\b\.?/i;
/** „60-70-80 kg“: jede Runde ein Gewicht, bei Hilfe mit Minus davor. */
const LOAD_ROW = /([-−]\s*)?(\d+(?:[.,]\d+)?(?:\s*-\s*\d+(?:[.,]\d+)?)+)(?=\s*kg\b)/i;
/** Erstes Gewicht und Schritt einer Reihe; ungleiche Schritte kennt die App nicht, zwei Zahlen sind meist ein Bereich. */
function rampOf(row: string): { readonly first: string; readonly by: number } | undefined {
  const [first = '', ...rest] = row.split('-').map((x) => x.trim());
  const kgs = [first, ...rest].map(num);
  const by = Math.round(((kgs[1] ?? 0) - (kgs[0] ?? 0)) * 100) / 100;
  const even = kgs.every((kg, i) => i === 0 || Math.abs(kg - (kgs[i - 1] ?? 0) - by) < 1e-6);
  return kgs.length > 2 && even ? { first, by } : undefined;
}
/** Einschub (E-264): „10 Burpees alle 4 min“, „every 1:30“, „jede Minute“, auch vorn mit Doppelpunkt. */
const INSERT =
  /[\s,;(–-]*\b(?:alle|every|jede)\s+(?:(\d+:\d{2})(?:\s*min)?|(?:(\d+(?:[.,]\d+)?)\.?\s*)?(min|sek|sec|s)[a-z]*)\b\.?\)?\s*:?/i;
function everyOf(m: RegExpMatchArray | null): number | undefined {
  if (!m) return undefined;
  const sec = m[1] ? shownOf(m[1]) : num(m[2] ?? '1') * (m[3]?.toLowerCase() === 'min' ? 60 : 1);
  return clamp(Math.round(sec), MIN_INSERT_SEC, 3600);
}
/** Ziel-Tempo (E-160): „@ 2:00/500m“, „@ 5:00/km“, „@ 2:13/1000m“, „@ 18cal/min“, „@ 900cal/h“, „@ 12m/10s“, „@ 3/10s“; auch „min/500 m“, „Wdh/10 s“. */
const TARGET =
  /\s*@\s*(\d+:\d{2}|\d+(?:[.,]\d+)?)\s*((?:min\s*)?\/\s*(?:km|500\s*m|1\.?000\s*m)|cal\s*\/\s*(?:min|h)|m\s*\/\s*10\s*s|(?:wdh\s*)?\/\s*10\s*s)/i;
const TARGET_TEXT: Readonly<Record<TempoKind, string>> = {
  pace: '/km',
  split500: '/500m',
  split1000: '/1000m',
  calories: 'cal/min',
  calHour: 'cal/h',
  meters: 'm/10s',
  reps: '/10s',
};
function targetKind(unit: string): TempoKind {
  const u = unit
    .toLowerCase()
    .replace(/[\s.]/g, '')
    .replace(/^(?:min|wdh)(?=\/)/, '');
  if (u === '/km') return 'pace';
  if (u === '/500m') return 'split500';
  if (u === '/1000m') return 'split1000';
  if (u.startsWith('cal')) return u.endsWith('/h') ? 'calHour' : 'calories';
  return u.startsWith('m') ? 'meters' : 'reps';
}
/** Ziel-RPE (E-211): „@ RPE 7“, „bis RPE 8“, „@ 7 RPE“, kurz „@7“, bei „RPE 7-8“ die kleinere; vor „kg“, „x“ oder „:“ ist es eine Last oder ein Tempo. */
const RPE =
  /\s*(?:(?:@|\bbis\b|\bziel-?)?\s*\b(rpe)\s*|@\s*)(\d+(?:[.,]\d+)?)(?:\s*[-–]\s*\d+)?(?:\s*rpe\b)?(?!\d|[.,]\d|\s*(?:[-–]\s*\d|[x×/:]|kg\b|cal|km\b|m\b|min\b|s\b))/i;
/** Ohne das Wort „RPE“ zählt nur eine Zahl, die eine Ziel-RPE sein kann. */
function rpeOf(m: RegExpMatchArray | null): number | undefined {
  const shown = m?.[2] === undefined ? undefined : Math.round(num(m[2]));
  const [min, max] = [TARGET_RPES[0], TARGET_RPES[TARGET_RPES.length - 1] ?? 10];
  if (shown === undefined || (!m?.[1] && (shown < min || shown > max))) return undefined;
  return clamp(shown, min, max);
}
const shownOf = (v: string) => (v.includes(':') ? Number(v.split(':')[0]) * 60 + Number(v.split(':')[1]) : num(v));

/** Zusatz-Equipment hinter der Last (E-156, B-058): „+10kg Weight Vest“, „-25kg Band“. */
const VIA_TEXT: Readonly<Record<ExtraType, string>> = {
  dipBelt: 'Dip Belt',
  vest: 'Weight Vest',
  backpack: 'Backpack',
  carry: 'Carry',
  band: 'Band',
};
function viaOf(word: string | undefined): ExtraType | undefined {
  const w = word?.toLowerCase().replace(/[\s-]+/g, '');
  if (!w) return undefined;
  if (w.startsWith('dip')) return 'dipBelt';
  if (w.includes('vest') || w === 'weste') return 'vest';
  if (w === 'backpack' || w === 'rucksack') return 'backpack';
  if (w === 'carry' || w === 'tragen') return 'carry';
  return 'band';
}
const BODYWEIGHT = /\s*(?:w\/|with|mit|@)\s*(?:bw|körpergewicht|bodyweight)\b/i;
const SIDES: readonly (readonly [RegExp, SideFlow])[] = [
  [/\bseite\s+je\s+runde\b/i, 'perRound'],
  [/\b(?:alternating|abwechselnd)\b/i, 'alternating'],
  [/\b(?:(?:je|pro|each|per)\s+(?:seite|side|arm|bein|leg)|nacheinander)\b/i, 'sequential'],
];
/** „10/10 DB Snatch“ = 10 je Seite (E-031), „15/10 Pull-ups“ für Männer/Frauen; „1/2 Mile“ ist ein Bruch. */
const BOTH = /^(\d+)\s*\/\s*\1(?=\s+[a-zäöü])/i;
const PAIR_REPS = /^(\d+)\s*\/\s*(\d+)(?=\s+[a-zäöü])/i;
/** „10 Burpees, 15 KB Swings, 200 m Run“: Hinter dem Trennzeichen steht wieder eine Menge, keine Last (E-246). */
const NEXT_ENTRY = /(?:\s*[,;]|\s(?:\+|und|and))\s+(?=(?:max\b|\d)(?!\d*(?:[.,]\d+)?\s*kg\b))/i;
/** Zwischen bekannten Übungen reicht das Wort (B-224). In Klammern, damit das Trennzeichen beim Teilen stehen bleibt. */
const NEXT_NAME = /((?:\s*[,;]|\s(?:\+|und|and))\s+)/i;

interface EntryText {
  readonly name: string;
  readonly measure?: Measure;
  readonly max: boolean;
  readonly values: readonly number[];
  readonly load?: Load;
  /** Gewicht je Runde in kg. */
  readonly ramp?: number;
  readonly sides?: SideFlow;
  readonly target?: { readonly kind: TempoKind; readonly shown: number };
  readonly rpe?: number;
  /** Einschub alle so viele Sekunden (E-264). */
  readonly every?: number;
}

/** „Runden“, „for 3 sets“, „3 mal“: zählt etwas, das im Kopf nicht aufging (B-225). */
const ONLY_COUNT = new RegExp(String.raw`^[\s(–-]*(?:(?:for|für)\s+)?\d*\s*(?:${TIMES}|min(?:uten?|utes?|s)?|s)\)?$`, 'i');

/** `known`: So heißt eine Übung wirklich; Zahlen am Ende gehören dann zum Namen („Sprint 100“). */
function parseEntryText(text: string, known: (name: string) => boolean): EntryText | undefined {
  let t = text.replace(/^\s*(?:[-•*–]|\d+[.)](?=\s))\s*/, '').trim();
  let sides: SideFlow | undefined;
  for (const [re, s] of SIDES)
    if (re.test(t)) {
      sides = s;
      t = t.replace(re, ' ');
      break;
    }
  const insert = t.match(INSERT);
  const every = everyOf(insert);
  if (insert) t = t.replace(insert[0], ' ').trim();
  const tg = t.match(TARGET);
  const target = tg?.[1] && tg[2] ? { kind: targetKind(tg[2]), shown: shownOf(tg[1]) } : undefined;
  if (tg) t = t.replace(tg[0], ' ');
  t = t.replace(PAIR, '$1').replace(POUNDS, toKg);
  const rise = t.match(RAMP);
  let ramp = rise?.[2] ? num(rise[2]) * (rise[1] === '+' ? 1 : -1) : 0;
  if (rise) t = t.replace(rise[0], ' ');
  const row = t.match(LOAD_ROW);
  if (row?.[2]) {
    const steps = rampOf(row[2]);
    if (!steps) return undefined;
    ramp = row[1] ? -steps.by : steps.by;
    t = t.replace(row[2], steps.first);
  }
  if (BOTH.test(t)) sides ??= 'sequential';
  t = t.replace(PAIR_REPS, (all, a: string, b: string) => (+a < +b ? all : a));
  const rm = t.match(RPE);
  const rpe = rpeOf(rm);
  if (rm && rpe !== undefined) t = t.replace(rm[0], ' ');
  // „w/ BW“ = nur Körpergewicht mit Bereich (E-157); der Bereich kommt wie bei Gewichten aus den Wdh.
  let load: Load | undefined = BODYWEIGHT.test(t) ? { kind: 'bodyweight' } : undefined;
  t = t.replace(BODYWEIGHT, ' ');
  const l = t.match(LOAD);
  if (l?.[3]) {
    // „KB Swing 15 x 24 kg“ sind 15 Wdh, nicht 15 Kettlebells (B-205).
    const reps = l[2] && num(l[2]) > MAX_PIECES ? l[2] : '';
    const count = l[2] && !reps ? Math.max(1, num(l[2])) : 1;
    const kind = l[1] === '+' ? 'added' : l[1] ? 'assist' : undefined;
    const via = viaOf(l[4]);
    const kg = Math.min(MAX_KG, num(l[3]));
    // 0 kg ist keine Last (B-111).
    if (kg > 0) load = { kg, ...(count > 1 ? { count } : {}), ...(kind ? { kind } : {}), ...(via ? { via } : {}) };
    t = t.replace(l[0], ` ${reps} `);
  }
  t = t.replace(/[\s,;:]+$/, '').trim();
  const front = t.match(DOSE);
  const [, last, lastAmount, lastUnit] = (!front && !known(t) && t.match(DOSE_LAST)) || [];
  const [amount, unit] = (front ? [front[1], front[2]] : [lastAmount, lastUnit]).map((x) => x?.toLowerCase());
  const name = (front ? t.slice(front[0].length) : (last ?? t))
    .replace(/\s+/g, ' ')
    .replace(/^[\s,.;:]+|[\s,.;:]+$/g, '')
    .slice(0, MAX_NAME);
  // „x 5“ nennt keine Übung, ein Zählwort allein auch nicht.
  if ((!/[a-zäöü]{2}/i.test(name) || ONLY_COUNT.test(name)) && !(name && known(name))) return undefined;
  const clock = amount?.includes(':');
  const [measure, per] = clock ? (['seconds', 1] as const) : unit ? unitOf(unit) : [undefined, 1];
  return {
    name,
    ...(measure ? { measure } : {}),
    max: amount === 'max',
    values:
      !amount || amount === 'max'
        ? []
        : clock
          ? [seconds(amount, undefined, 's')]
          : amount.split('-').map((v) => (per === 1 ? num(v) : Math.round(num(v) * per))),
    ...(load ? { load } : {}),
    ...(ramp ? { ramp: clamp(ramp, -MAX_KG, MAX_KG) } : {}),
    ...(sides ? { sides } : {}),
    ...(target ? { target } : {}),
    ...(rpe === undefined ? {} : { rpe }),
    ...(every === undefined ? {} : { every }),
  };
}

/** Faktor zum Schema, der genau diese Mengen ergibt: zuerst die Schritte des Editors (0,5), dann eingetippte (0,01), sonst das Verhältnis (B-113). */
function factorFor(values: readonly number[], measure: Measure, m: Module): number {
  const gives = (factor: number) => {
    const probe: Entry = { id: '', name: '', measure, dose: { mode: 'schema', factor } };
    return values.every((v, i) => resolveDose(probe, m, i + 1).value === v);
  };
  const upTo = (per: number) => Array.from({ length: MAX_FACTOR * per }, (_, i) => (i + 1) / per);
  const ratio = Math.round(((values[0] ?? 0) / (m.schema?.[0] ?? 1)) * 100) / 100;
  return [1, ...upTo(2), ...upTo(100)].find(gives) ?? clamp(ratio, 0.01, MAX_FACTOR);
}

/** Die genannte Einheit, sonst Wdh, außer die Übung zählt keine (Plank, Row). */
const measureOf = (p: EntryText, ex: Exercise | undefined): Measure =>
  p.measure ?? (ex && !tempoMeasuresOf(ex).includes('reps') ? standardMeasureOf(ex) : 'reps');

/** Eintrag aus einer Textzeile; ändert ggf. das Modul (Schema aus „21-15-9 Thruster“ unter „For Time“). */
function buildEntry(p: EntryText, m: Module, o: TextOptions): { entry: Entry; module: Module; known: boolean } {
  const ex = findExercise(p.name, o.exercises);
  let module = m;
  const values = p.values.slice(0, p.every === undefined ? MAX_SCHEMA : 1).map((v) => clamp(v, 1, MAX_AMOUNT));
  if (values.length > 1 && !m.schema?.length && allowsSchema(m.format.kind)) {
    const schema = values.map((v) => clamp(Math.round(v), 1, MAX_STEP));
    module = { ...m, schema, ...(m.format.kind === 'forTime' ? { format: { ...m.format, rounds: schema.length } } : {}) };
  }
  const base: Entry = ex
    ? entryFrom(ex, o.newId(), module, o.location, (load) => o.equipLabel(ex, load), o.bodyweight)
    : {
        id: o.newId(),
        name: p.name,
        measure: 'reps',
        dose: defaultDose('reps', module),
      };
  const measure = measureOf(p, ex);
  const first = values[0];
  let dose: DoseSpec = defaultDose(measure, module);
  if (p.max || (first === undefined && module.format.kind === 'intervals')) dose = { mode: 'max' };
  else if (values.length > 1 && module.schema?.length) dose = { mode: 'schema', factor: factorFor(values, measure, module) };
  else if (first !== undefined) dose = { mode: 'fixed', value: first };
  // Ziel-Tempo nur, wenn die Übung dieses Tempo hat (E-160).
  const per10 = p.target && ex?.tempi.includes(p.target.kind) ? fromPace(paceUnit(p.target.kind), p.target.shown) : undefined;
  const target = p.target && per10 && per10 > 0 && per10 <= MAX_TEMPO ? { kind: p.target.kind, per10 } : undefined;
  const ramp = p.ramp ? { ramp: { by: p.ramp, steps: [] } } : {};
  const draft: Entry = { ...base, measure, dose, ...ramp, ...(p.sides ? { sides: p.sides } : {}), ...(target ? { target } : {}) };
  const range = ex && startRange(ex, draft, module);
  let load = base.load;
  if (p.load) {
    const kind = p.load.kind ?? (ex && !hasWeights(ex) ? 'added' : undefined);
    load = {
      ...(ex && range && (usesLoad(ex) || kind === 'bodyweight') ? { range } : {}),
      ...p.load,
      ...(kind ? { kind } : {}),
    };
  } else if (ex && usesLoad(ex)) load = range && entryLoad(ex, range, o.location, o.bodyweight);
  const { load: _, equipment: equip, ...rest } = draft;
  // Zusatz bei Körpergewichtsübungen gehört zur Beschriftung („Pull-up Bar + Dip Belt“, E-156).
  const label = ex ? o.equipLabel(ex, load) : equip;
  const entry: Entry = { ...rest, ...(label ? { equipment: label } : {}), ...(load ? { load } : {}) };
  const goal = p.rpe === undefined ? entry : withRpe(entry, p.rpe, ex, module, o.location, o.bodyweight);
  return { entry: p.every === undefined ? goal : asInsert(goal, module, p.every), module, known: !!ex };
}

/** Eine Übung mit ihrem Modul und dem, was in ihrer Zeile steht. */
interface Line {
  readonly entry: Entry;
  readonly module: Module;
  readonly parts: LineParts;
}

/** Gleiches Schema und gleiche Menge? Bei einer Stufe liest der Text „10“ als feste Menge, auch wenn es 2 × 5 war. */
function sameDose(a: Line, b: Line): boolean {
  if (String(a.module.schema ?? []) !== String(b.module.schema ?? [])) return false;
  if (a.parts.dose === b.parts.dose) return true;
  const amount = (l: Line) => (l.module.schema?.length === 1 ? resolveDose(l.entry, l.module, 1).value : undefined);
  return a.entry.measure === b.entry.measure && amount(a) !== undefined && amount(a) === amount(b);
}

/** Last eines Eintrags in einem neuen Bereich. */
type LoadIn = (e: Entry, range: WorkRange) => Load;

/** Teile der Zeile, die gleich dastehen, behalten ihren Wert: Der Text rundet und nennt nicht alles (Bereich, Equipment des Ortes, Notiz). */
function untouched(now: Line, before: Line, loadIn: LoadIn): Entry {
  const { load, equipment, sides, target, ramp, ...rest } = now.entry;
  const old = before.entry;
  const same = (part: keyof LineParts) => now.parts[part] === before.parts[part];
  const { measure, dose } = sameDose(now, before) && !now.entry.insert ? old : now.entry;
  // Ohne Ziel-RPE gibt es kein „Nach RPE“ mehr (E-211): Das Gewicht im Text bleibt, aber fest.
  const was = old.load?.byRpe && rest.rpe === undefined ? (isOpenRpe(old.load) ? undefined : keepRange(old.load, undefined)) : old.load;
  // Die erste Ziel-RPE rechnet auch hier ein fehlendes Gewicht aus, wie im Blatt „Übung“.
  const first = old.rpe === undefined && load?.byRpe && targetKg(old.load) === undefined;
  const kept = load && !load.fromRange && !first ? keepRange(load, was) : load;
  const gear = same('load') && !first ? { equipment: old.equipment, load: was } : { equipment, load: kept };
  const keptSides = same('sides') ? old.sides : sides;
  const keptTarget = same('target') ? old.target : target;
  const keptRamp = same('ramp') ? old.ramp : ramp;
  const entry: Entry = {
    ...rest,
    measure,
    dose,
    ...(gear.equipment ? { equipment: gear.equipment } : {}),
    ...(gear.load ? { load: gear.load } : {}),
    ...(keptRamp ? { ramp: keptRamp } : {}),
    ...(keptSides ? { sides: keptSides } : {}),
    ...(keptTarget ? { target: keptTarget } : {}),
    ...(old.note ? { note: old.note } : {}),
  };
  const range = followedRange(old, before.module, entry, now.module);
  return range ? { ...entry, load: loadIn(entry, range) } : entry;
}

/** Übernimmt je Übung, was im Text unverändert ist (B-147); zugeordnet wird, bevor verglichen wird (B-094). */
function withUntouched(
  modules: readonly Module[],
  before: readonly Module[],
  written: ReadonlyMap<string, LineParts>,
  loadIn: LoadIn,
): Module[] {
  const lines = (list: readonly Module[]) =>
    list.flatMap((module) =>
      module.entries.map((entry): Line => ({ entry, module, parts: written.get(entry.id) ?? partsOf(entry, module) })),
    );
  const exercise = ({ entry }: Line) => entry.exerciseId ?? entry.name;
  const difference = (a: Line, b: Line) => {
    if (a.parts.load !== b.parts.load && !sameLoad(a.entry.load, b.entry.load)) return 1;
    return Object.values(a.parts).join() === Object.values(b.parts).join() ? 0 : 0.5;
  };
  const all = lines(modules);
  const old = lines(before);
  const kept = new Map<string, Entry>();
  for (const id of new Set(old.map(exercise))) {
    const now = all.filter((l) => exercise(l) === id);
    const pairs = align(
      old.filter((l) => exercise(l) === id),
      now,
      difference,
    );
    now.forEach((l, i) => {
      const pair = pairs[i];
      if (pair) kept.set(l.entry.id, untouched(l, pair, loadIn));
    });
  }
  return modules.map((m) => ({ ...m, entries: m.entries.map((e) => kept.get(e.id) ?? e) }));
}

/** Gleicher Timer im Text, gleicher Timer: auch mit dem, was er nicht nennt, z. B. die Pause zwischen den Runden bei nur einer Runde. */
function keepFormat(m: Module, old: Module): Format {
  if (formatText(m) === formatText(old)) return old.format;
  return m.format.kind === 'intervals' && old.format.kind === 'intervals'
    ? { ...m.format, skipLastRest: old.format.skipLastRest }
    : m.format;
}

/**
 * Was der Text nicht nennt, bleibt vom bisherigen Modul: Übergang, eigener Titel und die Wahl zur letzten Pause (B-113).
 * Zusammen gehören Module mit gleicher Rolle und gleichem Timer, zuerst die mit unverändertem Text.
 */
function withUnwritten(modules: readonly Module[], before: readonly Module[]): Module[] {
  const fits = (a: Module, b: Module) => a.role === b.role && a.format.kind === b.format.kind;
  const pairs = align(before, modules, (a, b) => (!fits(a, b) ? 2 : moduleText(a) === moduleText(b) ? 0 : 1));
  return modules.map((m, i) => {
    const old = pairs[i];
    if (!old || !fits(old, m)) return m;
    return { ...m, format: keepFormat(m, old), title: old.title, transition: old.transition };
  });
}

/** „Cindy – AMRAP 20“, „Fran 21-15-9“, „Helen (3 rounds for time)“: Name und Timer in einer Zeile. */
function titleAndTimer(line: string): readonly [string, string] | undefined {
  const words = line.split(/\s+/);
  for (let i = 1; i < words.length; i++) {
    const timer = words
      .slice(i)
      .join(' ')
      .replace(/^[(–-]+\s*|\)$/g, '');
    // „Monday AMRAP“ bleibt ein Name.
    if (!/\d|for\s*time/i.test(timer)) return undefined;
    const h = parseHeader(timer);
    const title = words.slice(0, i).join(' ');
    if (SCHEMA_LINE.test(timer) || SCHEMA_START.test(timer) || (h?.timed && h.format.kind !== 'rest'))
      return [title.replace(/[\s:(|,–-]+$/, ''), timer];
  }
  return undefined;
}

/** Text → Module. Name aus „# …“ oder aus der ersten Zeile, die weder Kopf noch Übung mit Menge ist. Nie direkt starten: immer erst in den Editor. */
export function parseWorkoutText(text: string, o: TextOptions): ParsedText {
  const before = o.before ?? [];
  const modules: Module[] = [];
  const unknown: UnknownName[] = [];
  const unread: UnreadLine[] = [];
  const written = new Map<string, LineParts>();
  let name: string | undefined;
  /** Dem letzten Modul fehlt noch der Timer: Bisher steht nur Rolle oder Schema da. */
  let untimed = false;
  /** Die Zeile direkt darüber war eine Übung. */
  let listed = false;
  /** Pause direkt unter den Übungen; folgt nichts mehr, liegt sie zwischen den Runden (B-224). */
  let under: Module | undefined;
  /** Fenster des letzten Moduls; ihre Reihenfolge steht erst fest, wenn alle gelesen sind. */
  let windows: Window[] = [];

  const last = () => modules[modules.length - 1];
  const putLast = (m: Module) => void modules.splice(-1, 1, m);
  const known = (n: string) => !!findExercise(n, o.exercises) || before.some((m) => m.entries.some((e) => e.name === n));

  const addEntry = (line: number, text: EntryText) => {
    const p = isRange(text.values) && !last()?.schema?.length ? { ...text, values: text.values.slice(0, 1) } : text;
    // „21-15-9 KB Thrusters“ ohne Timer ist For Time (B-224).
    const m = last() ?? newModule(o.newId(), 'Hauptteil', p.values.length > 1 ? 'forTime' : 'amrap');
    const { entry, module, known } = buildEntry(p, m, o);
    const all = partsOf(entry, module);
    // Nur was wirklich dasteht, nicht die Vorbelegung.
    written.set(entry.id, {
      dose: p.max || p.values.length ? all.dose : '',
      load: p.load ? all.load : '',
      ramp: all.ramp,
      target: all.target,
      rpe: all.rpe,
      sides: p.sides ? all.sides : '',
      insert: all.insert,
    });
    putLast(withInsertLast({ ...module, entries: [...module.entries, entry] }));
    // „Min 1+2: Foo“ sind zwei Einträge, gefragt wird nur einmal.
    if (known || unknown.some((u) => u.line === line && u.name === p.name)) return;
    unknown.push({ line, name: p.name, suggestions: similarExercises(p.name, o.exercises).map((e) => e.name) });
  };

  const read = (s: string) => parseEntryText(s, known);
  /** Lauter bekannte Übungen, je so lang wie möglich: „Clean and Press and Pull-ups“ sind zwei. */
  const knownIn = (parts: readonly string[]): EntryText[] => {
    for (let end = parts.length; end > 0; end -= 2) {
      const p = read(parts.slice(0, end).join(''));
      if (!p || !known(p.name)) continue;
      const rest = knownIn(parts.slice(end + 1));
      return rest.length || end === parts.length ? [p, ...rest] : [];
    }
    return [];
  };
  /** Mehrere Übungen in einer Zeile, nur wenn jeder Teil eine nennt; „Thruster, 10 Wdh“ ist eine. */
  const several = (raw: string): EntryText[] => {
    const pieces = raw.split(NEXT_NAME);
    // Mehr, als in ein Modul passt, braucht niemand zu suchen.
    const names = pieces.length > 2 * MAX_ENTRIES ? [] : knownIn(pieces);
    if (!names.length) {
      const parts = raw.split(NEXT_ENTRY).map(read);
      return parts.length > 1 && parts.every((p) => p !== undefined) ? parts : [];
    }
    // „10 KB Swings und Burpees“ sind je 10; eine Übung in Sekunden oder Kalorien erbt nichts und vererbt nichts.
    let amount: Pick<EntryText, 'max' | 'values'> | undefined;
    return names.map((p) => {
      const reps = measureOf(p, findExercise(p.name, o.exercises)) === 'reps';
      if (p.max || p.values.length) amount = reps ? p : undefined;
      return amount && reps ? { ...p, max: amount.max, values: amount.values } : p;
    });
  };

  /** Übungen einer Zeile: eine oder mehrere, von denen jede gelesen ist. */
  const entriesIn = (raw: string): readonly EntryText[] => {
    const whole = read(raw);
    const parts = whole && known(whole.name) ? [] : several(raw);
    return parts.length ? parts : whole ? [whole] : [];
  };

  /** Fenster eines EMOM im Wechsel haben je eine Übung, eine Pause als Fenster gibt es nicht (E-255). */
  const closeWindows = () => {
    const m = last();
    const all = windows;
    windows = [];
    if (!all.length || m?.format.kind !== 'everyX') return;
    const turns = m.entries.length ? undefined : inTurns(all, m.format.rounds);
    const missed = new Set(turns ? [] : all);
    if (turns) putLast({ ...m, format: { ...m.format, turns: true } });
    for (const w of turns ?? []) {
      const [found, more] = /^(?:pause|rest)\b/i.test(w.text) ? [] : entriesIn(w.text);
      if (found && !more) addEntry(w.line, found);
      else missed.add(w);
    }
    for (const { line, label, text } of missed) unread.push({ line, text: `${label}: ${text}` });
  };

  /** Eine Zeile kommt ganz an oder wird gemeldet. Trenner wie „---“ sagen nichts. */
  const addEntries = (line: number, raw: string) => {
    under = undefined;
    const labelled = last()?.format.kind === 'everyX' ? windowsIn(line, raw) : [];
    if (labelled.length) return void windows.push(...labelled);
    // „Min 1:“ allein in einer Zeile, die Übung darunter.
    const open = windows.at(-1);
    if (open && !open.text) return void windows.splice(-1, 1, { ...open, line, text: raw });
    const found = entriesIn(raw);
    const room = open || last()?.format.kind === 'rest' ? 0 : MAX_ENTRIES - (last()?.entries.length ?? 0);
    // Ein Einschub braucht ein Modul, das noch einen nimmt (E-264).
    const host = last();
    const takes = host && allowsInsert(host.format.kind) && !insertOf(host) ? 1 : 0;
    const inserts = found.filter((p) => p.every !== undefined);
    const fits = inserts.length <= takes && inserts.every((p) => !p.max && p.values.length < 2);
    listed = found.length > 0 && found.length <= room && fits;
    if (listed) for (const p of found) addEntry(line, p);
    else if (found.length || /\d/.test(raw)) unread.push({ line, text: raw });
  };

  const addSchema = (schema: readonly number[]) => {
    closeWindows();
    const m = last();
    if (m && !m.entries.length && !m.schema && allowsSchema(m.format.kind)) return putLast(withSchema(m, schema));
    untimed = true;
    modules.push(withSchema({ ...newModule(o.newId()), format: { kind: 'forTime', rounds: 1 } }, schema));
  };

  /** „3 Runden“, Übungen und zuletzt „1 min Pause“ sind ein Modul. So wie die App schreibt, steht die Pause allein. */
  const closeRound = () => {
    const [m, rest] = modules.slice(-2);
    const f = m?.format;
    if (m && f?.kind === 'forTime' && f.rounds > 1 && !f.roundRestSec && rest === under && rest?.format.kind === 'rest')
      modules.splice(-2, 2, { ...m, format: { ...f, roundRestSec: rest.format.durationSec } });
    under = undefined;
  };

  /** Schema, Cap oder Pause zwischen den Runden allein in einer Zeile: gehört zum Modul darüber (B-204). */
  const readDetail = (line: number, raw: string): boolean => {
    const detail = raw.replace(/^\((.*)\)$/, '$1');
    const schema = detail.match(SCHEMA_LINE)?.[1];
    if (schema) addSchema(steps(schema));
    const cap = respelled(detail).match(CAP_LINE);
    const pause = detail.match(ROUND_REST_LINE);
    if (!cap && !pause) return !!schema;
    closeRound();
    const m = last();
    if (m?.format.kind === 'forTime') putLast({ ...m, format: withLimits(m.format, cap, pause) });
    else unread.push({ line, text: raw });
    return true;
  };

  const readHeader = (line: number, h: Header) => {
    closeWindows();
    const m = last();
    const both = m && sameForTime(m.format, h.format);
    const open = (untimed || both) && m && !m.entries.length && !h.named && h.format.kind !== 'rest' ? m : undefined;
    untimed = !h.timed;
    const next = withSchema({ ...(open ?? newModule(o.newId(), h.role)), format: (open && both) || h.format }, h.schema ?? open?.schema);
    if (open) putLast(next);
    else modules.push(next);
    under = listed && h.format.kind === 'rest' ? next : undefined;
    listed = false;
    if (h.inline) addEntries(line, h.inline);
  };

  /** „Open 24.1“ ist ein Name, „KB Swing x 15“ schon eine Übung. */
  const isName = (raw: string) => {
    const p = parseEntryText(raw, known);
    return !/^[-•*–\d]|^max\b/i.test(raw) && !(p && (p.max || p.values.length) && known(p.name));
  };

  const readLine = (line: number, raw: string): void => {
    // „# Name“ wie in Notizen; weitere Überschriften sind nur Gliederung.
    if (raw.startsWith('#')) name ??= raw.replace(/^#+\s*/, '').slice(0, MAX_NAME) || undefined;
    else if (!readDetail(line, raw)) {
      // „A) EMOM 10“, „1. AMRAP 12“
      const inWindow = last()?.format.kind === 'everyX' && windowsIn(line, raw).length > 0;
      const h = inWindow ? undefined : (parseHeader(raw) ?? parseHeader(raw.replace(/^(?:[a-z]|\d{1,2})[.)]\s+/i, '')));
      if (h) {
        readHeader(line, h);
        if (h.partly) unread.push({ line, text: raw });
      } else if (name === undefined && !modules.length && isName(raw)) {
        const [title, timer] = titleAndTimer(raw) ?? [raw];
        name = title.slice(0, MAX_NAME);
        if (timer) readLine(line, timer);
      } else addEntries(line, raw);
    }
  };

  text.split(/\r?\n/).forEach((raw, i) => {
    // Aus Webseiten und PDFs kommt „21–15–9“ mit langem Strich.
    const line = allSteps(raw.trim().replace(/(\d)[–‑](?=\d)/g, '$1-'));
    const death = deathBy(line);
    if (death && !modules.length) name ??= line.slice(0, MAX_NAME);
    for (const l of death ?? [line]) if (l) readLine(i + 1, l);
    if (line) return;
    closeRound();
    listed = false;
  });
  closeWindows();
  closeRound();
  const byId = new Map(o.exercises.map((x) => [x.id, x]));
  // Folgt der Bereich neuen Wdh, bleibt das Gewicht, das im Text steht; ohne eines kommt es aus dem Steckbrief (E-323).
  const loadIn: LoadIn = (e, range) => {
    const ex = byId.get(e.exerciseId ?? '');
    const isWritten = e.load?.kg !== undefined || e.load?.kind !== undefined;
    return isWritten || !ex ? { ...keepRange(e.load ?? {}, undefined), range } : entryLoad(ex, range, o.location, o.bodyweight, e.load);
  };
  const kept = withUntouched(withUnwritten(modules.slice(0, MAX_MODULES), before), before, written, loadIn);
  // Schema und Runden stehen erst jetzt fest, und mit ihnen, wie viele Gewichte es gibt (E-262).
  const label = (ex: Exercise, _: Location | undefined, load?: Load) => o.equipLabel(ex, load);
  const ready = kept.map((m) => ({
    ...m,
    entries: m.entries.map((e) => withSteps(e, m, byId.get(e.exerciseId ?? ''), o.location, label, o.bodyweight)),
  }));
  return { ...(name ? { name } : {}), modules: ready, unknown, unread: unread.sort((a, b) => a.line - b.line) };
}

// —— Schreiben ——

const de = (n: number) => String(Math.round(n * 100) / 100).replace('.', ',');
const clock = (sec: number) => (sec % 60 === 0 ? `${sec / 60}` : `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`);

function formatText(m: Module): string {
  const f = m.format;
  const schema = m.schema?.length ? ` ${m.schema.join('-')}` : '';
  switch (f.kind) {
    case 'forTime': {
      const rounds = !m.schema?.length && f.rounds > 1 ? `${f.rounds} Runden ` : '';
      const pause = roundRest(m) > 0 ? `, Pause ${clock(roundRest(m))}` : '';
      return `${rounds}For Time${schema}${pause}${f.capSec ? `, Cap ${clock(f.capSec)}` : ''}`;
    }
    case 'amrap':
      return `AMRAP ${clock(f.durationSec)}${schema}`;
    case 'amrapUntilCap':
      return `AMRAP in der Restzeit${schema}`;
    case 'everyX':
      return `${f.intervalSec % 60 === 0 ? `E${f.intervalSec === 60 ? '' : f.intervalSec / 60}MOM` : `Alle ${f.intervalSec} s`} x ${f.rounds}${f.turns ? ' im Wechsel' : ''}${schema}`;
    case 'intervals':
      if (f.stepSec) return `Intervalle ${workSteps(f).join('-')}, Pause ${f.restSec}`;
      return `${f.rounds} x ${f.workSec}/${f.restSec}${schema}`;
    case 'rest':
      return `Pause ${clock(f.durationSec)}`;
  }
}

const UNIT_TEXT: Record<Measure, string> = { reps: '', seconds: ' s', calories: ' cal', meters: ' m' };
const SIDE_TEXT: Record<SideFlow, string> = { alternating: ' alternating', sequential: ' je Seite', perRound: ' Seite je Runde' };

function targetValue(t: Target): string {
  const u = paceUnit(t.kind);
  const shown = toPace(u, t.per10);
  return u.kind === 'split' ? formatClock(shown * 1000, false) : de(shown);
}

function doseText(e: Entry, m: Module): string {
  const d = e.dose;
  const unit = UNIT_TEXT[e.measure];
  if (d.mode === 'max') return `max${unit} `;
  if (d.mode === 'fixed') return e.measure === 'reps' ? `${de(d.value)}x ` : `${de(d.value)}${unit} `;
  // Ohne Angabe liest „Als Text“ das Schema in der Einheit der Übung; jede andere steht dabei (B-113).
  if (!m.schema?.length || (d.factor === 1 && e.measure === 'reps')) return '';
  return `${m.schema.map((_, i) => de(resolveDose(e, m, i + 1).value ?? 1)).join('-')}${unit} `;
}

function loadText({ load: l }: Entry): string {
  const kg = l?.want ?? l?.kg;
  if (l?.kind === 'bodyweight') return ' w/ BW';
  if (!l || kg === undefined) return '';
  const count = l.count && l.count > 1 ? `${l.count}x` : '';
  const sign = l.kind === 'added' ? '+' : l.kind === 'assist' ? '-' : '';
  return ` w/ ${count}${sign}${de(kg)}kg${l.via ? ` ${VIA_TEXT[l.via]}` : ''}`;
}

const rampText = ({ ramp }: Entry): string => (ramp ? ` ${ramp.by < 0 ? '-' : '+'}${de(Math.abs(ramp.by))}kg je Runde` : '');
const targetText = ({ target: t }: Entry): string => (t ? ` @ ${targetValue(t)}${TARGET_TEXT[t.kind]}` : '');
const rpeText = ({ rpe }: Entry): string => (rpe === undefined ? '' : ` @ RPE ${rpe}`);
const sideText = (e: Entry): string => (e.sides ? SIDE_TEXT[e.sides] : '');

/** Was in der Zeile um den Namen herum steht. */
interface LineParts {
  readonly dose: string;
  readonly load: string;
  readonly ramp: string;
  readonly target: string;
  readonly rpe: string;
  readonly sides: string;
  readonly insert: string;
}
const partsOf = (e: Entry, m: Module): LineParts => ({
  dose: doseText(e, m),
  load: loadText(e),
  ramp: rampText(e),
  target: targetText(e),
  rpe: rpeText(e),
  sides: sideText(e),
  insert: e.insert ? ` alle ${clock(e.insert.everySec)} min` : '',
});

function entryText(e: Entry, m: Module): string {
  const { dose, load, ramp, target, rpe, sides, insert } = partsOf(e, m);
  return `- ${dose}${e.name}${load}${ramp}${target}${rpe}${sides}${insert}`;
}

const moduleText = (m: Module): string =>
  [`${m.format.kind === 'rest' ? '' : `${m.role}: `}${formatText(m)}`, ...m.entries.map((e) => entryText(e, m))].join('\n');

/** Workout → Text in derselben Schreibweise, z. B. zum Kopieren in Notizen. Übergänge und eigene Titel fehlen. */
export function workoutToText(w: Workout): string {
  return [w.name ? `# ${w.name}` : '', ...w.modules.map(moduleText)].filter(Boolean).join('\n\n');
}
