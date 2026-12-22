// Workout als Text (E-067, Doku 15 „Schnelleingabe als Text“): Tobis Schreibweise lesen und schreiben.
// Lesen ist bewusst nachsichtig (Deutsch und Englisch, Mehrzahl, Groß/klein); was unklar bleibt, zeigt der
// Editor zur Kontrolle. Die Schlüsselwörter sind Teil der Schreibweise, keine Oberflächentexte.
import type { Location } from '../equipment/location';
import { type Exercise, hasWeights, MAX_TEMPO, standardMeasureOf, tempoMeasuresOf } from '../library/exercise';
import { findExercise, similarExercises } from '../library/match';
import { fromPace, paceUnit, toPace } from '../rules/pace';
import { resolveDose, roundRest } from '../timer/dose';
import { formatClock } from '../timer/format';
import type { DoseSpec, Entry, ExtraType, Format, Load, Measure, Module, SideFlow, Target, TempoKind, Workout } from '../timer/model';
import { align } from './align';
import { keepTotal, sameExtra } from './body';
import { allowsSchema, defaultDose, defaultFormat, entryFrom, entryLoad, newModule, startRange, usesLoad } from './edit';
import { MAX_ENTRIES, MAX_KG, MAX_MODULES, MAX_NAME, MAX_ROUNDS, MAX_SCHEMA } from './schema';

export interface TextOptions {
  readonly exercises: readonly Exercise[];
  readonly location?: Location | undefined;
  /** Aktuelles Körpergewicht für BW-Gesamtlasten (E-158). */
  readonly bodyweight?: number | undefined;
  /** Gerät unter dem Namen, wie im Editor (kommt aus der Oberfläche, damit der Kern ohne Texte bleibt). */
  /** Beschriftung des Geräts am Ort, mit Last samt Zusatz (E-156). */
  readonly equipLabel: (e: Exercise, load?: Load) => string | undefined;
  readonly newId: () => string;
  /**
   * Module vor dem Text: Was der Text nicht nennt, bleibt (Übergang, eigener Titel, letzte Pause, B-113), und Lasten aus
   * dem Steckbrief folgen weiter dem Körpergewicht (B-063, E-176).
   */
  readonly before?: readonly Module[];
}

export interface UnknownName {
  /** Zeile im Text, ab 1. */
  readonly line: number;
  readonly name: string;
  readonly suggestions: readonly string[];
}

export interface ParsedText {
  readonly name?: string;
  readonly modules: readonly Module[];
  readonly unknown: readonly UnknownName[];
}

// —— Lesen ——

