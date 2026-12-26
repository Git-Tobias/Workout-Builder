// Workout als Text (E-067, Doku 15 „Schnelleingabe als Text“): Tobis Schreibweise lesen und schreiben.
// Lesen ist bewusst nachsichtig (Deutsch und Englisch, Mehrzahl, Groß/klein); was unklar bleibt, zeigt der
// Editor zur Kontrolle. Die Schlüsselwörter sind Teil der Schreibweise, keine Oberflächentexte.
import type { Location } from '../equipment/location';
import { type Exercise, hasWeights, MAX_KG, MAX_TEMPO, standardMeasureOf, tempoMeasuresOf } from '../library/exercise';
import { findExercise, similarExercises } from '../library/match';
import { fromPace, paceUnit, toPace } from '../rules/pace';
import { resolveDose, roundRest } from '../timer/dose';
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
} from '../timer/model';
import { align } from './align';
import { keepRange, sameLoad } from './body';
import {
  allowsSchema,
  defaultDose,
  defaultFormat,
  entryFrom,
  entryLoad,
  isOpenRpe,
  newModule,
  startRange,
  targetKg,
  usesLoad,
  withRpe,
  withSchema,
} from './edit';
import { MAX_ENTRIES, MAX_MODULES, MAX_NAME, MAX_ROUNDS, MAX_SCHEMA } from './schema';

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
  [/^warm[\s-]?up\b/i, 'Warm-up'],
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
const ROUNDS = 'rounds?|runden|rds?';
const FORMATS: readonly (readonly [RegExp, (m: RegExpMatchArray) => Format])[] = [
  [
    new RegExp(String.raw`^tabata\b(?:\s*[x×:,]?\s*(\d+)\s*(?:${ROUNDS})\b)?`, 'i'),
    (m) => ({ kind: 'intervals', workSec: 20, restSec: 10, rounds: rounds(m[1], 8), skipLastRest: true }),
  ],
  [/^amrap\s+in\s+der\s+restzeit\b/i, () => ({ kind: 'amrapUntilCap' })],
  [
    new RegExp(String.raw`^amrap\b(?:\s*${T}\s*(min|s|['′])?)?`, 'i'),
    (m) => (m[1] ? { kind: 'amrap', durationSec: duration(seconds(m[1], m[2], 'min')) } : defaultFormat('amrap')),
  ],
  [new RegExp(String.raw`^x\s*(?:${ROUNDS})\b`, 'i'), () => defaultFormat('amrap')],
  [new RegExp(String.raw`^(\d+)\s*(?:${ROUNDS}|rft)\b(?:\s*for\s*time)?`, 'i'), (m) => ({ kind: 'forTime', rounds: rounds(m[1], 1) })],
  [new RegExp(String.raw`^for\s*time\b(?:\s*:?\s*(\d+)\s*(?:${ROUNDS})\b)?`, 'i'), (m) => ({ kind: 'forTime', rounds: rounds(m[1], 1) })],
  [
    // „EMOM x 12“ = 12 Fenster, „E2MOM 20 min“ = 20 Minuten, also 10 Fenster (B-112).
    new RegExp(String.raw`^e(\d*(?::\d{2})?)mom\b(?:\s*[x×]?\s*(\d+)(?:\s*(min|${ROUNDS})\b)?)?`, 'i'),
    (m) => everyX(seconds(m[1] || '1', 'min', 'min'), m[2], m[3]),
  ],
  [
    // „Alle 90 s x 8“, „Every 2 min for 20 min“, „Alle 2 min, 10 Runden“
    new RegExp(
      String.raw`^(?:alle|every)\s*${T}\s*(s|min)?(?:\s*[x×]\s*(\d+)(?:\s*(?:${ROUNDS})\b)?|\s*,?\s*(?:(?:for|für|[x×])\s*)?(\d+)\s*(min|${ROUNDS}|mal)\b)`,
      'i',
    ),
    (m) => everyX(seconds(m[1] ?? '60', m[2], 's'), m[3] ?? m[4], m[5]),
  ],
  [
    /^(\d+)\s*[x×]\s*(\d+)\s*\/\s*(\d+)/,
    (m) => ({
      kind: 'intervals',
      rounds: rounds(m[1], 8),
      workSec: duration(num(m[2] ?? '20')),
      restSec: clamp(num(m[3] ?? '10'), 0, MAX_SEC),
      skipLastRest: true,
    }),
  ],
  [
    new RegExp(String.raw`^(?:pause|rest)\b(?:\s*:?\s*${T}\s*(s|min)?)?`, 'i'),
    (m) => ({ kind: 'rest', durationSec: m[1] ? duration(seconds(m[1], m[2], 'min')) : 120 }),
  ],
];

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