const ROLES: readonly (readonly [RegExp, string])[] = [
  [/^warm[\s-]?up\b/i, 'Warm-up'],
  [/^buy[\s-]?in\b/i, 'Buy-in'],
  [/^(hauptteil|main|wod|metcon)\b/i, 'Hauptteil'],
  [/^finisher\b/i, 'Finisher'],
  [/^buy[\s-]?out\b/i, 'Buy-out'],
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
const FORMATS: readonly (readonly [RegExp, (m: RegExpMatchArray) => Format])[] = [
  [
    /^tabata\b(?:\s*[x×:,]?\s*(\d+)\s*(?:rounds?|runden)\b)?/i,
    (m) => ({ kind: 'intervals', workSec: 20, restSec: 10, rounds: rounds(m[1], 8), skipLastRest: true }),
  ],
  [/^amrap\s+in\s+der\s+restzeit\b/i, () => ({ kind: 'amrapUntilCap' })],
  [
    new RegExp(String.raw`^amrap\b(?:\s*${T}\s*(min|minuten|s|sek|['′])?)?`, 'i'),
    (m) => (m[1] ? { kind: 'amrap', durationSec: duration(seconds(m[1], m[2], 'min')) } : defaultFormat('amrap')),
  ],
  [/^x\s*(rounds?|runden)\b/i, () => defaultFormat('amrap')],
  [/^(\d+)\s*(rounds?|runden|rft)\b(\s*for\s*time)?/i, (m) => ({ kind: 'forTime', rounds: rounds(m[1], 1) })],
  [/^for\s*time\b(?:\s*:?\s*(\d+)\s*(?:rounds?|runden)\b)?/i, (m) => ({ kind: 'forTime', rounds: rounds(m[1], 1) })],
  [
    // „EMOM x 12“ = 12 Fenster, „E2MOM 20 min“ = 20 Minuten, also 10 Fenster (B-112).
    /^e(\d*(?::\d{2})?)mom\b(?:\s*[x×]?\s*(\d+)(?:\s*(min(?:uten)?)\b)?)?/i,
    (m) => {
      const intervalSec = duration(Math.max(1, seconds(m[1] || '1', 'min', 'min')));
      const count = m[2] && m[3] ? Math.round((num(m[2]) * 60) / intervalSec) : m[2] ? num(m[2]) : 10;
      return { kind: 'everyX', intervalSec, rounds: clamp(count, 1, MAX_ROUNDS) };
    },
  ],
  [
    new RegExp(String.raw`^(?:alle|every)\s*${T}\s*(s|sek|sec|min)?\s*[x×]\s*(\d+)`, 'i'),
    (m) => ({ kind: 'everyX', intervalSec: duration(seconds(m[1] ?? '60', m[2], 's')), rounds: rounds(m[3], 10) }),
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
    new RegExp(String.raw`^(?:pause|rest)\b(?:\s*${T}\s*(s|sek|sec|min)?)?`, 'i'),
    (m) => ({ kind: 'rest', durationSec: m[1] ? duration(seconds(m[1], m[2], 'min')) : 120 }),
  ],
];

const ROUND_REST = new RegExp(
  String.raw`\b(?:runden)?(?:pause|rest)\s*${T}\s*(min(?:uten)?|sek|sec|s)?\b(?:\s*(?:zwischen\s+den\s+runden|between\s+rounds))?`,
  'i',
);

interface Header {
  readonly role: string;
  readonly format: Format;
  readonly schema?: readonly number[];
  /** Übung in derselben Zeile („Buy-in: Tabata Airbike“). */
  readonly inline: string;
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
  const afterOwn = own ? rest.slice(own[0].length) : undefined;
  if (own?.[1] && afterOwn !== undefined && FORMATS.some(([re]) => re.test(afterOwn))) {
    role = own[1].trim();
    rest = afterOwn;
  }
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
  const schemaMatch = rest.match(/\b\d+(?:-\d+)+\b/);
  const schema = schemaMatch?.[0]
    .split('-')
    .slice(0, MAX_SCHEMA)
    .map((v) => clamp(Number(v), 1, MAX_STEP));
  if (schemaMatch) rest = rest.replace(schemaMatch[0], '');
  const cap = rest.match(new RegExp(String.raw`\b(?:cap|time\s*cap)\s*${T}\s*(min|s)?`, 'i'));
  if (cap) rest = rest.replace(cap[0], '');
  rest = rest.replace(/\bfor\s*time\b/i, '');
  // „5 Runden For Time, Pause 3“ = Pause zwischen den Runden (E-186).
  const pause = format?.kind === 'forTime' ? rest.match(ROUND_REST) : null;
  if (pause) rest = rest.replace(pause[0], '');
  let f: Format = format ?? (role === undefined ? defaultFormat('amrap') : { kind: 'forTime', rounds: 1 });
  const capSec = cap?.[1] ? seconds(cap[1], cap[2], 'min') : 0;
  if (f.kind === 'forTime' && capSec > 0) f = { ...f, capSec: duration(capSec) };
  const pauseSec = pause?.[1] ? seconds(pause[1], pause[2], 'min') : 0;
  if (f.kind === 'forTime' && pauseSec > 0) f = { ...f, roundRestSec: duration(pauseSec) };
  if (f.kind === 'forTime' && schema) f = { ...f, rounds: schema.length };
  return {
    role: f.kind === 'rest' ? 'Pause' : (role ?? 'Hauptteil'),
    format: f,
    ...(schema && allowsSchema(f.kind) ? { schema } : {}),
    inline: rest.replace(/^[\s:,;\-–()]+|[\s:,;]+$/g, ''),
  };
}

const UNITS: Record<string, Measure> = {
  cal: 'calories',
  kal: 'calories',
  kcal: 'calories',
  m: 'meters',
  meter: 'meters',
  s: 'seconds',
  sek: 'seconds',
  sec: 'seconds',
  min: 'seconds',
  wdh: 'reps',
  rep: 'reps',
  reps: 'reps',
};
const DOSE = /^(max|\d+(?:[.,]\d+)?(?:-\d+)*)\s*[x×]?\s*(kcal|cal|kal|meter|m|sek|sec|s|min|wdh|reps?)?(?![a-zäöü])\s*/i;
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
  [/\b(?:je\s+seite|each\s+side|per\s+side|nacheinander)\b/i, 'sequential'],
];