/** Andere Schreibweisen vom Whiteboard und aus dem Netz in die, die `FORMATS` liest (B-164, E-246). */
const SPELLINGS: readonly (readonly [RegExp, string])[] = [
  [/(\d)\s*-?\s*(?:minutes?|minuten?|mins?)(?![a-zäöü])\.?/gi, '$1 min'],
  [/(\d)\s*-?\s*(?:seconds?|sekunden?|sec|sek|s)(?![a-zäöü])\.?/gi, '$1 s'],
  // „Complete as many rounds as possible in 20 minutes of:“, „AMRAP: 12 min“; „AMRAP: 15 KB Swings“ nennt schon die Übung.
  [/^(?:complete\s+)?as\s+many\s+(?:rounds|reps)(?:\s+and\s+reps)?\s+as\s+possible\b/i, 'AMRAP'],
  [/^every\s+minute(?:\s+on\s+the\s+minute)?\b/i, 'EMOM'],
  [/^(amrap|e[\d:]*mom)\s+(?:in|for|für)\s+(?=\d)/i, '$1 '],
  [/^(amrap|e[\d:]*mom)\s*[:–-]\s*(?=\d+(?::\d{2}|\s*min)(?![\da-zäöü]))/i, '$1 '],
  [/\bauf\s+zeit\b/i, 'for time'],
  [/\s+of\s*:?\s*$/i, ''],
  [/(\d+:\d{2}|\d+\s*min)\s*(?:time[\s-]*)?(?:cap|limit)\b/i, 'Cap $1'],
  // „1 min Pause zwischen den Runden“, „2 min rest“
  [new RegExp(String.raw`(\d+(?::\d{2})?(?:\s*(?:min|s))?)\s+(?:pause|rest)\s+${BETWEEN}`, 'i'), 'Pause $1'],
  [/^(\d+(?::\d{2})?(?:\s*(?:min|s))?)\s+(?:pause|rest)\b/i, 'Pause $1'],
  [/^(?:intervalle?|intervals?)\s+(?=\d)/i, ''],
  [/(\d+)\s*s\s*(?:arbeit|work|on|an)\s*[,/]?\s*(\d+)\s*s\s*(?:pause|rest|off|aus)\b/i, '$1/$2'],
  // „5 Runden 40/20“, „5x40s/20s“, „40/20 x 5“; „5 Runden 15/12 cal Airbike“ ist eine Übung.
  [
    new RegExp(
      String.raw`^(\d+)\s*(?:[x×]|(?:${ROUNDS})\b(?:\s+of\b)?)\s*(\d+)\s*s?\s*\/\s*(\d+)(?:\s*s\b)?(?!\d|\s*(?:k?cal|kal|m|meter|kg|wdh|reps?)\b)`,
      'i',
    ),
    '$1 x $2/$3',
  ],
  [new RegExp(String.raw`^(\d+)\s*s?\s*\/\s*(\d+)\s*s?\s*[x×]\s*(\d+)(?:\s*(?:${ROUNDS})\b)?`, 'i'), '$3 x $1/$2'],
  [/^(\d+(?::\d{2})?)\s*(?:min\b|['′])?\s*(amrap|e\d*mom)\b/i, '$2 $1 min'],
  [/^(amrap|emom)(?=\d)/i, '$1 '],
  [/^rft\s*(\d+)/i, '$1 rft'],
  [/^(\d+(?:-\d+)+)(?:\s*reps?)?\s+for\s*time\b/i, 'For Time $1'],
];
const respelled = (s: string) => SPELLINGS.reduce((t, [re, to]) => t.replace(re, to), s);

/** „21-15-9“ oder „21-15-9 reps for time of:“ allein in einer Zeile (B-204). */
const SCHEMA_LINE = /^(\d+(?:\s*-\s*\d+)+)(?:\s*(?:reps?|wdh))?(?:\s+(?:for\s*time|auf\s+zeit))?(?:\s+of)?\s*:?$/i;
const steps = (schema: string) =>
  schema
    .split('-')
    .slice(0, MAX_SCHEMA)
    .map((v) => clamp(Number(v), 1, MAX_STEP));

const CAP = new RegExp(String.raw`\b(?:time[\s-]*cap|zeitlimit|cap|tc)\s*:?\s*${T}\s*(min|s)?`, 'i');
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
  // Eigene Rolle vor dem Doppelpunkt („Timer: 8 x 20/10“), wenn danach ein Timer steht.
  const own = role ? undefined : rest.match(/^([a-zäöü][\w äöüß-]{0,23}):\s*/i);
  const afterOwn = own ? respelled(rest.slice(own[0].length)) : undefined;
  if (own?.[1] && afterOwn !== undefined && FORMATS.some(([re]) => re.test(afterOwn))) {
    role = own[1].trim();
    rest = afterOwn;
  }
  rest = respelled(rest);
  let format: Format | undefined;
  for (const [re, make] of FORMATS) {
    const m = rest.match(re);
    if (m) {
      format = make(m);
      rest = rest.slice(m[0].length);
      break;
    }
  }
  if (!role && !format) return undefined;
  const schemaMatch = rest.match(/\b\d+(?:-\d+)+\b(?:\s*(?:reps?|wdh)\b)?/);
  if (schemaMatch) rest = rest.replace(schemaMatch[0], '');
  const cap = rest.match(CAP);
  if (cap) rest = rest.replace(cap[0], '');
  rest = rest.replace(/\bfor\s*time\b/i, '');
  // „5 Runden For Time, Pause 3“ = Pause zwischen den Runden (E-186).
  const pause = format?.kind === 'forTime' ? rest.match(ROUND_REST) : null;
  if (pause) rest = rest.replace(pause[0], '');
  let f = withLimits(format ?? (role === undefined ? defaultFormat('amrap') : { kind: 'forTime', rounds: 1 }), cap, pause);
  const inline = rest.replace(/^[\s:,;\-–()]+|[\s:,;]+$/g, '');
  // Eine Zahl allein hinter dem Timer ist ein Schema mit einer Stufe (B-146); „5 Runden For Time 10“ bleibt bei 5 Runden.
  const single = format && !(f.kind === 'forTime' && f.rounds > 1) && /^\d+$/.test(inline) ? inline : undefined;
  const written = allowsSchema(f.kind) ? (schemaMatch?.[0].match(/[\d-]+/)?.[0] ?? single) : undefined;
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
/** „10/10 DB Snatch“ = 10 je Seite (E-031). */
const BOTH = /^(\d+)\s*\/\s*\1(?=\s+[a-zäöü])/i;
/** „10 Burpees, 15 KB Swings, 200 m Run“: Hinter dem Trennzeichen steht wieder eine Menge, keine Last (E-246). */
const NEXT_ENTRY = /(?:\s*[,;]|\s\+)\s+(?=(?:max\b|\d)(?!\d*(?:[.,]\d+)?\s*kg\b))/i;

interface EntryText {
  readonly name: string;
  readonly measure?: Measure;
  readonly max: boolean;
  readonly values: readonly number[];
  readonly load?: Load;
  readonly sides?: SideFlow;
  readonly target?: { readonly kind: TempoKind; readonly shown: number };
  readonly rpe?: number;
}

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
  const tg = t.match(TARGET);
  const target = tg?.[1] && tg[2] ? { kind: targetKind(tg[2]), shown: shownOf(tg[1]) } : undefined;
  if (tg) t = t.replace(tg[0], ' ');
  t = t.replace(PAIR, '$1').replace(POUNDS, toKg);
  if (BOTH.test(t)) {
    sides ??= 'sequential';
    t = t.replace(BOTH, '$1');
  }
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
  // „x 5“ nennt keine Übung.
  if (!/[a-zäöü]{2}/i.test(name) && !(name && known(name))) return undefined;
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
    ...(sides ? { sides } : {}),
    ...(target ? { target } : {}),
    ...(rpe === undefined ? {} : { rpe }),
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

/** Eintrag aus einer Textzeile; ändert ggf. das Modul (Schema aus „21-15-9 Thruster“ unter „For Time“). */
function buildEntry(p: EntryText, m: Module, o: TextOptions): { entry: Entry; module: Module; known: boolean } {
  const ex = findExercise(p.name, o.exercises);
  let module = m;
  const values = p.values.slice(0, MAX_SCHEMA).map((v) => clamp(v, 1, MAX_AMOUNT));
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
  const measure: Measure = p.measure ?? (ex && !tempoMeasuresOf(ex).includes('reps') ? standardMeasureOf(ex) : 'reps');
  const first = values[0];
  let dose: DoseSpec = defaultDose(measure, module);
  if (p.max || (first === undefined && module.format.kind === 'intervals')) dose = { mode: 'max' };
  else if (values.length > 1 && module.schema?.length) dose = { mode: 'schema', factor: factorFor(values, measure, module) };
  else if (first !== undefined) dose = { mode: 'fixed', value: first };
  // Ziel-Tempo nur, wenn die Übung dieses Tempo hat (E-160).
  const per10 = p.target && ex?.tempi.includes(p.target.kind) ? fromPace(paceUnit(p.target.kind), p.target.shown) : undefined;
  const target = p.target && per10 && per10 > 0 && per10 <= MAX_TEMPO ? { kind: p.target.kind, per10 } : undefined;
  const draft: Entry = { ...base, measure, dose, ...(p.sides ? { sides: p.sides } : {}), ...(target ? { target } : {}) };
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
  return { entry: goal, module, known: !!ex };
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

/** Teile der Zeile, die gleich dastehen, behalten ihren Wert: Der Text rundet und nennt nicht alles (Bereich, Equipment des Ortes, Notiz). */
function untouched(now: Line, before: Line): Entry {
  const { load, equipment, sides, target, ...rest } = now.entry;
  const old = before.entry;
  const same = (part: keyof LineParts) => now.parts[part] === before.parts[part];
  const { measure, dose } = sameDose(now, before) ? old : now.entry;
  // Ohne Ziel-RPE gibt es kein „Nach RPE“ mehr (E-211): Das Gewicht im Text bleibt, aber fest.
  const was = old.load?.byRpe && rest.rpe === undefined ? (isOpenRpe(old.load) ? undefined : keepRange(old.load, undefined)) : old.load;
  // Die erste Ziel-RPE rechnet auch hier ein fehlendes Gewicht aus, wie im Blatt „Übung“.
  const first = old.rpe === undefined && load?.byRpe && targetKg(old.load) === undefined;
  const kept = load && !load.fromRange && !first ? keepRange(load, was) : load;
  const gear = same('load') && !first ? { equipment: old.equipment, load: was } : { equipment, load: kept };
  const keptSides = same('sides') ? old.sides : sides;
  const keptTarget = same('target') ? old.target : target;
  return {
    ...rest,
    measure,
    dose,
    ...(gear.equipment ? { equipment: gear.equipment } : {}),
    ...(gear.load ? { load: gear.load } : {}),
    ...(keptSides ? { sides: keptSides } : {}),
    ...(keptTarget ? { target: keptTarget } : {}),
    ...(old.note ? { note: old.note } : {}),
  };
}

/** Übernimmt je Übung, was im Text unverändert ist (B-147); zugeordnet wird, bevor verglichen wird (B-094). */
function withUntouched(modules: readonly Module[], before: readonly Module[], written: ReadonlyMap<string, LineParts>): Module[] {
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
      if (pair) kept.set(l.entry.id, untouched(l, pair));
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
    if (SCHEMA_LINE.test(timer) || (h?.timed && h.format.kind !== 'rest')) return [title.replace(/[\s:(|,–-]+$/, ''), timer];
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

  const last = () => modules[modules.length - 1];
  const putLast = (m: Module) => void modules.splice(-1, 1, m);
  const known = (n: string) => !!findExercise(n, o.exercises) || before.some((m) => m.entries.some((e) => e.name === n));

  const addEntry = (line: number, p: EntryText) => {
    const m = last() ?? newModule(o.newId());
    const { entry, module, known } = buildEntry(p, m, o);
    const all = partsOf(entry, module);
    // Nur was wirklich dasteht, nicht die Vorbelegung.
    written.set(entry.id, {
      dose: p.max || p.values.length ? all.dose : '',
      load: p.load ? all.load : '',
      target: all.target,
      rpe: all.rpe,
      sides: p.sides ? all.sides : '',
    });
    putLast({ ...module, entries: [...module.entries, entry] });
    if (!known) unknown.push({ line, name: p.name, suggestions: similarExercises(p.name, o.exercises).map((e) => e.name) });
  };

  /** Eine Zeile kommt ganz an oder wird gemeldet. Trenner wie „---“ sagen nichts. */
  const addEntries = (line: number, raw: string) => {
    const read = (s: string) => parseEntryText(s, known);
    const whole = read(raw);
    const parts = whole && known(whole.name) ? [whole] : raw.split(NEXT_ENTRY).map(read);
    // Nur trennen, wenn jeder Teil eine Übung nennt; „Thruster, 10 Wdh“ ist eine.
    const found = parts.every((p) => p !== undefined) ? parts : whole ? [whole] : [];
    const room = last()?.format.kind === 'rest' ? 0 : MAX_ENTRIES - (last()?.entries.length ?? 0);
    if (found.length && found.length <= room) for (const p of found) addEntry(line, p);
    else if (found.length || /\d/.test(raw)) unread.push({ line, text: raw });
  };

  const addSchema = (schema: readonly number[]) => {
    const m = last();
    if (m && !m.entries.length && !m.schema && allowsSchema(m.format.kind)) return putLast(withSchema(m, schema));
    untimed = true;
    modules.push(withSchema({ ...newModule(o.newId()), format: { kind: 'forTime', rounds: 1 } }, schema));
  };

  /** Schema, Cap oder Pause zwischen den Runden allein in einer Zeile: gehört zum Modul darüber (B-204). */
  const readDetail = (line: number, raw: string): boolean => {
    const detail = raw.replace(/^\((.*)\)$/, '$1');
    const schema = detail.match(SCHEMA_LINE)?.[1];
    if (schema) addSchema(steps(schema));
    const cap = respelled(detail).match(CAP_LINE);
    const pause = detail.match(ROUND_REST_LINE);
    if (!cap && !pause) return !!schema;
    const m = last();
    if (m?.format.kind === 'forTime') putLast({ ...m, format: withLimits(m.format, cap, pause) });
    else unread.push({ line, text: raw });
    return true;
  };

  const readHeader = (line: number, h: Header) => {
    const m = last();
    const open = untimed && m && !m.entries.length && !h.named && h.format.kind !== 'rest' ? m : undefined;
    untimed = !h.timed;
    const next = withSchema({ ...(open ?? newModule(o.newId(), h.role)), format: h.format }, h.schema ?? open?.schema);
    if (open) putLast(next);
    else modules.push(next);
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
      const h = parseHeader(raw);
      if (h) readHeader(line, h);
      else if (name === undefined && !modules.length && isName(raw)) {
        const [title, timer] = titleAndTimer(raw) ?? [raw];
        name = title.slice(0, MAX_NAME);
        if (timer) readLine(line, timer);
      } else addEntries(line, raw);
    }
  };

  text.split(/\r?\n/).forEach((raw, i) => {
    // Aus Webseiten und PDFs kommt „21–15–9“ mit langem Strich.
    const line = raw.trim().replace(/(\d)[–‑](?=\d)/g, '$1-');
    if (line) readLine(i + 1, line);
  });
  const kept = withUntouched(withUnwritten(modules.slice(0, MAX_MODULES), before), before, written);
  return { ...(name ? { name } : {}), modules: kept, unknown, unread };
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
      return `${f.intervalSec % 60 === 0 ? `E${f.intervalSec === 60 ? '' : f.intervalSec / 60}MOM` : `Alle ${f.intervalSec} s`} x ${f.rounds}${schema}`;
    case 'intervals':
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

const targetText = ({ target: t }: Entry): string => (t ? ` @ ${targetValue(t)}${TARGET_TEXT[t.kind]}` : '');
const rpeText = ({ rpe }: Entry): string => (rpe === undefined ? '' : ` @ RPE ${rpe}`);
const sideText = (e: Entry): string => (e.sides ? SIDE_TEXT[e.sides] : '');

/** Was in der Zeile um den Namen herum steht. */
interface LineParts {
  readonly dose: string;
  readonly load: string;
  readonly target: string;
  readonly rpe: string;
  readonly sides: string;
}
const partsOf = (e: Entry, m: Module): LineParts => ({
  dose: doseText(e, m),
  load: loadText(e),
  target: targetText(e),
  rpe: rpeText(e),
  sides: sideText(e),
});

function entryText(e: Entry, m: Module): string {
  const { dose, load, target, rpe, sides } = partsOf(e, m);
  return `- ${dose}${e.name}${load}${target}${rpe}${sides}`;
}

const moduleText = (m: Module): string =>
  [`${m.format.kind === 'rest' ? '' : `${m.role}: `}${formatText(m)}`, ...m.entries.map((e) => entryText(e, m))].join('\n');

/** Workout → Text in derselben Schreibweise, z. B. zum Kopieren in Notizen. Übergänge und eigene Titel fehlen. */
export function workoutToText(w: Workout): string {
  return [w.name ? `# ${w.name}` : '', ...w.modules.map(moduleText)].filter(Boolean).join('\n\n');
}