interface EntryText {
  readonly name: string;
  readonly measure?: Measure;
  readonly max: boolean;
  readonly values: readonly number[];
  readonly minutes: boolean;
  readonly load?: Load;
  readonly sides?: SideFlow;
  readonly target?: { readonly kind: TempoKind; readonly shown: number };
}

function parseEntryText(text: string): EntryText | undefined {
  let t = text.replace(/^\s*[-•*–]\s*/, '').trim();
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
  // „w/ BW“ = nur Körpergewicht mit Bereich (E-157); der Bereich kommt wie bei Gewichten aus den Wdh.
  let load: Load | undefined = BODYWEIGHT.test(t) ? { kind: 'bodyweight' } : undefined;
  t = t.replace(BODYWEIGHT, ' ');
  const l = t.match(LOAD);
  if (l?.[3]) {
    const count = clamp(l[2] ? num(l[2]) : 1, 1, MAX_PIECES);
    const kind = l[1] === '+' ? 'added' : l[1] ? 'assist' : undefined;
    const via = viaOf(l[4]);
    const kg = Math.min(MAX_KG, num(l[3]));
    // 0 kg ist keine Last (B-111).
    if (kg > 0) load = { kg, ...(count > 1 ? { count } : {}), ...(kind ? { kind } : {}), ...(via ? { via } : {}) };
    t = t.replace(l[0], ' ');
  }
  const d = t.match(DOSE);
  if (d) t = t.slice(d[0].length);
  const name = t
    .replace(/\s+/g, ' ')
    .replace(/^[\s,.;:]+|[\s,.;:]+$/g, '')
    .slice(0, MAX_NAME);
  if (!name || !/[a-zäöü]/i.test(name)) return undefined;
  const amount = d?.[1]?.toLowerCase();
  const unit = d?.[2]?.toLowerCase();
  const measure = unit ? UNITS[unit === 'reps' ? 'reps' : unit] : undefined;
  return {
    name,
    ...(measure ? { measure } : {}),
    max: amount === 'max',
    values: amount && amount !== 'max' ? amount.split('-').map(num) : [],
    minutes: unit === 'min',
    ...(load ? { load } : {}),
    ...(sides ? { sides } : {}),
    ...(target ? { target } : {}),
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
  else if (first !== undefined) dose = { mode: 'fixed', value: p.minutes ? clamp(first * 60, 1, MAX_AMOUNT) : first };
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
  return { entry: { ...rest, ...(label ? { equipment: label } : {}), ...(load ? { load } : {}) }, module, known: !!ex };
}

/**
 * Der Text kennt nur den Zusatz. Einträge, die aus einem Bereich kamen und denselben Zusatz behalten, bekommen Bereich
 * und Gesamtlast zurück (B-063, E-176); zugeordnet wird je Übung, bevor die Last verglichen wird (B-094).
 */
function withRangeTotals(modules: readonly Module[], before: readonly Entry[]): Module[] {
  const old = new Map<string, Entry | undefined>();
  const all = modules.flatMap((m) => m.entries);
  for (const id of new Set(before.filter((e) => e.load?.total !== undefined).map((e) => e.exerciseId))) {
    const now = all.filter((e) => e.exerciseId === id);
    const pairs = align(
      before.filter((e) => e.exerciseId === id),
      now,
      (a, b) => (sameExtra(a.load, b.load) ? 0 : 1),
    );
    now.forEach((e, i) => {
      old.set(e.id, pairs[i]);
    });
  }
  const restore = (e: Entry): Entry =>
    e.load && e.load.total === undefined && old.has(e.id) ? { ...e, load: keepTotal(e.load, old.get(e.id)?.load) } : e;
  return modules.map((m) => ({ ...m, entries: m.entries.map(restore) }));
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
    const format =
      m.format.kind === 'intervals' && old.format.kind === 'intervals' ? { ...m.format, skipLastRest: old.format.skipLastRest } : m.format;
    return { ...m, format, title: old.title, transition: old.transition };
  });
}

/** Text → Module. Name aus „# …“ oder aus der ersten Zeile ohne Zahl und ohne Kopf. Nie direkt starten: immer erst in den Editor. */
export function parseWorkoutText(text: string, o: TextOptions): ParsedText {
  const before = o.before ?? [];
  const lines = text.split(/\r?\n/);
  const modules: Module[] = [];
  const unknown: UnknownName[] = [];
  let name: string | undefined;
  let current: Module | undefined;
  const add = (lineNo: number, raw: string) => {
    const p = parseEntryText(raw);
    if (!p) return;
    if (!current) {
      current = newModule(o.newId());
      modules.push(current);
    }
    if (current.format.kind === 'rest' || current.entries.length >= MAX_ENTRIES) return;
    const { entry, module, known } = buildEntry(p, current, o);
    const updated: Module = { ...module, entries: [...module.entries, entry] };
    modules[modules.indexOf(current)] = updated;
    current = updated;
    if (!known) unknown.push({ line: lineNo, name: p.name, suggestions: similarExercises(p.name, o.exercises).map((e) => e.name) });
  };
  lines.forEach((raw, i) => {
    const line = raw.trim();
    if (!line) return;
    // „# Name“ wie in Notizen; weitere Überschriften sind nur Gliederung.
    if (line.startsWith('#')) {
      if (name === undefined) name = line.replace(/^#+\s*/, '').slice(0, 80) || undefined;
      return;
    }
    const h = parseHeader(line);
    if (h) {
      current = { ...newModule(o.newId(), h.role), format: h.format, ...(h.schema ? { schema: h.schema } : {}) };
      modules.push(current);
      if (h.inline) add(i + 1, h.inline);
      return;
    }
    if (name === undefined && !modules.length && !/^[-•*–\d]|^max\b/i.test(line)) {
      name = line.slice(0, 80);
      return;
    }
    add(i + 1, line);
  });
  const kept = withUnwritten(modules.slice(0, MAX_MODULES), before);
  const old = before.flatMap((m) => m.entries);
  return { ...(name ? { name } : {}), modules: withRangeTotals(kept, old), unknown };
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

function entryText(e: Entry, m: Module): string {
  const d = e.dose;
  const unit = UNIT_TEXT[e.measure];
  let dose = '';
  if (d.mode === 'max') dose = `max${unit} `;
  else if (d.mode === 'fixed') dose = e.measure === 'reps' ? `${de(d.value)}x ` : `${de(d.value)}${unit} `;
  // Ohne Angabe liest „Als Text“ das Schema in der Einheit der Übung; jede andere steht dabei (B-113).
  else if (m.schema?.length && (d.factor !== 1 || e.measure !== 'reps'))
    dose = `${m.schema.map((_, i) => de(resolveDose(e, m, i + 1).value ?? 1)).join('-')}${unit} `;
  const l = e.load;
  const sign = l?.kind === 'added' ? '+' : l?.kind === 'assist' ? '-' : '';
  const via = l?.via ? ` ${VIA_TEXT[l.via]}` : '';
  const kg = l?.want ?? l?.kg;
  const load =
    l?.kind === 'bodyweight'
      ? ' w/ BW'
      : kg !== undefined
        ? ` w/ ${l?.count && l.count > 1 ? `${l.count}x` : ''}${sign}${de(kg)}kg${via}`
        : '';
  const t = e.target;
  const target = t ? ` @ ${targetValue(t)}${TARGET_TEXT[t.kind]}` : '';
  return `- ${dose}${e.name}${load}${target}${e.sides ? SIDE_TEXT[e.sides] : ''}`;
}

const moduleText = (m: Module): string =>
  [`${m.format.kind === 'rest' ? '' : `${m.role}: `}${formatText(m)}`, ...m.entries.map((e) => entryText(e, m))].join('\n');

/** Workout → Text in derselben Schreibweise, z. B. zum Kopieren in Notizen. Übergänge und eigene Titel fehlen. */
export function workoutToText(w: Workout): string {
  return [w.name ? `# ${w.name}` : '', ...w.modules.map(moduleText)].filter(Boolean).join('\n\n');
}
