import type { Problem } from '../app/problems';
import type { Version } from '../app/version';
import type { RegionLoad } from '../core/calendar/body';
import { addDays, daysBetween, isoWeek, utc, weekdayIndex } from '../core/calendar/dates';
import { EASY_CUT, type GoalKey, type Share } from '../core/calendar/goal-table';
import type { Neighbour } from '../core/calendar/neighbours';
import type { ChartUnit } from '../core/calendar/progress';
import { type ByRange, sumOf } from '../core/calendar/sets';
import type { Near, Suggestion } from '../core/calendar/suggest';
import { AVERAGE_WEEKS, type Average } from '../core/calendar/volume';
import { fitsOf } from '../core/equipment/catalog';
import { bandsFor, type ExtraType, extraGear, extraKind } from '../core/equipment/extra';
import { loadsOf } from '../core/equipment/loads';
import {
  autoGear,
  type Band,
  type BandColor,
  type Builtin,
  type Gaps,
  type Gear,
  type GearType,
  gearFor,
  type LoadKind,
  type Location,
  type Missing,
  setFor,
  type WeightCount,
} from '../core/equipment/location';
import type { EditProblem } from '../core/library/edit';
import {
  type BodyFocus,
  EQUIPMENT_NAME,
  type Equipment,
  type Exercise,
  familyOf,
  isOwnKind,
  type Kind,
  MAX_REPS_LIMIT,
  ownName,
  type Pattern,
  type PatternFamily,
  type TempoMeasure,
  tempoMeasuresOf,
} from '../core/library/exercise';
import type { Pause } from '../core/library/pause';
import type { Region } from '../core/library/region';
import type { CategoryFilter, EquipFilter, EquipTag } from '../core/library/tags';
import { type PaceUnit, targetUnit, toPace } from '../core/rules/pace';
import { RANGE_REPS, RANGES, type Range } from '../core/rules/ranges';
import type { SuggestMode, TimerColors } from '../core/settings';
import { entrySide, isFixedTime, type ResolvedDose, resolveDose, workSteps } from '../core/timer/dose';
import type { Segment } from '../core/timer/engine';
import { formatClock } from '../core/timer/format';
import type {
  Entry,
  Format,
  Insert,
  Load,
  Measure,
  Module,
  Side,
  SideFlow,
  Target,
  TempoKind,
  Transition,
  Workout,
} from '../core/timer/model';
import { type Amount, type GearPart, hasAmount, type Need, type PatternTotal } from '../core/workout/balance';
import { type Category, POWER, STRENGTH, type TimerFilter } from '../core/workout/category';
import type { Change, Changes } from '../core/workout/changes';
import { extraOf, type FormatKind, loadsOver, onlyEasy, rampSize, roundingAt, stopsAtRpe } from '../core/workout/edit';
import type { Order, WorkoutSource } from '../core/workout/find';
import { grossOf, type HistoryEntry, mainResult, type Score, scoreOf, type Usage } from '../core/workout/history';
import type { Pacing } from '../core/workout/laps';
import type { Gap } from '../core/workout/logged';
import { EASY_RPE_MAX, EASY_RPE_MIN, type Review, RPE_MIN } from '../core/workout/review';
import { EQUIP_LABEL_MAX, MAX_TITLE } from '../core/workout/schema';
import type { Lever } from '../core/workout/variant';

// Alle Oberflächentexte an einem Ort (Doku 16, Ordnerstruktur).

// Ein Format je Schreibweise, einmal gebaut: `toLocaleString` baut es bei jedem Aufruf neu und bremst lange Listen (E-256).
const digits = (maximumFractionDigits: number) => {
  const format = new Intl.NumberFormat('de-DE', { maximumFractionDigits });
  return (n: number) => format.format(n);
};
/** Tage „JJJJ-MM-TT“ sind Kalendertage, keine Zeitpunkte: Gerechnet und geschrieben wird in UTC, so stimmen sie auch auf Reisen. */
const dayText = (options: Intl.DateTimeFormatOptions) => {
  const format = new Intl.DateTimeFormat('de-DE', { ...options, timeZone: 'UTC' });
  return (iso: string) => format.format(utc(iso));
};

/** Zahlen deutsch: „0,5“. */
export const num = digits(2);
/** „1 Runde“, „3 Runden“. */
const plural = (n: number, one: string, many: string) => `${num(n)} ${n === 1 ? one : many}`;

const dayAndMonth = dayText({ day: 'numeric', month: 'short' });
/** „Jan“ im Raster der Tage. */
export const shortMonth = (iso: string): string => shortDate(iso).replace(/^\d+\. /, '');
/** „16. Dez“ für Datumsangaben „JJJJ-MM-TT“. */
export const shortDate = (iso: string): string => dayAndMonth(iso).replace(/\.$/, '');

/** Zeitpunkte dagegen stehen in Ortszeit. */
const momentText = (options: Intl.DateTimeFormatOptions) => {
  const format = new Intl.DateTimeFormat('de-DE', options);
  return (at: number | string) => format.format(new Date(at));
};
const momentDay = momentText({ day: 'numeric', month: 'short' });
/** „31.12.2026, 18:40“. */
const moment = momentText({ dateStyle: 'medium', timeStyle: 'short' });

/** „Donnerstag, 17. Dezember“ (Kopf von Heute). */
export const longDate = dayText({ weekday: 'long', day: 'numeric', month: 'long' });

const UNIT: Record<ResolvedDose['measure'], string> = { reps: '', seconds: ' s', calories: ' cal', meters: ' m' };

/** Zahl vor dem Übungsnamen, z. B. „21“, „200 m“, „Max cal“. */
export function doseLabel(d: ResolvedDose): string {
  if (d.value === undefined) return d.measure === 'reps' ? 'Max' : `Max${d.measure === 'seconds' ? ' Zeit' : UNIT[d.measure]}`;
  return `${d.value}${UNIT[d.measure]}`;
}

export const min = (sec: number) => formatClock(sec * 1000, false);

const BW = 'BW';

const COPY = ' (Kopie)';
/** Name einer Kopie: Der Zusatz bleibt lesbar, auch wenn der Name die Grenze ausschöpft; ohne Namen bleibt sie ohne (E-252). */
const copyName = (name: string, max: number) => (name.trim() ? `${name.slice(0, max - COPY.length).trimEnd()}${COPY}` : '');

/** Last kurz: „24 kg“, Double „2 × 16 kg“ (E-127), bei Körpergewicht „BW + 10 kg“, „BW − 25 kg“, „BW“ (E-157). */
export function kgLabel(load: Load): string | undefined {
  if (load.kind === 'bodyweight') return BW;
  // Zusatz fehlt am Ort: nur BW (E-163).
  if (load.kg === undefined) return extraOf(load) && load.want !== undefined ? BW : undefined;
  const kgText = `${num(load.kg)} kg`;
  if (load.kind === 'added') return `${BW} + ${kgText}`;
  if (load.kind === 'assist') return `${BW} − ${kgText}`;
  return load.count && load.count > 1 ? `${load.count} × ${kgText}` : kgText;
}

/** Mehrere Lasten: „60 kg · 50 kg“. */
export const kgLabels = (loads: readonly Load[]): string => loads.flatMap((l) => kgLabel(l) ?? []).join(' · ');

/**
 * Gewichte je Runde (E-262): „60-70-80 kg“, „2 × 16-20-24 kg“, „BW + 0-5-10 kg“, viele kurz „60-65-70 … 95 kg“; mit offenem
 * Ende (AMRAP) „16-20-24 … kg“. Gleiche stehen einmal da, Hilfe und Zusatzgewicht gemischt einzeln.
 */
export function rampLabel(loads: readonly Load[], open = false): string | undefined {
  const [first] = loads;
  if (!first || loads.every((l) => kgLabel(l) === kgLabel(first))) return first && kgLabel(first);
  const kgs = loads.map((l) => l.kg ?? 0);
  const row = open ? `${kgs.slice(0, 3).map(num).join('-')} …` : kgs.length > 5 ? ends(kgs) : kgs.map(num).join('-');
  const signs = new Set(loads.flatMap((l) => (extraOf(l) && l.kg !== undefined ? [l.kind === 'assist' ? '−' : '+'] : [])));
  if (signs.size > 1) return kgLabels(loads);
  const [sign] = signs;
  if (sign) return `${BW} ${sign} ${row} kg`;
  return `${first.count && first.count > 1 ? `${first.count} × ` : ''}${row} kg`;
}

/** Last eines Eintrags, bei Gewicht je Runde alle. */
export const loadLabel = (e: Entry, m: Module): string | undefined =>
  e.ramp?.steps.length ? rampLabel(loadsOver(e, m), rampSize(e, m) === undefined) : e.load && kgLabel(e.load);

/** Kennzeichnung einer am Ort gerundeten Last (E-162): „↓25“, für Vorleser „abgerundet von 25 kg“. */
export function roundMark(load: Load): { short: string; spoken: string } | undefined {
  if (load.want === undefined) return undefined;
  if (load.kg === undefined) {
    // Zusatz fehlt am Ort (E-163): „BW ↓+13“ bzw. „BW ↑−25“.
    const sign = load.kind === 'assist' ? '−' : '+';
    return {
      short: `${load.kind === 'assist' ? '↑' : '↓'}${sign}${num(load.want)}`,
      spoken: `ohne Zusatz, Ziel ${BW} ${sign} ${num(load.want)} kg`,
    };
  }
  const down = load.kg < load.want;
  return { short: `${down ? '↓' : '↑'}${num(load.want)}`, spoken: `${down ? 'abgerundet' : 'aufgerundet'} von ${num(load.want)} kg` };
}

/** Begründung im Blatt Eintrag (E-162): „Ziel 25 kg · Home Gym: Kettlebell 24 oder 28 kg, abgerundet“. */
export function roundReason(ex: Exercise, loc: Location | undefined, load: Load | undefined): string | undefined {
  const kind = extraOf(load);
  if (loc && kind && load?.kg === undefined && load?.want !== undefined) {
    const goal = `Ziel ${BW} ${kind === 'assist' ? '−' : '+'} ${num(load.want)} kg · ${loc.name}`;
    const g = extraGear(loc, kind, load, ex.extras ?? [])?.gear;
    const [least] = g ? loadsOf(g, loc) : [];
    // Es gibt einen, aber 0 kg liegt näher am Ziel (B-090).
    if (g && least !== undefined) return `${goal}: ${gearName(g)} mindestens ${num(least)} kg, darum nur ${BW}`;
    return `${goal} hat keinen passenden Zusatz: nur ${BW}`;
  }
  const r = roundingAt(ex, loc, load);
  if (!r || !loc) return undefined;
  const have =
    r.below !== undefined && r.above !== undefined
      ? `${num(r.below)} oder ${num(r.above)} kg`
      : r.above === undefined
        ? `höchstens ${num(r.below ?? r.used)} kg`
        : `mindestens ${num(r.above)} kg`;
  return `Ziel ${num(r.target)} kg · ${loc.name}: ${gearName(r.gear)} ${have}, ${r.used < r.target ? 'abgerundet' : 'aufgerundet'}`;
}

/** Gerät unter dem Namen (E-127); entfällt nur, wenn der Name schon das Gerät ist (Airbike). */
export function equipLabel(entry: Entry): string | undefined {
  const e = entry.equipment;
  return e && e.toLowerCase() !== entry.name.toLowerCase() ? e : undefined;
}

const SIDE: Record<Side, string> = { L: 'Links', R: 'Rechts' };

/** Seite unter dem Namen (E-028, E-127, E-128): „Links“, „Rechts“ oder „je Seite, abwechselnd“. */
export function sideLabel(entry: Entry, round: number): string | undefined {
  const side = entrySide(entry, round);
  if (side) return SIDE[side];
  // Ein Einschub hat auch bei „nacheinander“ nur eine Zeile.
  if (entry.insert && entry.sides === 'sequential') return PER_SIDE;
  return entry.sides === 'alternating' ? 'je Seite, abwechselnd' : undefined;
}

/** Name eines Schritts für Timer ohne Übungen (E-124), z. B. „Work“, „Rest“, „Runde 3“. */
export function stepLabel(seg: Segment, m: Module | undefined): string {
  if (seg.kind === 'prep') return 'Vorlauf';
  if (seg.kind === 'between') return 'Übergang';
  if (seg.kind === 'rest') return m?.format.kind === 'rest' ? 'Pause' : 'Rest';
  switch (m?.format.kind) {
    case 'intervals':
      return `Work ${num(seg.round)}`;
    case 'amrap':
      return 'AMRAP';
    case 'amrapUntilCap':
      return 'AMRAP Restzeit';
    default:
      return T.roundN(seg.round);
  }
}

/** Timer mit seinen Zahlen, wie er in der Bibliothek, im Editor und im Briefing heißt. */
export const formatLabel = (f: Format): string => `${timerLabel(f)}${f.kind === 'everyX' && f.turns ? ' im Wechsel' : ''}`;

/** Ohne „im Wechsel“: Im Timer zeigt das die markierte Zeile, und der Platz gehört dem Namen des Moduls (B-215). */
export function timerLabel(f: Format): string {
  switch (f.kind) {
    case 'forTime':
      return f.capSec ? `For Time · Cap ${min(f.capSec)}` : 'For Time';
    case 'amrap':
      return `AMRAP ${min(f.durationSec)}`;
    case 'amrapUntilCap':
      return 'AMRAP in der Restzeit';
    case 'everyX': {
      // Nur volle Minuten heißen EXMOM; sonst „Alle 1:30 × 10“.
      const every = f.intervalSec % 60 ? `Alle ${min(f.intervalSec)}` : `E${f.intervalSec === 60 ? '' : f.intervalSec / 60}MOM`;
      return `${every} × ${f.rounds}`;
    }
    case 'intervals':
      if (f.stepSec) return `${sequence(workSteps(f))}${f.restSec ? `, Pause\u00a0${f.restSec}` : ''}`;
      return `${f.rounds} × ${f.workSec}/${f.restSec}`;
    case 'rest':
      return `Pause ${min(f.durationSec)}`;
  }
}

export function moduleHeading(m: Module): string {
  return `${m.role} · ${m.title}`;
}

/** Kopfzeile eines Moduls am Whiteboard: Rolle, Titel und Timer ohne Doppelung („For Time“ steckt in „For Time · Cap 15:00“), Schema. */
export function moduleHead(m: Module): string {
  const f = formatLabel(m.format);
  const t = m.title.trim();
  const name = !t || f.startsWith(t) ? [f] : t.includes(f) ? [t] : [t, f];
  // Runden eines For Time ohne Schema; die anderen Timer nennen sie selbst (B-117).
  const rounds = m.format.kind === 'forTime' && m.format.rounds > 1 ? ED.roundsCount(m.format.rounds) : '';
  const how = m.schema?.length ? sequence(m.schema) : t.includes(rounds) ? '' : rounds;
  // „Pause · Pause 2:00“ sagt es doppelt.
  return [f.startsWith(m.role) ? '' : m.role, ...name, how].filter(Boolean).join(' · ');
}

export const T = {
  resume: 'Fortsetzen',
  discard: 'Verwerfen',
  discardTitle: 'Ergebnis verwerfen?',
  discardRunning: 'Workout verwerfen?',
  discardAsk: 'Es kommt nicht in den Verlauf.',
  discardForNew: (name: string) => `„${name || ED.untitled}“ ist noch nicht gespeichert. Nach dem Verwerfen startet das neue Workout.`,
  running: 'Workout läuft noch',
  unsaved: 'Noch nicht gespeichert',
  rate: 'Bewerten',
  prep: 'Gleich geht’s los',
  rest: 'Pause',
  next: 'Gleich',
  pause: 'Pause',
  continue: 'Weiter',
  complete: 'Fertig',
  roundDone: 'Runde fertig',
  spaceKey: 'Leertaste',
  roundPlus: 'Runde +1',
  auto: 'Läuft automatisch',
  endModule: 'Modul beenden',
  finish: 'Workout beenden',
  done: 'Geschafft',
  keep: 'Speichern',
  paused: 'Pausiert',
  capLeft: 'Cap noch',
  total: 'Gesamt',
  totalLeft: 'Gesamt noch',
  self: 'selbst',
  steps: 'Schritte',
  capped: 'Cap erreicht',
  endedEarly: 'vorzeitig beendet',
  rounds: 'Runden',
  more: 'Mehr',
  /** Blatt „Ablauf“ und die Taste dorthin (E-210). */
  moduleNow: 'Jetzt',
  moduleDone: 'Fertig',
  flowOf: (name: string, i: number, all: number) => `${name}, Modul ${num(i)} von ${num(all)}, Ablauf`,
  undo: { round: 'Runde zurück', skip: 'Modul fortsetzen', finish: 'Workout fortsetzen' },
  inPrep: 'in',
  close: 'Schließen',
  clock: 'Uhr',
  schema: 'Schema',
  roundList: 'Übungen dieser Runde',
  roundOf: (r: number, all: number) => `Runde ${num(r)} von ${num(all)}`,
  roundN: (r: number) => `Runde ${num(r)}`,
} as const;

// „Danach“ (E-085, E-145).
export const DA = {
  fromTimer: 'aus dem Timer',
  /** Zeit eines For Time selbst eintragen (E-257). */
  timerSaid: (time: string) => `Timer ${time}`,
  timeMin: 'Zeit (min)',
  timeSec: 'Zeit (s)',
  extraReps: '+ Wdh',
  /** Geschafftes anpassen (E-205). */
  done: 'Geschafft',
  adjust: 'Anpassen',
  roundsOf: (all: number) => `von ${num(all)}`,
  extraIn: (round: number) => `+ Wdh in Runde\u00a0${num(round)}`,
  insteadOf: (full: string) => `statt ${full}`,
  allDone: 'alles geschafft',
  /** Fehlen Runden oder ist ihre Zahl offen (AMRAP), ist es nicht „alles“. */
  fromRounds: 'aus den Runden',
  guessed: 'geschätzt',
  less: (n: string) => `${n} weniger`,
  more: (n: string) => `${n} mehr`,
  /** Genutzte Last (E-213). */
  weight: 'Gewicht (kg)',
  /** Gewicht je Runde (E-262); mit Schema gehört es zur Stufe. */
  inStep: (label: string, step: number, schema: boolean) => `${label}, ${schema ? 'Stufe' : 'Runde'}\u00a0${num(step)}`,
  weightOf: (name: string) => `Gewicht ${name}`,
  extra: 'Zusatz',
  extraFor: (name: string) => `Zusatz ${name}`,
  asPlanned: (count: string) => ['wie geplant', count].filter(Boolean).join(', '),
  lighter: (plan: string) => `leichter, geplant ${plan}`,
  heavier: (plan: string) => `schwerer, geplant ${plan}`,
  noPlan: 'nichts geplant',
  how: 'Wie war’s?',
  starsRequired: 'nur die Sterne sind Pflicht',
  stars: 'Sterne',
  /** Was ein, zwei … fünf Sterne heißen (E-192). */
  starWord: ['Schlecht', 'Mäßig', 'Okay', 'Gut', 'Top'],
  starsOf: (n: number) => `${num(n)} von 5`,
  sessionRpe: 'Gesamt-RPE',
  /** Neben „Gesamt-RPE“, wenn Warm-up oder Cool-down eine eigene haben (E-280). */
  without: (roles: readonly string[]) => `ohne ${[...new Set(roles)].join(' und ')}`,
  easyOpen: 'Ohne Angabe zählt die Gesamt-RPE.',
  /** Danach, Nachtragen und Editor bei einem Workout nur aus diesen Modulen (E-338). */
  onlyEasy: 'Nur Warm-up und Cool-down: zählt nicht für Woche und Fortschritt.',
  rpeOf: (name: string) => `RPE ${name}`,
  rpeCell: (rpe: number, target: boolean) => `RPE ${num(rpe)}${target ? ', Ziel' : ''}`,
  targetMark: 'Ziel',
  weights: 'Wie schwer war es?',
  weightsHint: 'Nicht angetippt bleibt offen.',
  verdict: { light: 'zu leicht', ok: 'passt', heavy: 'zu schwer', open: 'noch offen' },
  target: (rpe: number, range?: string) => [range, GOAL.rpe(rpe)].filter(Boolean).join(' · '),
  noOffer: (up: boolean) =>
    up
      ? 'Kein schwereres Gewicht am Ort eingetragen (Profil › Orte und Equipment).'
      : 'Kein leichteres Gewicht am Ort eingetragen (Profil › Orte und Equipment).',
  noExtra: (up: boolean) => `Kein passender Zusatz für ${up ? 'mehr' : 'weniger'} Last am Ort eingetragen (Profil › Orte und Equipment).`,
  yes: 'Ja',
  no: 'Nein',
  takenYes: 'Wird beim Speichern übernommen',
  takenNo: 'Bleibt, wie es ist',
  change: 'Ändern',
  e1rm: (name: string) => `${name}: neues 1RM?`,
  e1rmFrom: (reps: number, rpe?: number) => `aus ${num(reps)} Wdh${rpe === undefined ? '' : ` @ ${num(rpe)}`}`,
  e1rmBefore: (kgBefore: number) => `bisher ${kg(kgBefore)}`,
  accept: 'Annehmen',
  reject: 'Ablehnen',
  weightsStay: 'Arbeitsgewichte bleiben, wie sie sind.',
  newMax: (name: string) => `${name}: neue Max-Wdh?`,
  maxBefore: (reps: number) => `bisher ${num(reps)}`,
  maxFrom: (total: number, sets: number, reps: number) =>
    `${num(total)} Wdh in ${num(sets)} Sätzen, also mindestens einer mit ${num(reps)}.`,
  maxRule: 'Zählt nur am Stück, ohne Pause dazwischen.',
  rateMore: 'Mehr bewerten',
  moreSub: 'Spaß, Stimulus, Notiz …',
  moreSubLogged: 'Sterne, Spaß, Notiz …',
  fun: 'Spaß',
  stimulus: 'Stimulus',
  flow: 'Ablauf',
  again: 'Wieder machen?',
  againOptions: [
    { value: 'yes', label: 'Ja' },
    { value: 'no', label: 'Nein' },
  ] as const,
  note: 'Notiz',
  notePlaceholder: 'Was willst du dir merken?',
  needStars: 'Zum Speichern erst Sterne vergeben.',
} as const;

/** „≈ 15 statt 13 min“; sind die Minuten gerundet gleich, reicht eine Zahl. */
function newMin(sec: { readonly from: number; readonly to: number }): string {
  const [from, to] = [sec.from, sec.to].map((s) => num(Math.max(1, Math.round(s / 60))));
  return `≈ ${to}${from === to ? '' : ` statt ${from}`} min`;
}

/** „Nächstes Mal“ nach der Bewertung (E-288). */
export const NEXT = {
  title: 'Nächstes Mal',
  onlyChosen: 'ohne Tipp bleibt alles',
  oneOnly: 'Am besten nur eins davon ändern.',
  of: (name: string) => `Nächstes Mal ${name}`,
  rounds: 'Runden',
  /** „5, mit einer mehr ≈ 15 statt 13 min“. */
  roundsNow: (n: number, sec?: { readonly from: number; readonly to: number }) => {
    return `${num(n)}, ${sec ? `mit einer mehr ${newMin(sec)}` : 'nicht alle geschafft'}`;
  },
  roundsTo: (n: number) => `${num(n)} Runden`,
  schema: 'Schema',
  /** „21-15-9, dann ≈ 10 statt 8 min“. */
  schemaNow: (schema: readonly number[], sec?: { readonly from: number; readonly to: number }) =>
    `${schema.join('-')}, ${sec ? `dann ${newMin(sec)}` : 'nicht alle geschafft'}`,
  /** Leiste nach dem Speichern (E-297): „Nächstes Mal: KB Swing 11 Wdh, 5 Runden, auch am 30. Dez“. */
  changed: (told: readonly string[], days: readonly string[]) => {
    const what = told.length > 2 ? `${num(told.length)} Änderungen fürs nächste Mal` : `Nächstes Mal: ${told.join(', ')}`;
    const [day] = days;
    const text = what + (days.length > 1 ? `, auch in ${num(days.length)} Plänen` : day ? `, auch am ${shortDate(day)}` : '');
    // Zahl und Einheit bleiben in einer Zeile.
    return text.replace(/(\d\.?) /g, '$1\u00a0');
  },
  /** Dieselbe RPE schon beim letzten Mal (E-295). */
  again: (n: number, up: boolean) => `zum ${num(n)}. Mal zu ${up ? 'leicht' : 'schwer'}`,
  /** „10 Wdh · 24 kg“; was sich nicht ändert, fehlt in der Taste. */
  value: (amount: { readonly measure: Measure; readonly value: number } | undefined, load: Load | undefined, pace?: Target) =>
    [
      amount && `${num(amount.value)} ${MEASURE_UNIT[amount.measure]}`,
      pace && PACE.text(targetUnit(pace).unit, 'meters', pace.per10),
      load && kgLabel(load),
    ]
      .filter(Boolean)
      .join(' · '),
} as const;

// Bibliothek und Navigation.

export const NAV = {
  label: 'Hauptnavigation',
  today: 'Heute',
  library: 'Bibliothek',
  start: 'Start',
  calendar: 'Kalender',
  profile: 'Profil',
} as const;

export const PATTERN_LABEL: Record<Pattern, string> = {
  squat: 'Squat',
  lunge: 'Lunge',
  hinge: 'Hinge',
  pushH: 'Push H',
  pushV: 'Push V',
  pullH: 'Pull H',
  pullV: 'Pull V',
  core: 'Core',
  carry: 'Carry',
  gait: 'Gait',
  jump: 'Jump',
};

/** Beispiele im Blatt „Bewegungsmuster“: Sie zeigen, was H, V oder Gait meint (E-173). Übungen des Startbestands. */
export const PATTERN_EXAMPLES: Record<Pattern, readonly string[]> = {
  squat: ['Air Squat', 'Thruster'],
  lunge: ['Walking Lunge', 'Step-up'],
  hinge: ['Deadlift', 'KB Swing'],
  pushH: ['Push-up', 'Bench Press'],
  pushV: ['Strict Press', 'Dip'],
  pullH: ['Ring Row', 'DB Row'],
  pullV: ['Pull-up', 'Rope Climb'],
  core: ['Sit-up', 'Plank'],
  carry: ['Farmer Carry', 'Overhead Carry'],
  gait: ['Run', 'Bear Crawl'],
  jump: ['Box Jump', 'Double Under'],
};

export const FAMILY_LABEL: Record<PatternFamily, string> = {
  squat: 'Squat',
  lunge: 'Lunge',
  hinge: 'Hinge',
  push: 'Push',
  pull: 'Pull',
  core: 'Core',
  carry: 'Carry',
  gait: 'Gait',
  jump: 'Jump',
};

/** Muster eines Workouts in einer Zeile, dahinter die Zahl der übrigen: „Squat · Push · Hinge +2“ (E-327). */
export const familyNames = (families: readonly PatternFamily[], max = 3): string => {
  const names = families
    .slice(0, max)
    .map((f) => FAMILY_LABEL[f])
    .join(' · ');
  return families.length > max ? `${names}\u00a0+${num(families.length - max)}` : names;
};

/** Dasselbe an einem ganzen Workout: Zählt es nicht, steht das statt der Muster da (E-338). */
export const countedNames = (w: Workout, families: readonly PatternFamily[], max?: number): string =>
  onlyEasy(w) ? CAL.notCounted : familyNames(families, max);

/** Richtung bei Push und Pull im Filter (E-283); neben dem Muster reicht sie allein. */
export const directionLabel = (p: Pattern) => (p === 'pushH' || p === 'pullH' ? 'Horizontal' : 'Vertikal');
/** „Pull vertikal“. */
export const directionName = (p: Pattern) => `${FAMILY_LABEL[familyOf(p)]} ${directionLabel(p).toLowerCase()}`;

/** Tags zum Filtern (E-169), englisch wie die Muster. */
export const FOCUS_LABEL: Record<BodyFocus, string> = { upper: 'Upper', lower: 'Lower', full: 'Full', core: 'Core' };
export const EQUIP_TAG_LABEL: Record<EquipTag, string> = {
  bodyweight: 'Bodyweight',
  kettlebell: 'Kettlebell',
  dumbbell: 'Dumbbell',
  barbell: 'Barbell',
  ball: 'Ball',
  oddObject: 'Odd Object',
  erg: 'Erg',
};
/** Zur Wahl beim Filtern (E-244). */
export const EQUIP_FILTER_LABEL: Record<EquipFilter, string> = { none: 'No Equipment', ...EQUIP_TAG_LABEL };

/** Arten der Übungen, englisch wie die Übungsnamen (E-154). */
const EQUIPMENT_LABEL: Record<Equipment, string> = EQUIPMENT_NAME;

/** Name eines Geräts: Standard-Equipment englisch, eigenes unter seinem Namen (E-165). */
export const kindLabel = (k: Kind): string => (isOwnKind(k) ? ownName(k) : EQUIPMENT_LABEL[k]);

/** Was am Ort fehlt: „Barbell“, „2 × Kettlebell“ (E-166). */
export const missingLabel = (m: Missing): string => (m.count > 1 ? `${num(m.count)} × ${kindLabel(m.kind)}` : kindLabel(m.kind));

/** Equipment einer Bedingung mit seinen Namen am Ort: „Rower · Airbike“. */
const ruleLabel = (loc: Location, rule: readonly string[]): string =>
  rule
    .flatMap((id) => loc.gear.find((g) => g.id === id) ?? [])
    .map(gearName)
    .join(' · ');

/** Gründe, warum ein Workout am Ort nicht geht, je ein Satz und jeder einmal (Text = Schlüssel in Listen; E-166, B-082). */
export function gapLines(g: Gaps, loc: Location): string[] {
  return [
    ...new Set([
      ...(g.missing.length ? [ED.missingAt(g.missing.map(missingLabel).join(' · '))] : []),
      ...g.rules.map((r) => ED.ruleAt(ruleLabel(loc, r))),
    ]),
  ];
}

/** „Kettlebell“, bei Double „2 × Kettlebell“ (E-127). */
const counted = (e: Pick<Exercise, 'equipmentCount'>, name: string) => (e.equipmentCount > 1 ? `${e.equipmentCount} × ${name}` : name);
/** Weiteres Equipment hinten an: „Dumbbell + Plyo Box“ (E-165). */
export const withSecond = (base: string, second: string | undefined) => (second ? `${base} + ${second}` : base);

/** Gerät in Listen: „Kettlebell“, „2 × Kettlebell“, „Dumbbell + Plyo Box“, ohne Gerät „Körpergewicht“ oder „Körpergewicht + Barbell“ (E-127, E-165, E-245). */
export function exerciseEquipLabel(e: Exercise): string {
  return withSecond(e.equipment ? counted(e, kindLabel(e.equipment)) : LIB.bodyweight, e.second && kindLabel(e.second));
}

/** Gerät einer Übung an einem Ort (E-154): das automatisch genutzte, sonst die Art; dahinter weiteres und Zusatz. */
export function equipLabelAt(ex: Exercise, loc: Location | undefined, load?: Load): string | undefined {
  const [name, second] = baseNames(ex, loc, load?.count ?? ex.equipmentCount);
  const extra = loc ? extraLabel(loc, ex, load) : undefined;
  const label = [name && counted(ex, name), second, extra].filter(Boolean).join(' + ') || undefined;
  // Viele lange Bandnamen: kürzen, damit das Workout speicherbar bleibt (B-057).
  return label && label.length > EQUIP_LABEL_MAX ? `${label.slice(0, EQUIP_LABEL_MAX - 1)}…` : label;
}

/** Namen von Gerät und weiterem Equipment, wie sie am Ort heißen, sonst nach ihrer Art (E-165). */
function baseNames(ex: Exercise, loc: Location | undefined, count?: number): [string | undefined, string | undefined] {
  const g = loc && gearFor(loc, ex, count);
  const g2 = loc && ex.second ? autoGear(loc, ex.second) : undefined;
  return [g ? gearName(g) : ex.equipment && kindLabel(ex.equipment), g2 ? gearName(g2) : ex.second && kindLabel(ex.second)];
}

/**
 * Teile eines Eintrags für „Bereitlegen“ (B-091): Gerät, weiteres Equipment und Zusatz einzeln; die Last steht an dem
 * Teil, das sie wiegt. Ohne Ort heißt der Zusatz nach seiner Art. Ohne Übung bleibt die Beschriftung des Eintrags.
 */
export function gearParts(e: Entry, ex: Exercise | undefined, loc: Location | undefined): GearPart[] {
  const { load } = e;
  if (!ex) return e.equipment ? [{ name: e.equipment, ...(load ? { load } : {}) }] : [];
  const kind = extraOf(load);
  const [name, second] = baseNames(ex, loc, load?.count ?? ex.equipmentCount);
  const type = load?.via ?? ex.extras?.find((t) => extraKind(t) === kind);
  const extra = loc ? extraLabel(loc, ex, load) : kind && type && EXTRA_LABEL[type];
  // Die Stückzahl steht bei der Last („2 × 16 kg“), ohne Last beim Namen.
  const heavy = !kind && load?.kg !== undefined;
  return [
    ...(name ? [heavy ? { name, load } : { name: counted(ex, name) }] : []),
    ...(second ? [{ name: second }] : []),
    ...(extra && load ? [{ name: extra, load }] : []),
  ];
}

/** Zusatz am Ort (E-156): „Dip Belt“, bei Bändern deren Namen („Rot + Gelb“, „2 × Rot“). */
function extraLabel(loc: Location, ex: Exercise, load: Load | undefined): string | undefined {
  const kind = extraOf(load);
  // Ohne kg gilt am Ort nur das Körpergewicht (E-163, B-090).
  const g = kind && load?.kg !== undefined ? extraGear(loc, kind, load, ex.extras ?? [])?.gear : undefined;
  if (!g) return undefined;
  const bands = g.load.kind === 'bands' && load?.kg !== undefined ? bandsFor(g, load.kg) : undefined;
  if (!bands) return gearName(g);
  const counts = new Map<Band, number>();
  for (const b of bands) counts.set(b, (counts.get(b) ?? 0) + 1);
  return [...counts].map(([b, n]) => (n > 1 ? `${n} × ${bandName(b)}` : bandName(b))).join(' + ');
}

/** Gewählte Muster in Zähler und leerer Liste, damit kein vergessener Filter etwas versteckt (E-276). */
const withPatterns = (names: string) => names && ` mit ${names}`;

export const LIB = {
  title: 'Bibliothek',
  workouts: 'Workouts',
  exercises: 'Übungen',
  search: 'Übung suchen',
  bodyweight: 'Körpergewicht',
  noPattern: 'ohne Muster',
  count: (n: number, all: number, patterns: string) => `${num(n)} von ${num(all)} Übungen${withPatterns(patterns)}`,
  none: (patterns: string) => `Keine Übung${withPatterns(patterns)} passt. Filter lockern oder anders suchen.`,
  resetFilter: 'Filter zurücksetzen',
  loading: 'Bibliothek wird geladen …',
  loadError: 'Die Bibliothek ließ sich nicht laden.',
  patterns: 'Bewegungsmuster',
  focus: 'Body Focus',
  equip: 'Equipment',
  filters: 'Filter',
  done: 'Fertig',
  filterCount: (n: number) => (n ? `Filter · ${num(n)}` : 'Filter'),
  active: 'Aktive Filter',
  removeFilter: (name: string) => `${name} entfernen`,
  reset: 'Zurücksetzen',
  show: (n: number) => `${plural(n, 'Übung', 'Übungen')} zeigen`,
  /** Unter der Gruppe, sobald es gewählt ist: was genau dazugehört (E-244). */
  equipHint: {
    none: 'No Equipment: geht überall, auch Laufen zählt dazu.',
    bodyweight: 'Bodyweight: auch mit Stange, Ringen oder Box.',
    oddObject: 'Odd Object: Sandbag, Sled und eigenes Equipment mit Gewichten.',
  } as Readonly<Partial<Record<EquipFilter, string>>>,
  category: 'Kategorie',
  /** Übungen mit Lesezeichen (E-279, E-308). */
  collection: 'Sammlung',
  mine: 'Favoriten',
  others: 'Weitere Übungen',
  part: (title: string, n: number) => `${title} · ${num(n)}`,
  own: 'Eigene',
  putIn: 'Zu Favoriten hinzufügen',
  takeOut: 'Aus Favoriten entfernen',
  favorite: (name: string) => `Favorit: ${name}`,
  marked: (name: string, on: boolean) => `${name} ist ${on ? 'jetzt Favorit' : 'kein Favorit mehr'}`,
  place: 'Ort',
  placeTitle: 'Machbar an welchem Ort?',
  placeAll: 'Alle Orte',
  placeAllSub: 'Filter aus',
  placeAt: (name: string) => `machbar in ${name}`,
} as const;

/** Kategorien einer Übung (E-278); die ganzer Workouts stehen in `WL.categories`. */
export const CATEGORY_LABEL: Record<CategoryFilter, string> = {
  warmup: 'Warm-up',
  mobility: 'Mobility',
  skill: 'Skill',
  explosive: 'Explosiv',
  grip: 'Grip',
  noJump: 'Ohne Sprünge',
};

/** Workout-Bibliothek (E-141). */
export const WL = {
  search: 'Workout suchen',
  sources: 'Sammlung',
  source: { own: 'Eigene', sample: 'Beispiele', kb: 'KB-Komplexe', girls: 'The Girls', heroes: 'Heroes' } satisfies Record<
    WorkoutSource,
    string
  >,
  count: (n: number, all: number, patterns: string) => `${num(n)} von ${num(all)} Workouts${withPatterns(patterns)}`,
  show: (n: number) => `${plural(n, 'Workout', 'Workouts')} zeigen`,
  sort: 'Sortieren',
  orders: { longAgo: 'Lange nicht gemacht', best: 'Beste zuerst' } satisfies Record<Order, string>,
  duration: 'Dauer bis … min',
  category: 'Kategorie',
  categories: { hybrid: 'Hybrid', endurance: 'Ausdauer', power: 'Power', strength: 'Strength', bodyweight: 'Bodyweight' } satisfies Record<
    Category,
    string
  >,
  timer: 'Timer',
  timers: { forTime: 'For Time', amrap: 'AMRAP', everyX: 'EMOM', intervals: 'Intervalle' } satisfies Record<TimerFilter, string>,
  timerHint: { everyX: 'EMOM: jedes feste Intervall, auch „Alle 3:00“.' } as Readonly<Partial<Record<TimerFilter, string>>>,
  /** Steckbrief einer Übung (E-182). */
  inWorkouts: (n: number) => (n === 1 ? 'In 1 Workout' : `In ${num(n)} Workouts`),
  notHere: (n: number) => `Hier nicht machbar · ${num(n)}`,
  none: (patterns: string) => `Kein Workout${withPatterns(patterns)} passt. Filter lockern oder anders suchen.`,
  /** „3× · vor 2 Tagen“ in der Liste. */
  usage: (u: Usage, today: string) => `${num(u.count)}× · ${ago(u.last, today)}`,
  /** „3× gemacht, zuletzt gestern“ im Briefing. */
  usageLong: (u: Usage, today: string) => `${num(u.count)}× gemacht, zuletzt ${ago(u.last, today)}`,
  saveError: 'Das Workout ließ sich nicht im Verlauf speichern:',
} as const;

/** Eigene und mitgelieferte Sammlungen (E-273, E-274). */
export const COLL = {
  title: 'Sammlungen',
  own: 'Eigene Sammlungen',
  edit: 'Bearbeiten',
  editOwn: 'Eigene Sammlungen bearbeiten',
  fixed: 'gehört fest dazu',
  none: 'Noch keine eigene Sammlung, zum Beispiel „Urlaub“ oder „Tests“.',
  create: 'Neue Sammlung',
  change: 'Sammlung ändern',
  name: 'Name der Sammlung',
  placeholder: 'z. B. Urlaub',
  size: (n: number) => plural(n, 'Workout', 'Workouts'),
  remove: 'Sammlung löschen',
  removeAsk: (name: string) => `„${name}“ löschen? Die Workouts darin bleiben.`,
  names: (names: readonly string[]) => names.join(' · '),
  /** Profil: was die App mitbringt. */
  standard: 'Standardinhalte',
  shown: 'Sammlungen anzeigen',
  allShown: 'alle sichtbar',
  hidden: (n: number) => `${num(n)} ausgeblendet`,
  hiddenHint: 'Workouts daraus bleiben sichtbar, wenn sie in einer eigenen Sammlung sind.',
  exercises: 'Standardübungen',
  changed: (n: number) => `${plural(n, 'Übung', 'Übungen')} geändert`,
  unchanged: 'Alles auf Standard.',
  resetAsk:
    'Alle Standardübungen und Sammlungen sind wieder wie am Anfang. Es bleiben: Gewichte, 1RM, Max-Wdh, Tempo und Favoriten, alles Eigene und dein Verlauf.',
} as const;

/** Gespeicherte Module (E-285). */
export const MOD = {
  save: 'Modul speichern',
  name: 'Name',
  placeholder: 'z. B. Ganzer Körper',
  invalid: `Bitte einen Namen eingeben (höchstens ${MAX_TITLE} Zeichen).`,
  info: (role: string) => `Steht dann bei „+ Modul“ unter ${role}. Eingesetzt wird immer eine Kopie.`,
  taken: (name: string) => `„${name}“ gibt es schon. Workouts, in denen es steht, bleiben beim Ersetzen gleich.`,
  saveYes: 'Speichern',
  replace: 'Ersetzen',
  saved: (name: string) => `„${name}“ gespeichert`,
  add: 'Modul hinzufügen',
  empty: 'Leeres Modul',
  edit: 'Bearbeiten',
  inserted: (name: string) => `„${name}“ eingesetzt`,
  list: 'Gespeicherte Module',
  none: 'Kein gespeichertes Modul mehr. Speichern geht im Editor im Blatt „Modul“.',
  change: 'Modul ändern',
  remove: 'Modul löschen',
  removeAsk: (name: string) => `„${name}“ löschen? Workouts, in denen es steht, bleiben gleich.`,
} as const;

/** „heute“, „gestern“, „vor 12 Tagen“, ab einem Monat das Datum, in einem anderen Jahr mit Jahr (B-185). */
function ago(iso: string, today: string): string {
  const d = daysBetween(iso, today);
  if (d <= 0) return 'heute';
  if (d === 1) return 'gestern';
  if (d <= 30) return `vor ${num(d)} Tagen`;
  return `am ${PAST.day(iso, today)}`;
}

/** Die äußeren Tasten stehen auch für alles darunter bzw. darüber; bei Warm-up und Cool-down reichen sie von 2 bis 7 (E-280). */
export const rpeText = (n: number, easy = false): string =>
  `${n === (easy ? EASY_RPE_MIN : RPE_MIN) ? '≤' : easy && n === EASY_RPE_MAX ? '≥' : ''}${num(n)}`;

const loadText = (l: Load | undefined): string => (l && kgLabel(l)) || 'ohne Last';

function changeText(c: Change): string {
  if (c.kind === 'time') return `${num(c.from / 60)} → ${num(c.to / 60)} min`;
  if (c.kind === 'rounds') return `${num(c.from)} → ${num(c.to)} Runden`;
  if (c.kind === 'schema') return `${c.from.join('-')} → ${c.to.join('-')}`;
  const { amount, pace, load } = c;
  const paceOf = (t: Target | undefined) => (t ? PACE.value(targetUnit(t).unit, toPace(targetUnit(t).unit, t.per10)) : 'frei');
  const unit = pace?.to ?? pace?.from;
  const parts = [
    amount && `${num(amount.from)} → ${num(amount.to)} ${MEASURE_UNIT[amount.measure]}`,
    pace && unit && `${paceOf(pace.from)} → ${paceOf(pace.to)} ${PACE.unit(targetUnit(unit).unit, 'meters')}`,
    // „24 → 28 kg“: Die Einheit steht einmal.
    load && `${loadText(load.from).replace(load.to?.kg ? /\skg$/ : '', '')} → ${loadText(load.to)}`,
  ];
  return `${c.name} ${parts.filter(Boolean).join(', ')}`;
}

/** Verlauf: gemachte Workouts ansehen (E-180). */
export const HL = {
  title: 'Verlauf',
  count: (n: number) => `${plural(n, 'Workout', 'Workouts')} gemacht`,
  /** „Dezember · 6“, Vorjahre „Dezember 2025 · 6“. */
  month: (month: string, n: number, year: string): string =>
    `${CAL.monthName(month)}${month.startsWith(year) ? '' : ` ${month.slice(0, 4)}`} · ${num(n)}`,
  /** „Di 22. Dez 2026“. */
  day: (iso: string): string => `${CAL.weekday(weekdayIndex(iso))} ${shortDate(iso)} ${iso.slice(0, 4)}`,
  empty: 'Noch nichts gemacht.',
  search: 'Workout, Übung oder Notiz',
  none: 'Kein Workout passt. Anders suchen.',
  resetSearch: 'Suche zurücksetzen',
  older: 'Ältere zeigen',
  showAll: (n: number) => `Alle ${num(n)} zeigen`,
  best: 'Bestes',
  bestSoFar: 'Bestes Ergebnis bisher',
  review: 'Bewertung',
  noReview: 'Noch nicht bewertet.',
  gross: 'Brutto',
  rpe: (n: number) => `RPE ${rpeText(Math.max(n, RPE_MIN))}`,
  easyRpe: (n: number) => `RPE ${rpeText(n, true)}`,
  again: 'Nochmal machen',
  /** Entwicklung (E-297): „KB Swing 10 → 11 Wdh, 24 → 28 kg · 4 → 5 Runden“. */
  changes: ({ list, rebuilt }: Changes): string => [...list.map(changeText), rebuilt ? 'Aufbau geändert' : ''].filter(Boolean).join(' · '),
  sinceLast: (what: string) => `Seit dem letzten Mal: ${what}`,
  /** War es nur an dem Tag anders (E-298), ist nichts geändert, sondern etwas zu übernehmen. */
  since: (oneDay: boolean) => (oneDay ? 'Das Workout sonst' : 'Seitdem geändert'),
  takeBack: (oneDay: boolean) => (oneDay ? 'So übernehmen' : 'Auf diesen Stand zurück'),
  takenBack: (day: string, oneDay: boolean) => `${oneDay ? 'Übernommen vom' : 'Zurück auf dem Stand vom'} ${shortDate(day)}`,
  gone: 'Diesen Eintrag gibt es nicht mehr.',
  remove: 'Aus dem Verlauf löschen',
  /** Nachtragen (E-215). */
  logged: 'nachgetragen',
  aboutRounds: (n: number) => `≈ ${plural(n, 'Runde', 'Runden')}`,
  removeAsk: (day: string) => `Ergebnis und Bewertung vom ${day} gehen verloren. Das lässt sich nicht rückgängig machen.`,
} as const;

/** Ab drei Änderungen reicht ein Beispiel: Alles steht nach der Wahl im Ablauf. */
const wayChanges = (list: readonly Change[]) =>
  list.length > 2 ? `${changeText(list[0] as Change)} · und ${num(list.length - 1)} weitere` : list.map(changeText).join(' · ');

/** „Heute leichter oder schwerer“ im Briefing (E-298). */
export const WAY = {
  chip: 'Leichter oder schwerer',
  title: 'Heute leichter oder schwerer',
  chosen: { lighter: 'Heute leichter', heavier: 'Heute schwerer' } satisfies Record<NonNullable<Workout['today']>, string>,
  same: 'Wie es ist',
  name: {
    length: ['Kürzer', 'Länger'],
    amount: ['Weniger je Übung', 'Mehr je Übung'],
    load: ['Leichtere Gewichte', 'Schwerere Gewichte'],
  } satisfies Record<Lever, readonly [lighter: string, heavier: string]>,
  /** „≈ 12 statt 15 min · 5 → 4 Runden“; bei gleicher Dauer nur, was sich ändert. */
  sub: (sec: { readonly from: number; readonly to: number }, list: readonly Change[]) => {
    const time = newMin(sec);
    return [...(time.includes('statt') ? [time] : []), wayChanges(list)].join(' · ');
  },
  hint: 'Gilt nur für diesen Start.',
  only: (list: readonly Change[]) => `${wayChanges(list)}, nur für diesen Start`,
  rested: (days: number) => `Letztes Workout vor ${num(days)} Tagen. Zum Einstieg reicht etwa die Hälfte.`,
} as const;

/** Rundenzeiten (E-289). */
export const LAP = {
  spoken: (name: number, time: string, step: boolean) => `${step ? 'Stufe' : 'Runde'} ${num(name)}: ${time}`,
  /** „Zum Ende 8 s je Runde langsamer.“, mit Schema „Tempo zum Ende 7 % langsamer.“ */
  trend: ({ trend, byMs, byShare }: Pacing): string => {
    if (trend === 'even') return 'Bis zum Ende gleichmäßig.';
    const word = trend === 'slower' ? 'langsamer' : 'schneller';
    if (byMs === undefined) return `Tempo zum Ende ${num(Math.round(Math.abs(byShare) * 100))}\u00a0% ${word}.`;
    return `Zum Ende ${num(Math.max(1, Math.round(Math.abs(byMs) / 1000)))}\u00a0s je Runde ${word}.`;
  },
  range: (fastest: string, slowest: string) => `Schnellste ${fastest} · Langsamste ${slowest}`,
} as const;

/** Training ohne Timer nachtragen (E-215). */
export const LOG = {
  title: 'Nachtragen',
  other: 'Anderes nachtragen',
  kind: 'Was hast du gemacht?',
  workout: 'Workout',
  free: 'Freies Training',
  choose: 'Workout wählen',
  chooseTitle: 'Welches Workout?',
  plannedFor: 'Für diesen Tag geplant',
  name: 'Name',
  namePlaceholder: 'z. B. Hyrox',
  minutes: 'Minuten',
  estimate: (time: string) => `geschätzt ${time}`,
  missing: (gaps: readonly Gap[]) => `Es fehlt noch: ${gaps.map((g) => GAP_LABEL[g]).join(', ')}`,
  noPatterns: 'ohne Bewegungsmuster',
} as const;

const GAP_LABEL: Record<Gap, string> = { workout: 'Workout', name: 'Name', minutes: 'Minuten', rpe: 'Gesamt-RPE' };

/** „6 Runden + 5“, „6:42“, „Cap erreicht“, „beendet nach 4:10“. */
export function scoreLabel(s: Score): string {
  if (s.kind === 'rounds') return `${plural(s.rounds, 'Runde', 'Runden')}${s.reps ? ` + ${num(s.reps)}` : ''}`;
  if (s.end === 'capped') return T.capped;
  return s.end === 'skipped' ? `beendet nach ${formatClock(s.ms, false)}` : formatClock(s.ms, false);
}

/** Ergebnis eines Mals in einer Zeile; ohne eigenes Ergebnis (EMOM, Intervalle) die Brutto-Zeit. */
export function mainScoreLabel(e: HistoryEntry): string {
  const r = mainResult(e);
  const s = r && scoreOf(e, r);
  return s ? scoreLabel(s) : CAL.gross(formatClock(grossOf(e), false));
}

/**
 * Meldung „was nicht ging: warum“ (P-19). Der häufigste Grund steht in klaren Worten, alles andere im Wortlaut, aber nur einmal:
 * Dexie hängt denselben Satz oft noch einmal an (B-203).
 */
export function failure(what: string, e: unknown): string {
  const cause = e instanceof Error && 'inner' in e ? String(e.inner) : '';
  if (`${String(e)} ${cause}`.includes('QuotaExceeded')) return `${what} Kein Speicherplatz mehr frei.`;
  return `${what} ${String(e)
    .split('\n')[0]
    ?.replace(/^Error: /, '')}`;
}

/** Angabe älterer Einträge (vor E-213); neue zeigen das echte Gewicht. */
export const scaleLabel = (scale: Review['scale'], today?: Workout['today']): string =>
  scale === 'scaled' || today === 'lighter'
    ? 'leichter als geplant'
    : scale === 'rxplus' || today === 'heavier'
      ? 'schwerer als geplant'
      : '';

const DATA_LABEL = {
  exercises: 'Übungen',
  locations: 'Orte',
  bodyweights: 'Körpergewicht',
  workouts: 'Workouts',
  history: 'Verlauf',
  plans: 'Geplante Workouts',
  goals: 'Wochenziele',
  collections: 'Eigene Sammlungen',
  modules: 'Gespeicherte Module',
} as const;

export const NOTICE = {
  close: 'Meldung schließen',
  unexpected: 'Unerwarteter Fehler:',
  brokenTitle: 'Diese Seite hat einen Fehler',
  brokenPage: 'Gespeichertes ist davon nicht betroffen.',
  brokenWorkout: 'Dein Workout läuft weiter. Lade neu und tippe auf „Fortsetzen“.',
  brokenWhat: 'Meldung:',
  reload: 'Neu laden',
  toToday: 'Zu Heute',
  loadError: {
    exercises: 'Die Übungen ließen sich nicht laden:',
    workouts: 'Die Workouts ließen sich nicht laden:',
    plans: 'Geplante Workouts ließen sich nicht laden:',
    goals: 'Die Wochenziele ließen sich nicht laden:',
    history: 'Der Verlauf ließ sich nicht laden:',
    collections: 'Eigene Sammlungen ließen sich nicht laden:',
    modules: 'Gespeicherte Module ließen sich nicht laden:',
    equipment: 'Orte und Equipment ließen sich nicht laden:',
    testData: 'Ob Testdaten da sind, ließ sich nicht laden:',
  },
  /** Einzelne Zeilen sind unlesbar; der Rest ist da (B-158). */
  unreadable: (parts: readonly (readonly [keyof typeof DATA_LABEL, number])[]) =>
    `Ein Teil deiner Daten ist nicht lesbar und fehlt hier: ${parts.map(([t, n]) => `${DATA_LABEL[t]} (${num(n)})`).join(' · ')}. Gelöscht ist nichts.`,
} as const;

/** „267“, bei einem Stand, der noch nicht gemerged ist, seine Kurzkennung. */
const versionName = (v: Version) => `Version ${v.pr ?? v.commit}`;

/** Fehlerbericht im Profil (E-331). */
export const REPORT = {
  title: 'Fehlerbericht',
  /** „Version 267 · 31. Dez“ */
  version: (v: Version) => `${versionName(v)} · ${momentDay(v.at).replace(/\.$/, '')}`,
  hint: 'Zum Einfügen in eine Nachricht. Trainings- und Körperdaten stehen nicht darin.',
  copy: 'Fehlerbericht kopieren',
  text: (r: {
    readonly at: number;
    readonly version: Version;
    readonly browser: string;
    readonly width: number;
    readonly height: number;
    readonly dark: boolean;
    readonly installed: boolean;
    readonly problems: readonly Problem[];
  }) =>
    [
      `MetCon Buddy, Fehlerbericht vom ${moment(r.at)}`,
      `${versionName(r.version)} vom ${moment(r.version.at)} (${r.version.commit})`,
      `Ansicht: ${r.width} × ${r.height}, ${r.dark ? 'dunkel' : 'hell'}, ${r.installed ? 'installiert' : 'im Browser'}`,
      `Browser: ${r.browser}`,
      r.problems.length ? 'Fehler seit dem Öffnen:' : 'Fehler seit dem Öffnen: keine',
      ...r.problems.flatMap((p) => [
        `${moment(p.at)} · ${p.page || '#/'}${p.times > 1 ? ` · ${num(p.times)}-mal` : ''}`,
        p.text,
        ...p.stack,
      ]),
    ].join('\n'),
} as const;

export const TODAY = {
  /** „Montag, 28. Dezember“, ohne Plan und Gemachtes mit „· nichts geplant“ (E-282). */
  day: (iso: string, empty: boolean) => `${longDate(iso)}${empty ? ' · nichts geplant' : ''}`,
  planWeek: 'Woche planen',
  week: (week: number, atp?: string) => [`Woche ${num(week)}`, atp ?? ''].filter(Boolean).join(' · '),
  /** Nach einem Workout: Erst der Tipp zeigt Vorschläge (E-339). */
  another: 'Noch ein Workout?',
  /** In der Woche liegen nur Workouts, die nicht zählen (E-338). */
  weekNotCounted: 'noch nichts, was zählt',
  /** „2 gemacht · 1 geplant · 1 verpasst“ im Wochenblock; geplant = noch offen ab heute (B-184). */
  weekDone: (done: number, open: number, missed: number) =>
    [done ? `${num(done)} gemacht` : '', open ? `${num(open)} geplant` : '', missed ? `${num(missed)} ${CAL.missed}` : '']
      .filter(Boolean)
      .join(' · ') || 'noch nichts geplant',
} as const;

/** „Was passt heute?“ und Vorschläge in Planen (E-217). */
export const FIT = {
  title: 'Was passt heute?',
  none: (paused: boolean) => `Kein Workout passt zu Ort${paused ? ', Dauer und dem, was pausiert ist' : ' und Dauer'}.`,
  more: 'Weitere anzeigen',
  duration: 'Dauer',
  howLong: 'Wie lang höchstens?',
  upTo: (min: number) => `bis ${num(min)} min`,
  noLimit: 'ohne Grenze',
  noLimitTitle: 'Ohne Grenze',
  day: { before: 'Gestern', after: 'Morgen' } satisfies Record<Neighbour['side'], string>,
  isOpen: 'offen',
  open: (fams: readonly string[]) => `${fams.join(', ')} offen`,
  reps: (fam: string, missing: number) => `${fam}: ${num(missing)} Wdh fehlen`,
  jump: (fam: string) => `ungewohnt viel ${fam}`,
  longer: 'ungewohnt lang',
  near: (fam: string, side: Near['side'], today: boolean) =>
    `${fam} auch ${(today ? { same: 'heute', before: 'gestern', after: 'morgen' } : { same: 'an diesem Tag', before: 'am Tag davor', after: 'am Tag danach' })[side]}`,
  /** Was an einem Vorschlag auffällt: Muster desselben Tages und der Nachbartage, ungewohnt viel. */
  hints(s: Suggestion, today: boolean): string[] {
    const near = s.near.map((n) => this.near(FAMILY_LABEL[n.family], n.side, today));
    return s.jump ? [...near, s.jump === 'minutes' ? this.longer : this.jump(FAMILY_LABEL[s.jump])] : near;
  },
  never: 'noch nie gemacht',
  suggestion: 'Vorschlag',
  accept: 'Einplanen',
  /** Für Vorleser, damit sich die Tasten mehrerer Tage unterscheiden. */
  acceptFor: (name: string, day: string) => `${name || 'Ohne Namen'} einplanen · ${day}`,
} as const;

const WEEKDAY_SHORT = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'] as const;

/** Kalender (E-095, E-142). */
export const CAL = {
  title: (week: number) => `Woche ${num(week)}`,
  /** „21.–27. Dez“, über den Monatswechsel „28. Dez – 3. Jan“. */
  range: (from: string, to: string) =>
    from.slice(0, 7) === to.slice(0, 7) ? `${dayOfMonth(from)}.–${shortDate(to)}` : `${shortDate(from)} – ${shortDate(to)}`,
  prev: 'Vorige Woche',
  next: 'Nächste Woche',
  toToday: 'Zu heute',
  /** Hinweis hinter dem Datum der aktuellen Woche; Umbruch nur vor dem Punkt (E-240). */
  thisWeek: '· diese\u00a0Woche',
  plan: 'Planen',
  days: 'Tage der Woche',
  weekday: (i: number) => WEEKDAY_SHORT[i] ?? '',
  dayHead: (iso: string, i: number, today: boolean) => `${WEEKDAY_SHORT[i] ?? ''} ${shortDate(iso)}${today ? ' · heute' : ''}`,
  nothing: 'Nichts geplant.',
  nothingDone: 'Nichts gemacht.',
  done: 'gemacht',
  planned: 'geplant',
  /** War für einen Tag vor heute geplant und ist nicht gemacht (B-184). */
  missed: 'verpasst',
  /** Statt der Muster an einem Workout nur aus Warm-up und Cool-down (E-338). */
  notCounted: 'zählt nicht mit',
  gross: (clock: string) => `Brutto ${clock}`,
  patterns: 'Bewegungsmuster',
  noPatterns: 'Noch nichts gemacht oder geplant.',
  missing: (n: number) => `fehlt ${num(n)}`,
  plusPlanned: (n: number) => `+${num(n)} geplant`,
  planTitle: (week: number) => `Woche ${num(week)} planen`,
  planHint: 'Geplant wird eine Kopie, das Original bleibt.',
  finish: 'Fertig',
  pickTitle: (day: string) => `Workout für ${day}`,
  remove: 'Aus dem Plan nehmen',
  removed: (name: string) => `${name} entfernt`,
  plannedFor: (day: string) => `Für ${day} geplant`,
  add: 'Workout hinzufügen',
  saveError: 'Der Plan ließ sich nicht speichern:',
  views: 'Ansicht',
  week: 'Woche',
  month: 'Monat',
  progress: 'Fortschritt',
  history: 'Verlauf',
  others: 'Außerdem in dieser Woche',
  monthName: dayText({ month: 'long' }),
  monthSub: (iso: string, done: number, planned: number) =>
    [iso.slice(0, 4), done ? `${num(done)} gemacht` : '', planned ? CAL.planCount(planned) : ''].filter(Boolean).join(' · '),
  prevMonth: 'Voriger Monat',
  nextMonth: 'Nächster Monat',
  kw: (week: number) => `KW ${num(week)}`,
  suggest: 'Passt in die Woche',
  all: 'Alle Workouts',
  openPatterns: (fams: string) => `offen: ${fams}`,
  noOpen: 'Alle Muster sind diese Woche schon dabei.',
  noFit: 'Kein Workout passt. Unter „Alle Workouts“ findest du den Rest.',
  /** Umplanen (E-237). */
  weekHead: (week: number, current: boolean) => `Woche ${num(week)}${current ? ` ${CAL.thisWeek}` : ''}`,
  free: 'frei',
  here: 'bisher',
  toHere: 'Hierhin',
  catchUp: 'Auf heute legen',
  /** Nur für Vorleser: Heute ist sonst am Kreis um das Datum zu erkennen. */
  isToday: 'heute',
  movedTo: (day: string) => `Auf ${day} verschoben`,
  goals: 'Ziele',
  goalsOpen: 'Ziele der Woche ansehen',
  setGoals: 'Ziele eintragen',
  units: (n: number) => (n === 1 ? 'Einheit' : 'Einheiten'),
  minutes: 'Minuten',
  /** Kurz, in der Zeile einer Woche im Monat (E-309). */
  min: 'min',
  planCount: (n: number) => `${num(n)} geplant`,
  /** Geplante Minuten sind geschätzt. */
  aboutPlanned: (n: number) => `≈ ${num(n)} geplant`,
  /** Belastung der Woche gegen den eigenen Schnitt (E-214). */
  weekLoad: 'Belastung der Woche',
  average: ({ value, weeks }: Average) => `Schnitt ${weeks < 4 ? `aus ${num(weeks)} ` : ''}der 4 Wochen davor: ${num(value)}`,
  /** Belastung eines Tages: „240 +≈ 160“, Gemachtes und Geschätztes getrennt (P-16). */
  dayLoad: (done: number, planned: number) =>
    [done ? num(done) : '', planned ? `${done ? '+' : ''}≈ ${num(planned)}` : ''].filter(Boolean).join(' '),
  dayLoadSpoken: (text: string) => `Belastung ${text}`,
  /** „≈ 20 min · Belastung ≈ 160“, Umbruch nur am Punkt (P-12). */
  withLoad: (time: string, load: number | undefined) =>
    [time, ...(load === undefined ? [] : [`Belastung ≈ ${num(load)}`])].map((t) => t.replaceAll(' ', '\u00a0')).join(' · '),
  /** „Am Tag davor: Squat 180 Wdh · Push 60 Wdh · Belastung 720“; Geplantes mit ≈. */
  neighbour: (n: Neighbour, day: Record<Neighbour['side'], string> = { before: 'Am Tag davor', after: 'Am Tag danach' }) => {
    const about = n.estimated ? '≈ ' : '';
    const facts = [
      ...n.patterns.map((p) =>
        [FAMILY_LABEL[p.family], hasAmount(p.amount) ? `${about}${amountLabel(p.amount)}` : ''].filter(Boolean).join(' '),
      ),
      ...(n.load === undefined ? [] : [`Belastung ${about}${num(n.load)}`]),
    ];
    const names = n.names.map((x) => x || 'Ohne Namen').join(' + ');
    const text = facts.length ? facts.map((f) => f.replaceAll(' ', '\u00a0')).join(' · ') : names;
    return `${day[n.side]}: ${text}`;
  },
  reached: 'Ziel erreicht',
  soll: (done: number, units: number) => `${num(done)}/${num(units)}`,
  repsOf: (reps: number, goal: number) => `${num(reps)}/${num(goal)} Wdh`,
} as const;

/** Reiter „Fortschritt“ (E-203). */
export const PROG = {
  weeks: (from: number, to: number) => `Woche ${num(from)} bis ${num(to)}`,
  /** Umbruch nur am Punkt (P-12). */
  week: (week: number, range: string) => [`Woche ${num(week)}`, range].map((t) => t.replaceAll(' ', '\u00a0')).join(' · '),
  /** Freies Training nennt nur das Muster (E-215). */
  noAmount: 'ohne Menge',
  /** Hinweis hinter einem Zeitraum, der mit der aktuellen Woche endet (E-240). */
  current: '· aktuell',
  earlier: 'Früher',
  later: 'Später',
  spanTitle: 'Zeitraum',
  span: (n: number) => plural(n, 'Woche', 'Wochen'),
  units: (n: number) => `${num(n)} ${CAL.units(n)}`,
  last: (iso: string | undefined, today: string) => (iso ? `zuletzt ${ago(iso, today)}` : 'noch nie'),
  none: 'nichts gemacht',
  open: 'fehlt',
  goal: 'Ziel',
  value: digits(1),
  about: (value: string) => `≈ ${value}`,
  noWeeks: (n: number) => `In diesen ${num(n)} Wochen nichts gemacht.`,
  /** Karte mit den Gesamtwerten (E-324). */
  totals: 'Umfang und Belastung',
  shows: 'Diagramm',
  setsWord: (n: number) => (n === 1 ? 'Satz' : 'Sätze'),
  minutes: (n: number) => plural(n, 'Minute', 'Minuten'),
  loadIs: (n: number) => `Belastung ${num(n)}`,
  setCount: (n: number) => plural(n, 'Satz', 'Sätze'),
  /** Woche im Diagramm wählen. */
  pickWeek: 'Woche wählen',
  pickWeekOf: (fam: string) => `${fam}: Woche wählen`,
  weekSays: (week: number, facts: string) => `${CAL.title(week)}: ${facts}`,
  wholeSpan: 'Wieder den ganzen Zeitraum zeigen',
  /** Eigener Schnitt mit seinen Wochen, denn „davor“ läse sich wie vor dem Zeitraum (B-326). */
  average: ({ value, weeks, from }: Average) =>
    `Schnitt ${weeks < AVERAGE_WEEKS ? `aus ${num(weeks)} ` : ''}der Wochen ${num(isoWeek(from).week)} bis ${num(isoWeek(addDays(from, 7 * (AVERAGE_WEEKS - 1))).week)}: ${num(value)}`,
  /** Was in der Zahl einer Woche fehlt: Legende zum Punkt über dem Balken (B-325, B-327). */
  withoutRpe: 'mit Workout ohne RPE',
  without: (...what: string[]) => `trainiert, ${what.join(' oder ')}`,
  noWeight: 'ohne Gewicht',
  unknownSets: 'Sätze unbekannt',
  noUnit: { reps: 'ohne Wdh', meters: 'ohne Strecke', km: 'ohne Strecke', minutes: 'ohne Zeit' } satisfies Record<ChartUnit, string>,
  workouts: 'Workouts',
  load: 'Belastung',
  patternLoadHint: (fam: string) => `Belastung aller Workouts mit ${fam}, nicht nur von ${fam}`,
  /** Umschalter im aufgeklappten Muster (E-324): kurz, damit fünf nebeneinander passen. */
  chartUnit: { reps: 'Wdh', meters: 'm', km: 'km', minutes: 'min' } satisfies Record<ChartUnit, string>,
  only: (label: string) => `${label} je Woche`,
  each: 'Je Woche',
  inUnits: (n: number) => `in ${PROG.units(n)}`,
  workoutSub: (day: string, load: number | undefined) => (load === undefined ? day : `${day} · Belastung ${num(load)}`),
  unrated: (n: number) => `${num(n)} ohne RPE`,
  noLoad: 'Noch kein Workout mit Gesamt-RPE in diesen Wochen.',
  /** Je Bereich gezählt (E-321). */
  sets: 'Sätze mit Gewicht',
  noSets: 'Keine Sätze mit Gewicht.',
  noSetsIn: (n: number) => `Keine Sätze mit Gewicht in diesen ${num(n)} Wochen.`,
  /** Der geteilte Balken in Worten, für Vorleser. */
  rangesSpoken: (sets: ByRange) =>
    [PROG.setCount(sumOf(sets)), ...RANGES.filter((r) => sets[r]).map((r) => `${RANGE_LABEL[r]} ${num(sets[r])}`)].join(', '),
  setsIn: (n: number, r: Range) => `${n ? plural(n, 'Satz', 'Sätze') : 'kein Satz'} ${RANGE_LABEL[r]}`,
  missingSets: (n: number) =>
    `${plural(n, 'Workout', 'Workouts')} ohne eingetragene Runden oder Wdh ${n === 1 ? 'fehlt' : 'fehlen'} darin.`,
  pickRange: 'Bereich in der Figur zeigen',
} as const;

const atLeastOne = (sec: number) => num(Math.max(1, Math.round(sec / 60)));
/** Figur mit den Körperregionen (E-291). */
export const BODY = {
  view: 'Ansicht',
  units: 'Einheiten',
  ranges: 'Bereiche',
  figure: 'Figur',
  regions: 'Körperregion',
  region: {
    press: 'Brust, Schultern, Trizeps',
    pull: 'Oberer Rücken, Bizeps',
    core: 'Bauch',
    quads: 'Oberschenkel vorn',
    glutes: 'Gesäß',
    hamstrings: 'Oberschenkel hinten, unterer Rücken',
    calves: 'Waden',
    grip: 'Unterarme, Nacken',
  } satisfies Record<Region, string>,
  level: ['nichts', 'wenig', 'mittel', 'viel'],
  legend: 'Arbeitszeit je Woche, ohne Pausen',
  /** Über mehrere Wochen auch der Schnitt, denn nach ihm richtet sich die Farbe. */
  work: ({ sec, perWeek }: RegionLoad, weeks: number) =>
    [`≈ ${atLeastOne(sec)} min Arbeit`, ...(weeks > 1 ? [`${atLeastOne(perWeek)} je Woche`] : [])].join(' · '),
  /** Farbe und Zeile zu einem gewählten Bereich (E-321). */
  rangeLegend: (r: Range) => `${RANGE_LABEL[r]}: Sätze je Woche`,
  sets: (n: number, r: Range, perWeek: number, weeks: number) =>
    [PROG.setsIn(n, r), ...(n && weeks > 1 ? [`${PROG.value(perWeek)} je Woche`] : [])].join(' · '),
  loadError: 'Die Figur ließ sich nicht laden:',
  setting: 'Figur',
  settingHint: 'Für die Körperregionen im Fortschritt.',
  settings: [
    { value: 'male', label: 'Männlich' },
    { value: 'female', label: 'Weiblich' },
  ],
} as const;

/** „225 Wdh“, „300 m · 2:00 min“; mit Wdh-Ziel „120/200 Wdh“. */
export function amountLabel(a: Amount, goalReps?: number): string {
  const reps = goalReps ? CAL.repsOf(a.reps, goalReps) : a.reps || !(a.meters || a.seconds) ? `${num(a.reps)} Wdh` : '';
  return [reps, a.meters ? `${num(a.meters)} m` : '', a.seconds ? `${formatClock(a.seconds * 1000, false)} min` : '']
    .filter(Boolean)
    .join(' · ');
}

/** Ein Muster in der Bilanz-Zeile: „Pull 80“ (Wdh), „Carry 160 m“. */
export const shortTotal = ({ family, amount }: PatternTotal): string =>
  `${FAMILY_LABEL[family]} ${amount.reps ? num(amount.reps) : amountLabel(amount)}`;

/** Menge von etwas Gemachtem; freies Training nennt nur das Muster (E-215). */
export const doneAmountLabel = (a: Amount, goalReps?: number): string =>
  hasAmount(a) || goalReps ? amountLabel(a, goalReps) : PROG.noAmount;

/** Wochenziele von Hand (Entwurf W-Ziele, E-083, E-088, E-144). */
export const GOALS = {
  title: 'Wochenziele',
  plan: 'Ziele planen',
  atp: 'ATP-Woche',
  atpPlaceholder: 'z. B. Base 2 · W3 · Build',
  /** Zeile oder Feld der Tabelle (E-325). */
  row: (k: GoalKey | 'all') => (k === 'units' ? 'Einheiten' : k === 'minutes' ? 'Minuten' : k === 'all' ? 'Alle Muster' : FAMILY_LABEL[k]),
  patterns: 'Bewegungsmuster',
  pickAll: 'alle wählen',
  entry: 'Eingabe',
  undo: 'Schritt zurück',
  weeks: (from: number, to: number) => (from === to ? CAL.title(from) : PROG.weeks(from, to)),
  earlier: (n: number) => `${num(n)} Wochen früher`,
  later: (n: number) => `${num(n)} Wochen später`,
  /** „Squat, Woche 1: 2, 200 Wdh, 1 gemacht, 1 geplant“ für Vorleser; geplante Minuten sind geschätzt. */
  cell: (k: GoalKey, week: number, v: number, reps: number | undefined, { done, planned }: Share) => {
    const open = k === 'minutes' ? CAL.aboutPlanned : CAL.planCount;
    const facts = [num(v), reps && GOALS.repsOf(reps), done && `${num(done)} ${CAL.done}`, planned && open(planned)];
    return `${GOALS.row(k)}, ${CAL.title(week)}: ${v ? facts.filter(Boolean).join(', ') : 'kein Ziel'}`;
  },
  pausedCell: (f: PatternFamily, week: number) => `${FAMILY_LABEL[f]}, ${CAL.title(week)}: ${PAUSE.paused}`,
  repsOf: (n: number) => `${num(n)} Wdh`,
  mixed: (min: number, max: number) => `${num(min)}–${num(max)}`,
  reps: 'Wdh-Ziel',
  mixedReps: 'gemischt',
  toAll: 'Für alle Muster',
  like: (week: number) => `Wie ${CAL.title(week)}`,
  easier: (week: number) => `${CAL.title(week)} minus ${num(EASY_CUT * 100)}\u00a0%`,
  toWeeks: (from: number, to: number) => `Auf ${GOALS.weeks(from, to)} übertragen`,
  clear: 'Leeren',
  tooMany: (week: number, units: number, fams: readonly string[]) =>
    `${CAL.title(week)} hat nur ${num(units)} ${CAL.units(units)}, aber ${allOf(fams)}.`,
  times: (n: number, f: PatternFamily) => `${num(n)}× ${FAMILY_LABEL[f]}`,
  saved: (n: number) => `${plural(n, 'Woche', 'Wochen')} gespeichert`,
  /** Ziel einer kommenden Woche im Monat: „Ziel 5 Einheiten · 120 min“ (E-309). */
  short: (g: { readonly units?: number; readonly minutes?: number }) =>
    `Ziel ${[g.units ? `${num(g.units)} ${CAL.units(g.units)}` : '', g.minutes ? `${num(g.minutes)} ${CAL.min}` : ''].filter(Boolean).join(' · ')}`,
  /** Nur Ziele für Muster (B-332). */
  shortPatterns: (n: number) => `Ziel für ${num(n)} Muster`,
  saveError: 'Die Wochenziele ließen sich nicht speichern:',
  weekFit: 'Diese Woche',
  weekFitOpen: (fams: string) => `offen: ${fams}`,
  weekFitCovers: (fams: string) => `Dieses Workout deckt ${fams} ab.`,
  weekFitNone: 'Dieses Workout deckt keines der offenen Muster ab.',
  weekFitDone: 'Alle Muster der Woche sind gemacht oder geplant.',
} as const;

/** Blatt „Mesozyklus anlegen“ (E-310). */
export const MESO = {
  title: 'Mesozyklus anlegen',
  name: 'Name des Mesozyklus',
  own: 'Eigener Name',
  placeholder: 'z. B. Hyrox',
  number: 'Nummer',
  noNumber: '0 = ohne',
  weeks: 'Wochen',
  from: (week: number) => `Ab Woche ${num(week)}`,
  earlier: 'Eine Woche früher',
  later: 'Eine Woche später',
  was: (name: string) => `bisher ${name}`,
  micro: (kw: string, micro: string) => `${kw}: ${micro}`,
  groups: { build: 'Aufbau', hard: 'Hohe Belastung', easy: 'Entlastung', special: 'Sonderwoche' },
  save: (n: number) => `${plural(n, 'Woche', 'Wochen')} benennen`,
  done: (n: number) => `${plural(n, 'Woche', 'Wochen')} benannt`,
} as const;

export const MEASURE_LABEL: Record<Measure, string> = { reps: 'Wdh', seconds: 'Zeit', calories: 'Kalorien', meters: 'Meter' };
/** Auswahl als Satzteil: „Kalorien, Meter oder Zeit“. */
export const oneOf = (list: string[]) => new Intl.ListFormat('de', { type: 'disjunction' }).format(list);
/** „Push V, Core und KB Swing“. */
const allOf = (list: readonly string[]) => new Intl.ListFormat('de').format(list);
export const SIDE_FLOW_LABEL: Record<SideFlow, string> = {
  sequential: 'Nacheinander',
  alternating: 'Abwechselnd',
  perRound: 'Seite je Runde',
};

const PER_SIDE = 'je\u00a0Seite';
/** Hinter der Menge einer einseitigen Übung: Sie gilt je Seite; wechselt die Seite mit der Runde, macht eine Runde nur eine (B-187). */
export const sideAmount = (e: Pick<Entry, 'sides' | 'insert'>): string =>
  e.sides === 'perRound' ? (e.insert ? INSERT.sides : SIDE_FLOW_LABEL.perRound) : e.sides ? PER_SIDE : '';

export const EX = {
  back: 'Zurück',
  edit: 'Bearbeiten',
  newTitle: 'Neue Übung',
  editTitle: 'Übung bearbeiten',
  cancel: 'Abbrechen',
  save: 'Speichern',
  discardTitle: 'Änderungen verwerfen?',
  discardAsk: 'Was du eingetragen hast, wird nicht gespeichert.',
  discardYes: 'Verwerfen',
  add: 'Übung anlegen',
  notFound: 'Diese Übung gibt es nicht (mehr).',
  toList: 'Zur Übungsliste',
  bilateral: 'Beidseitig',
  own: 'Eigene Übung',
  ownFrom: 'von dir angelegt',
  standardExercise: 'Standardübung',
  standardFrom: 'in der App enthalten',
  cue: 'Hinweis',
  details: 'Details',
  placeGear: 'Equipment am Ort',
  placeMissing: (list: string) => `fehlt: ${list}`,
  placeHas: 'vorhanden',
  placeLacks: 'fehlt',
  name: 'Name',
  aliases: 'Weitere Namen',
  aliasesHint: 'mit Komma trennen, hilft bei der Suche',
  patterns: 'Bewegungsmuster',
  mainFocus: 'Hauptfokus',
  categoryHint: 'Wofür die Übung gut ist. Nur zum Filtern.',
  mainFocusHint: 'Zählt beim Filtern der Workouts.',
  noPatterns: 'Keins',
  patternsHint: 'Mehrere möglich, Push und Pull nur H oder V.',
  tempi: 'Einheiten und Tempo',
  tempiHint: 'Damit zählt der Editor die Übung. Zeit geht immer.',
  units: 'Einheiten',
  preselected: 'Im Editor vorgewählt',
  equipment: 'Equipment',
  noEquipment: 'Keins (Körpergewicht)',
  count: 'Anzahl gleichzeitig',
  second: 'Weiteres Equipment',
  noSecond: 'Keins',
  sidesLabel: 'Seiten',
  sides: 'Einseitig',
  sidesHint: 'Den Ablauf der Seiten wählst du im Editor.',
  /** Ausführung (E-305). */
  howTo: 'Ausführung',
  /** Was hinter der Zeile steckt; Beschreibung und Hinweis nur, wenn es sonst nichts gibt. */
  howToSub: (e: Pick<Exercise, 'video' | 'standard' | 'description'>) =>
    [e.video ? 'Video' : '', e.standard ? 'Bewegungsstandard' : ''].filter(Boolean).join(' und ') ||
    (e.description ? 'Beschreibung' : 'Hinweis'),
  description: 'Beschreibung',
  standard: 'Bewegungsstandard',
  standardHint: 'jede Zeile ein Punkt',
  video: 'YouTube-Video',
  videoHint: 'Link einfügen, auch mit Startzeit',
  videoInvalid: 'Das ist kein Link zu einem YouTube-Video.',
  videoSearch: 'Auf YouTube suchen',
  videoOf: (name: string) => `Video auf YouTube: ${name}`,
  videoOpen: 'Auf YouTube öffnen',
  videoSource: 'YouTube',
  videoOffline: 'Kein Internet. Das Video läuft nur online.',
  profile: 'Steckbrief',
  profileSub: 'Last, Tempo, Verlauf',
  cueHint: 'steht im Workout klein bei der Übung',
  reset: 'Auf Standard zurücksetzen',
  resetConfirm: 'Eigene Änderungen an dieser Übung gehen verloren.',
  resetYes: 'Zurücksetzen',
  delete: 'Übung löschen',
  deleteConfirm: 'Das lässt sich nicht rückgängig machen.',
  deleteYes: 'Löschen',
  saveError: 'Speichern ging nicht:',
} as const;

export const EDIT_PROBLEM: Record<EditProblem, string> = {
  nameMissing: 'Name fehlt.',
  nameTaken: 'Diesen Namen gibt es schon.',
  invalid: 'Eine Angabe ist ungültig.',
};

export const RANGE_LABEL: Record<Range, string> = { heavy: 'Heavy', moderate: 'Moderate', light: 'Light', volume: 'Volume' };

/** „1–6 Wdh“, „20+ Wdh“ (E-126). */
export function rangeReps(r: Range): string {
  const { min, max } = RANGE_REPS[r];
  return max === undefined ? `${min}+ Wdh` : `${min}–${max} Wdh`;
}

export const kg = (n: number) => `${num(n)} kg`;

export const W = {
  empty: '–',
  oneRm: '1RM',
  oneRmNone: 'nicht eingetragen',
  oneRmOld: 'älter als 12 Wochen',
  oneRmConfirm: 'Älter als 12 Wochen: neu testen oder mit „Übernehmen“ bestätigen.',
  oneRmHint: 'je Hand bzw. Stück; ändert die Arbeitsgewichte nicht',
  maxReps: 'Max-Wdh',
  maxRepsHint: (perSide: boolean) => `am Stück${perSide ? ' je Seite' : ''}, nur mit Körpergewicht`,
  maxRepsInvalid: `Bitte eine ganze Zahl von 1 bis ${MAX_REPS_LIMIT} eingeben.`,
  reps: (n: number) => `${num(n)} Wdh`,
  weight: 'Gewicht',
  weightHint: 'kg je Hand bzw. Stück',
  tempo: 'Tempo',
  apply: 'Übernehmen',
  remove: 'Entfernen',
  cancel: 'Abbrechen',
  less: (what: string) => `${what} weniger`,
  more: (what: string) => `${what} mehr`,
  startTitle: 'Startwerte aus dem 1RM',
  startHint: 'Abgerundet auf 2,5 kg.',
  invalid: 'Bitte eine Zahl größer als 0 eingeben.',
} as const;

/** Frühere Werte von 1RM und Max-Wdh (E-290). */
export const PAST = {
  title: (what: string) => `${what} im Verlauf`,
  choose: 'Wert',
  /** „16. Nov“, in einem anderen Jahr „16. Nov 2025“. */
  day: (iso: string, today: string) => `${shortDate(iso)}${today.startsWith(iso.slice(0, 4)) ? '' : ` ${iso.slice(0, 4)}`}`,
  by: (amount: string, more: boolean) => `${more ? '+' : '−'}${amount}`,
  /** „+12,5 kg seit 4. Mai“. */
  since: (by: string, day: string) => `${by} seit ${day}`,
  /** Achse unter der Linie: „Mai“, in einem anderen Jahr „Mai 2025“, rechts „heute“. */
  month: (iso: string, today: string) => `${CAL.monthName(iso)}${today.startsWith(iso.slice(0, 4)) ? '' : ` ${iso.slice(0, 4)}`}`,
  today: 'heute',
  remove: (value: string, day: string) => `${value} vom ${day} löschen`,
  removeTitle: 'Wert löschen?',
  removeAsk: (value: string, day: string) => `${value} vom ${day} verschwindet aus dem Verlauf. Das lässt sich nicht rückgängig machen.`,
  removeIt: 'Löschen',
} as const;

/** Steckbrief-Karte „Last und Tempo“ (E-159): eine Tabelle für Gewicht und Körpergewicht, sonst Tempo je Messart. */
export const LT = {
  title: 'Last und Tempo',
  loadTitle: 'Last',
  bw: BW,
  tempoTitle: 'Tempo',
  range: 'Bereich',
  load: 'Last',
  weight: 'Gewicht',
  standard: 'im Editor vorgewählt',
  tempoOf: (measure: string) => `Tempo ${measure}`,
} as const;

/** Tempo-Einheiten, überall gleich geschrieben (E-160, E-169). */
export const TEMPO_KIND_LABEL: Record<TempoKind, string> = {
  reps: 'Wdh/10 s',
  calories: 'cal/min',
  calHour: 'cal/h',
  meters: 'm/10 s',
  split500: 'min/500 m',
  split1000: 'min/1000 m',
  pace: 'min/km',
};

/** Tempo mit Einheit (E-159, E-169): „2:00 min/500 m“, „4:45 min/km“, „18 cal/min“, „3 Wdh/10 s“. */
export const PACE = {
  unit: (u: PaceUnit, m: TempoMeasure): string =>
    TEMPO_KIND_LABEL[
      u.kind === 'split'
        ? u.km
          ? 'pace'
          : u.per === 500
            ? 'split500'
            : 'split1000'
        : u.kind === 'perMin'
          ? 'calories'
          : u.kind === 'perHour'
            ? 'calHour'
            : m
    ],
  /** Wert in der Anzeige-Einheit; Split als m:ss. */
  value: (u: PaceUnit, shown: number): string => (u.kind === 'split' ? formatClock(shown * 1000, false) : num(shown)),
  text: (u: PaceUnit, m: TempoMeasure, per10: number): string => `${PACE.value(u, toPace(u, per10))} ${PACE.unit(u, m)}`,
  target: (pace: string) => `Ziel ${pace}`,
  estimate: (clock: string) => `≈\u00a0${clock}`,
};

/** Ziel-RPE (E-211): nur die ungefähre Richtung, darum ein Wort je Stufe und keine Reserve in Wdh. */
export const GOAL = {
  title: 'Ziel-RPE',
  none: 'Ohne',
  rpe: (n: number) => `Ziel-RPE ${num(n)}`,
  stop: (n: number) => `bis RPE ${num(n)}`,
  /** 5 heißt „≤5“ und ist nie ein Ziel. */
  word: {
    2: 'kaum spürbar',
    3: 'sehr locker',
    4: 'locker',
    5: 'leicht',
    6: 'moderat',
    7: 'anstrengend',
    8: 'hart',
    9: 'sehr hart',
    10: 'maximal',
  } as Readonly<Record<number, string>>,
  atEnd: (word: string) => `Am Ende ungefähr: ${word}`,
  freePace: (word: string) => `Tempo frei wählen, am Ende ungefähr: ${word}`,
  stopAt: (word: string) => `Aufhören bei ungefähr: ${word}`,
  load: 'Nach RPE',
  tooMany: 'Für so viele Wdh am Stück lässt sich kein Gewicht rechnen.',
  /** Woher das Gewicht „Nach RPE“ kommt; `average` bei einem Schema, `rounds` bei mehr als einer Runde. */
  from: (oneRm: number, reps: number, average: boolean, rounds: boolean) =>
    `Aus deinem 1RM (${kg(oneRm)}) für ${average ? 'im Schnitt ' : ''}${num(Math.round(reps))} Wdh, ausgeruht gerechnet.${rounds ? ' In späteren Runden fühlt es sich schwerer an.' : ''}`,
};

/** Ziel eines Eintrags, klein in Editor, Briefing und Timer: das Tempo (E-160) oder die RPE (E-211). */
export function goalLabel(e: Entry, m: Module): string | undefined {
  if (e.rpe !== undefined) return stopsAtRpe(e, m) ? GOAL.stop(e.rpe) : GOAL.rpe(e.rpe);
  if (!e.target) return undefined;
  const t = targetUnit(e.target);
  return PACE.target(PACE.text(t.unit, t.measure, e.target.per10));
}

/** Was die Ziel-RPE bei diesem Eintrag heißt (E-211). */
export function goalHint(rpe: number, e: Entry, m: Module, ex: Exercise | undefined): string {
  const word = GOAL.word[rpe] ?? '';
  if (stopsAtRpe(e, m)) return GOAL.stopAt(word);
  const open = e.measure !== 'reps' || e.dose.mode === 'max';
  return open && ex && tempoMeasuresOf(ex).length ? GOAL.freePace(word) : GOAL.atEnd(word);
}

/** Wie schwer ein Satz ausgeruht wäre, aus den Max-Wdh (E-267). */
export function restedLabel({ reps, max }: { readonly reps: number; readonly max: number }): string {
  const yours = `Du schaffst ${num(max)} am Stück`;
  if (reps > max) return `${yours}: ${num(reps)} gehen nur mit Pause.`;
  const rpe = Math.max(RPE_MIN, 10 - (max - reps));
  return `${yours}: ${num(reps)} sind ausgeruht ${HL.rpe(rpe)}, ${GOAL.word[rpe]}.`;
}

/** Erklärungen hinter dem Fragezeichen (E-269). */
export const HELP = {
  label: (title: string) => `Erklärung: ${title}`,
  rpe: {
    reps: 'So anstrengend soll die Übung am Ende ungefähr sein. Zur Orientierung, wie viele Wdh dann noch gingen:',
    effort: 'So anstrengend soll die Übung am Ende ungefähr sein. Zur Orientierung, wie gut du dann noch sprechen könntest:',
    session: 'So anstrengend war das ganze Workout, nicht nur das Ende. Zur Orientierung, wie gut du noch sprechen konntest:',
  },
  rpeMore: {
    reps: 'Nur eine grobe Richtung: Am Ende eines harten Workouts lässt sich das kaum noch genau spüren.',
    session: 'Aus Gesamt-RPE und Minuten rechnet die App die Belastung.',
  },
  rpeEasy: 'Bewerte Warm-up und Cool-down für sich und mit der Gesamt-RPE nur den Rest. Zur Orientierung:',
  rpeEasyMore: 'Aus RPE und Minuten jedes Teils rechnet die App die Belastung.',
  left: (reps: number) => (reps ? `noch ${num(reps)} Wdh` : 'keine mehr'),
  talk: {
    2: 'wie beim Dehnen',
    3: 'wie beim Gehen',
    4: 'Atem etwas schneller',
    5: 'mühelos unterhalten',
    6: 'ganze Sätze',
    7: 'kurze Sätze',
    8: 'einzelne Wörter',
    9: 'kaum ein Wort',
    10: 'gar nicht',
  } as Readonly<Record<number, string>>,
  load: 'Wie viel ein Workout dir abverlangt: Dauer mal Anstrengung.',
  loadEasy: 'Warm-up und Cool-down zählen mit ihrer eigenen RPE, wenn du sie einträgst.',
  average: 'dein Schnitt',
  /** Was Warm-up und Cool-down zählen (E-339). */
  easy: 'Warm-up und Cool-down',
  easyWhy: 'Hier machst du alles bewusst leicht, deshalb zählt es nicht wie ein normales Workout.',
  easyIn: 'Im Workout',
  easyAlone: 'Allein',
  counts: 'zählt',
  countsNot: 'zählt nicht',
  easyRows: [
    { name: 'Einheit und Minuten', within: true, alone: false },
    { name: 'Belastung', within: true, alone: false },
    { name: 'Muster und Sätze', within: false, alone: false },
    { name: 'Verlauf', within: true, alone: true },
  ],
  easyPoints: [
    ['Im Workout', 'Es steht neben anderen Modulen. Für die Belastung kannst du ihm eine eigene RPE geben.'],
    [
      'Allein',
      'Zum Beispiel vor dem Laufen. Wochenziele und Vorschläge bleiben, als hättest du es nicht gemacht, und nach der RPE fragt die App nicht.',
    ],
  ] as readonly (readonly [string, string])[],
  loadAverage:
    'Dein Schnitt kommt aus den 4 Wochen davor, ohne Wochen mit fehlender Gesamt-RPE. Ob mehr oder weniger richtig ist, sagt dein Trainingsplan.',
  ranges: 'Je mehr Wdh am Stück, desto leichter das Gewicht. Trag je Bereich eines ein, der Editor nimmt dann das passende.',
  rangesFree: 'Trag je Bereich ein Gewicht ein, im Editor wählst du dann den passenden.',
  sets: 'Eine Übung in einer Runde ist ein Satz, auch wenn du dazwischen absetzt. Links und rechts zusammen sind einer.',
  setsPoints: [
    [
      'Welcher Bereich',
      'Der im Editor gewählte, sonst entscheiden die Wdh je Satz. Ändern sich mit dem Gewicht auch die Wdh, zählen die Wdh jeder Runde.',
    ],
    [
      'Was zählt',
      'Gemachte Sätze mit Gewicht oder mit Zusatz, der schwerer macht. Nur Körpergewicht, Bänder, Warm-up, Cool-down und freies Training zählen nicht.',
    ],
    [
      'Alle zusammen',
      'Ein Satz Thruster steht bei Squat und bei Push, in der Gesamtzahl nur einmal. Die Muster ergeben zusammen also mehr.',
    ],
  ] as readonly (readonly [string, string])[],
  extra: 'Was du anwählst, bietet der Editor an, wenn es am Ort da ist. Ein Band macht leichter, alles andere schwerer.',
  share: 'So viel deines Körpergewichts bewegst du: beim Pull-up alles, beim Push-up etwa 65 %.',
  oneRm: 'Das Gewicht, das genau einmal geht. Ist noch kein Bereich eingetragen, schlägt die App daraus alle vier vor.',
  oneRmExample: (weight: string) => `Beispiel: Vorschlag aus 1RM ${weight}`,
  direction: 'H ist horizontal, V vertikal. Es zählt, wohin die Arme im Verhältnis zum Oberkörper arbeiten, nicht zum Boden.',
  toward: { pushH: 'nach vorn', pushV: 'am Körper entlang', pullH: 'von vorn heran', pullV: 'am Körper entlang' },
  patternPoints: [
    [
      'Mehrere Muster',
      'Nur, wenn jeder Teil allein schon eine volle Übung wäre: Ein Thruster ist Squat und Push V. Jedes Muster zählt alle Wdh voll.',
    ],
    ['Beide Richtungen', 'Nimm die schwerere. Der Dip gilt als Push V, obwohl er auch die Brust fordert.'],
  ] as readonly (readonly [string, string])[],
  next: 'Aus deiner RPE wird ein Vorschlag, der beste steht links. Übernommen wird nur, was du antippst, und erst beim Speichern.',
  nextPoints: [
    [
      'Wie groß der Schritt ist',
      'Je weiter deine RPE vom Ziel weg war, desto größer: höchstens rund 4 % Gewicht je Stufe, bei Wdh ein Zehntel bis ein Fünftel.',
    ],
    [
      'Erst Wdh, dann Gewicht',
      'Wäre das nächste Gewicht ein zu großer Sprung, kommen erst mehr Wdh. Am Ende des Bereichs dann mehr Gewicht mit weniger Wdh.',
    ],
    [
      'Runden und Schema',
      'Eine Runde mehr oder 24-18-12 statt 21-15-9, wenn alles geschafft ist und die Gesamt-RPE höchstens 6 war. Weniger ab 9, wenn etwas fehlt.',
    ],
    [
      'Run, Row, SkiErg',
      'Die Strecke bleibt, das Ziel-Tempo ändert sich. Ohne Ziel-Tempo gibt es nur einen Vorschlag, wenn der Timer dein Tempo kennt.',
    ],
    [
      'Wo es gilt',
      'Wdh, Tempo, Runden und von Hand eingetragene Gewichte: in diesem Workout, auch an Tagen, für die es schon geplant ist. Gewichte aus einem Bereich: in allen Workouts.',
    ],
    ['Feste Workouts', 'Cindy, Murph und die anderen behalten ihre Wdh und Runden. In einer Kopie kannst du sie ändern.'],
  ] as readonly (readonly [string, string])[],
  /** Kategorien im Filter (E-319), mit denselben Grenzen, nach denen er sucht. */
  workoutCategories: {
    intro:
      'Folgt aus Übungen, Wdh und Timer, du trägst nichts ein. Ein Workout kann in mehreren stehen oder in keiner. Warm-up und Cool-down zählen nicht.',
    of: {
      hybrid: 'Laufen oder Ergometer und dazu andere Übungen, z.\u00a0B. 400 m Run und 21 KB Swings.',
      endurance: 'Nur Laufen oder Ergometer.',
      power: `Eher schwer: nur Übungen mit Gewicht, höchstens ${num(POWER.reps)} Wdh je Satz. Der Timer ist egal, z.\u00a0B. AMRAP 12 mit 5 Power Cleans.`,
      strength: `Für Maximalkraft: nur Übungen mit Gewicht, höchstens ${num(STRENGTH.reps)} Wdh je Satz und Pause dazwischen, z.\u00a0B. alle 3 Minuten 3 Deadlifts.`,
      bodyweight: 'Kein Gewicht in der Hand, auch mit Stange, Ringen oder Box.',
    } satisfies Record<Category, string>,
  },
  exerciseCategories: {
    intro: 'Wofür eine Übung gut ist. Sie kann in mehreren stehen oder in keiner.',
    of: {
      warmup: 'Leicht genug zum Aufwärmen, z.\u00a0B. Row oder Ring Row.',
      mobility: 'Für die Beweglichkeit, z.\u00a0B. Goblet Squat oder Good Morning.',
      skill: 'Braucht Technik und Übung, z.\u00a0B. Double Under oder Handstand Walk.',
      explosive: 'Schnell aus der Hüfte oder als Sprung, z.\u00a0B. KB Swing oder Box Jump.',
      grip: 'Fordert den Griff, z.\u00a0B. Farmer Carry oder Deadlift.',
      noJump: 'Alles ohne das Muster Jump.',
    } satisfies Record<CategoryFilter, string>,
  },
  estimateTitle: 'So schätzt die App',
  estimate: 'Aus der Menge und deinem Tempo wird die Arbeit. Dazu kommt, was du verschnaufst.',
  work: 'Arbeit',
  breath: 'Verschnaufen',
  tempo: 'Tempo',
  tempoText: 'Steht im Steckbrief jeder Übung, je Bereich eines. Dort änderst du es.',
  restText: (share: string) => `Zählt nur in For Time und AMRAP, zurzeit ${share} der Zeit. Einstellen kannst du ihn im Profil.`,
  amrap: 'AMRAP',
  amrapText: 'Hier steht die Zeit fest, geschätzt werden die Runden.',
  plannedSets: 'Je Bereich steht, wie viele Sätze mit Gewicht oder schwererem Zusatz du planst, gezählt wie im Fortschritt.',
  suggestHow: 'So wählt die App aus',
  suggestIntro: 'Die App sucht die beste Woche, nicht nur das beste Workout für einen Tag. Gemachtes und Geplantes zählt mit.',
  suggestRules: [
    ['Fehlende Muster', 'Zuerst zählt, was zum Wochenziel fehlt, mit genug Wdh. Ohne Ziele: jedes Muster einmal.'],
    ['Erholung', 'Gleiche Muster möglichst nicht an zwei Tagen hintereinander, nach harten Tagen leichter.'],
    ['Umfang', 'So viele Minuten wie dein Wochenziel, sonst so viel Belastung wie zuletzt.'],
    ['Keine großen Sprünge', 'Nicht viel länger und nicht viel mehr von einem Muster als in den letzten 30 Tagen.'],
    ['Abwechslung', 'Kurz, mittel und lang, andere Übungen, dasselbe Workout möglichst erst nach drei Wochen wieder.'],
    ['Deine Vorlieben', 'Gut bewertete und eigene Workouts eher. „Wieder machen? Nein“ und Pausiertes kommen nie.'],
  ] as readonly (readonly [string, string])[],
};

/** Steckbrief-Karte „Zusatz und Körpergewicht“ (E-157). */
export const BWT = {
  title: 'Zusatz',
  share: 'Körperanteil',
  shareUnit: '% des Körpergewichts',
  noBodyweight: 'Trag dein Körpergewicht im Profil ein, dann rechnet die App mit der Gesamtlast.',
  preview: (kg: string) => `= ${kg} gesamt mit deinem Körpergewicht von heute`,
  invalid: 'So bleibt keine Last übrig: weniger Hilfe wählen.',
  mode: 'Zusatz',
  modes: { bw: 'Nur BW', added: '+ Gewicht', assist: 'Hilfe' },
  kg: 'Zusatz',
  kgUnit: 'kg',
} as const;

export const GEAR_LABEL: Record<GearType, string> = {
  ...EQUIPMENT_LABEL,
  plates: 'Plates',
  loadingPin: 'Loading Pin',
  vest: 'Weight Vest',
  dipBelt: 'Dip Belt',
  backpack: 'Backpack',
  band: 'Resistance Band',
  custom: 'Eigenes Equipment',
};

/** Zusatz-Arten (E-163), englisch wie Equipment. */
export const EXTRA_LABEL: Record<ExtraType, string> = {
  dipBelt: 'Dip Belt',
  vest: 'Weight Vest',
  backpack: 'Backpack',
  carry: 'Carry',
  band: 'Resistance Band',
};

/** Was die Zusatz-Art unterscheidet, mit Beispiel (E-164). */
export const EXTRA_HINT: Record<ExtraType, string> = {
  dipBelt: 'Hängt am Gürtel, z. B. Pull-up, Dip',
  vest: 'Am Oberkörper, z. B. Push-up, Run',
  backpack: 'Auf dem Rücken, z. B. Step-up, Run',
  carry: 'In der Hand oder auf der Schulter, z. B. Lunge',
  band: 'Hilft, macht leichter, z. B. Pull-up',
};

/** Standard-Equipment (E-154), englisch. */
export const BUILTIN_LABEL: Record<Builtin, string> = { ...GEAR_LABEL, runSurface: 'Outdoor Run', treadmill: 'Treadmill' };

/** Deutscher Begriff klein unter dem englischen Namen in der Auswahl (E-154). */
export const BUILTIN_DE: Record<Builtin, string> = {
  kettlebell: 'Kettlebell',
  dumbbell: 'Kurzhantel',
  barbell: 'Langhantel',
  pullupBar: 'Klimmzugstange',
  rings: 'Ringe',
  jumpRope: 'Springseil',
  box: 'Box',
  wallBall: 'Wall Ball',
  medBall: 'Medizinball',
  slamBall: 'Slamball',
  sandbag: 'Sandsack',
  climbingRope: 'Kletterseil',
  ghd: 'Glute-Ham-Bank',
  parallettes: 'Parallettes',
  dipBar: 'Dip-Barren',
  rower: 'Rudergerät',
  airbike: 'Airbike',
  skiErg: 'Ski-Ergometer',
  bikeErg: 'Rad-Ergometer',
  sled: 'Schlitten',
  bench: 'Hantelbank',
  rack: 'Kniebeugenständer',
  runSurface: 'Lauffläche',
  treadmill: 'Laufband',
  loadingPin: 'Ladestange',
  vest: 'Gewichtsweste',
  dipBelt: 'Dip-Gürtel',
  backpack: 'Rucksack',
  band: 'Widerstandsband',
};

/** Die Wahl „Gewichte“ (E-166, ersetzt Schalter „Mit Gewichten“ und „Gewichtsart“). */
export const LOAD_KIND_LABEL: Record<LoadKind, string> = {
  none: 'Keine',
  fixed: 'Einzeln',
  plates: 'Scheiben je Seite',
  stack: 'Scheiben an einer Stelle',
  bands: 'Bänder',
};

/** Nur, wo der Name allein nicht reicht (E-164); „Keine“ braucht nichts. */
export const LOAD_KIND_HINT: Partial<Record<LoadKind, string>> = {
  fixed: 'Jedes Stück ein Gewicht, z. B. Kettlebell',
  plates: 'Stange mit Scheiben links und rechts, z. B. Barbell',
  stack: 'z. B. Loading Pin, Dip Belt',
  bands: 'Jedes Band zählt als kg-Wert',
};

/** Etablierte Bandfarben (E-155). */
export const BAND_COLOR_LABEL: Record<BandColor, string> = {
  yellow: 'Gelb',
  orange: 'Orange',
  red: 'Rot',
  black: 'Schwarz',
  purple: 'Lila',
  green: 'Grün',
  blue: 'Blau',
  gray: 'Grau',
};
export const bandName = (b: Band): string => b.name ?? (b.color ? BAND_COLOR_LABEL[b.color] : GEAR.band);

export const gearName = (g: Pick<Gear, 'name' | 'builtin' | 'type'>): string =>
  g.name ?? (g.builtin ? BUILTIN_LABEL[g.builtin] : GEAR_LABEL[g.type]);

/** „8–24 kg · 6 Stück“: Spanne und Stück insgesamt, kurz genug für jede Zeile (P-12). */
export function spanText(list: readonly WeightCount[]): string {
  if (!list.length) return GEAR.noWeights;
  const kgs = list.map((w) => w.kg);
  const lo = Math.min(...kgs);
  const hi = Math.max(...kgs);
  const pieces = list.reduce((n, w) => n + w.count, 0);
  return `${lo === hi ? num(lo) : `${num(lo)}–${num(hi)}`} kg · ${num(pieces)} Stück`;
}

/** Was es von einem Equipment an einem Ort gibt: „8–24 kg · 6 Stück“, „20 kg + 50 mm“ (ohne Leergewicht „50 mm“), bei einem Stück ohne Gewicht nichts. */
export function placeGearSummary(g: Gear, loc: Location): string {
  const l = g.load;
  if (l.kind === 'none') return g.count > 1 ? GEAR.piecesText(g.count) : '';
  if (l.kind === 'fixed' || l.kind === 'bands') return spanText(l.items);
  const src = l.own ? GEAR.ownPlates : (setFor(loc, g)?.name ?? GEAR.noPlates);
  return l.base ? `${kg(l.base)} + ${src}` : src;
}

/** „nutzbar als: Pull-up Bar · Rings“ bzw. „nutzbar als: keiner“ (E-152, E-155). */
const fitsLabel = (g: Pick<Gear, 'type' | 'also' | 'asExtra'>): string =>
  [...fitsOf(g).map(kindLabel), ...(g.asExtra ?? []).map((t) => EQ.asExtraValue(EXTRA_LABEL[t]))].join(' · ') || EQ.fitsNone;
export const fitsText = (g: Pick<Gear, 'type' | 'also' | 'asExtra'>): string => EQ.fitsSub(fitsLabel(g));

/** „12 Equipment · 1 Bedingung“. */
export function placeSummary(loc: Location): string {
  if (!loc.gear.length) return GEAR.noGear;
  const n = PLACES.equipCount(loc.gear.length);
  return loc.rules.length ? `${n} · ${PLACES.ruleCount(loc.rules.length)}` : n;
}

export const EQ = {
  title: 'Equipment',
  ownList: (n: number) => `Eigenes Equipment · ${num(n)}`,
  create: 'Eigenes Equipment anlegen',
  createShort: 'Anlegen',
  icon: 'Symbol',
  iconGeneric: 'Allgemein',
  name: 'Name',
  fits: 'Nutzbar als',
  fitsNone: 'keiner',
  fitsSub: (x: string) => `nutzbar als: ${x}`,
  fitsIntro: 'Übungen, die eines davon brauchen, können es nutzen.',
  fitsGroup: {
    weights: 'Freie Gewichte',
    support: 'Bank, Box, Rack',
    body: 'Körpergewicht',
    cardio: 'Ausdauer',
    extra: 'Zusatz',
    own: 'Eigenes',
  },
  extraGroupHint: 'Gewicht oder Hilfe bei Körpergewichtsübungen.',
  fitsLocked: (x: string) => `${x} bleibt als Standard-Equipment immer gewählt.`,
  fitsLockedOwn: 'Unter seinem eigenen Namen immer nutzbar.',
  asExtra: 'Als Zusatz',
  asExtraIntro: 'Im Editor bei Körpergewichtsübungen als Zusatz wählbar.',
  asExtraNoWeights: 'Wirkt erst mit Gewichten.',
  asExtraNone: 'nein',
  asExtraValue: (x: string) => `Zusatz ${x}`,
  kind: 'Gewichte',
  settings: (place: string) => `Einstellungen · nur ${place}`,
  kindChange: 'Gewichte ändern',
  kindAsk: 'Die eingetragenen Gewichte passen nicht zur neuen Wahl und werden verworfen.',
  dropAsk: (name: string) => `Bei „${name}“ sind schon Gewichte eingetragen. Abwählen verwirft sie.`,
  drop: 'Abwählen',
  nameInvalid: 'Bitte einen Namen eingeben (höchstens 40 Zeichen).',
} as const;

/** „Cap 20:00“ im Modulkopf und im Timer. */
export const capLabel = (sec: number): string => `Cap ${formatClock(sec * 1000, false)}`;

/** Tag im Monat aus „JJJJ-MM-TT“ („17“), für Tagesleisten und Raster. */
export const dayOfMonth = (iso: string): string => num(Number(iso.slice(8)));

export const PROFILE = {
  training: 'Training',
  bodyweight: 'Körpergewicht',
  bodyweightNone: 'nicht eingetragen',
  bodyweightHint: 'kg, gilt ab heute',
  places: 'Orte und Equipment',
  placesCount: (n: number) => (n === 0 ? 'noch kein Ort' : plural(n, 'Ort', 'Orte')),
  history: 'Verlauf',
} as const;

export const percent = (n: number): string => `${num(n)}\u00a0%`;

/** Pausenanteil im Profil (E-266). */
export const REST = {
  title: 'Pausenanteil',
  intro: 'So viel der Zeit verschnaufst du in For Time und AMRAP. Damit schätzt die App Dauer und Runden.',
  ways: [
    { value: 'auto', label: 'Aus Ergebnissen' },
    { value: 'fixed', label: 'Eigener Wert' },
  ],
  /** Woher der Wert kommt, neben ihm in der Zeile. */
  value: (n: number, from: 'fixed' | 'learned' | 'usual') =>
    `${percent(n)}, ${{ fixed: 'eigener Wert', learned: 'aus Ergebnissen', usual: 'üblich' }[from]}`,
  share: 'Anteil in %',
  missing: (n: number) =>
    `Noch ${n === 1 ? 'ein For Time oder AMRAP' : `${num(n)} For Times oder AMRAPs`}, dann rechnet die App mit deinem Wert.`,
  until: (n: number) => `Bis dahin mit ${percent(n)}, üblich für die meisten.`,
  from: (n: number) => `Mittlerer Wert der letzten ${num(n)} Ergebnisse:`,
  results: 'Ergebnisse',
} as const;

/** Weit weg oder lange her mit Jahr, sonst wäre „bis 3. Jan“ nicht eindeutig. */
const nearDay = (iso: string, today: string): string =>
  Math.abs(daysBetween(today, iso)) > 300 ? `${shortDate(iso)} ${iso.slice(0, 4)}` : shortDate(iso);

/** Übungen und Muster pausieren (E-286). */
export const PAUSE = {
  title: 'Pausiert',
  paused: 'pausiert',
  pause: 'Pausieren',
  activate: 'Aktivieren',
  activateFor: (name: string) => `${name} aktivieren`,
  /** `over`: ein Muster der Übung, das noch pausiert ist. */
  active: (over?: Pattern) => (over ? `noch über ${PATTERN_LABEL[over]} pausiert` : 'wieder aktiv'),
  value: (patterns: number, exercises: number) =>
    [patterns ? `${num(patterns)} Muster` : '', exercises ? plural(exercises, 'Übung', 'Übungen') : ''].filter(Boolean).join(' · ') ||
    'nichts',
  patterns: 'Bewegungsmuster',
  pick: (some: boolean) => (some ? 'Noch eins pausieren:' : 'Antippen pausiert ein Muster.'),
  exercises: 'Übungen',
  inDetail: (some: boolean) => `${some ? 'Weitere' : 'Übungen'} pausierst du in ihrem Steckbrief.`,
  /** „bis 10. Jan“, ohne Enddatum „seit 28. Dez“. */
  span: (p: Pause, today: string) => (p.until ? `bis ${nearDay(p.until, today)}` : `seit ${nearDay(p.from, today)}`),
  /** „bis 10. Jan · noch 14 Tage“. */
  spanLong(p: Pause, today: string): string {
    const left = p.until ? daysBetween(today, p.until) + 1 : 0;
    return `${this.span(p, today)} · ${left === 1 ? 'letzter Tag' : left ? `noch\u00a0${num(left)}\u00a0Tage` : 'ohne\u00a0Enddatum'}`;
  },
  /** Grund in der Übungsliste. */
  reason(p: Pause, today: string): string {
    return p.kind === 'pattern' ? `über ${PATTERN_LABEL[p.id]}, ${this.span(p, today)}` : this.span(p, today);
  },
  start: (name: string) => `${name} pausieren`,
  isPaused: (name: string) => `${name} ist pausiert`,
  effect: 'Wird nicht vorgeschlagen, bleibt aber wählbar.',
  affected: (n: number, p: Pattern) => `Betrifft ${plural(n, 'Übung', 'Übungen')}, z. B. ${PATTERN_EXAMPLES[p].join(', ')}.`,
  effectPattern: 'Keine Vorschläge, aber weiter wählbar.',
  goalEnds: 'Das Wochenziel entfällt, wenn die Pause bis Sonntag reicht.',
  /** Bei Push und Pull bleibt das Ziel, solange die andere Richtung aktiv ist. */
  goalStays: (other: Pattern) => `Das Wochenziel für ${FAMILY_LABEL[familyOf(other)]} bleibt und gilt für ${PATTERN_LABEL[other]}.`,
  howLong: 'Wie lange?',
  noEnd: 'Ohne Enddatum',
  noEndSub: 'bis du wieder aktivierst',
  weeks: (n: number) => plural(n, 'Woche', 'Wochen'),
  until: (iso: string) => `bis ${planDay(iso)}`,
  ownDate: 'Eigenes Datum',
  dateTitle: 'Pausieren bis einschließlich',
  earlier: 'Früher',
  later: 'Später',
  /** „Dezember – Januar“. */
  months: (first: string, last: string) => [...new Set([CAL.monthName(first), CAL.monthName(last)])].join(' – '),
  done: (name: string) => `${name} pausiert`,
  undone: (name: string, over?: Pattern) => `${name} ${PAUSE.active(over)}`,
  /** Hinweis im Briefing; bei einem Muster mit den Übungen, die es betrifft. */
  inWorkout(name: string, p: Pause, exercises: readonly string[], today: string): string {
    return `${this.isPaused(name)} ${this.span(p, today)}${p.kind === 'pattern' ? `: ${exercises.join(', ')}` : ''}`;
  },
  goal(p: Pause, today: string): string {
    return `pausiert ${this.span(p, today)}`;
  },
  only: (left: string, paused: string) => `nur ${left}, ${paused} ist pausiert`,
  /** Bescheid auf Heute. */
  ended: (names: readonly string[]) => `${allOf(names)} ${names.length === 1 ? 'ist' : 'sind'} wieder aktiv.`,
  ok: 'OK',
  ask: (name: string) => `${name} noch pausieren?`,
  asked(p: Pause, today: string): string {
    return `Pausiert ${this.span(p, today)}, ohne Enddatum.`;
  },
  keep: 'Weiter pausieren',
} as const;

/** Testdaten im Profil (E-241). */
export const TEST = {
  title: 'Testdaten',
  hint: 'Workouts, Pläne, Verlauf, Ziele und Orte zum Ausprobieren. Was du selbst angelegt hast, bleibt.',
  load: 'Testdaten laden',
  loading: 'Lädt …',
  loaded: (iso: string) => `Geladen am ${shortDate(iso)}.`,
  remove: 'Testdaten entfernen',
  removeTitle: 'Testdaten entfernen?',
  removeText: 'Auch was du daran geändert hast und Ergebnisse von Test-Workouts sind dann weg. Eigenes bleibt.',
  removeConfirm: 'Entfernen',
  loadError: 'Laden ging nicht:',
  removeError: 'Entfernen ging nicht:',
} as const;

/** Was sich im Profil einstellen lässt (E-199, E-200). */
export const SET = {
  timer: 'Timer',
  app: 'App',
  suggest: 'Vorschläge',
  suggestIn: 'In Planen',
  suggestModes: [
    { value: 'goal', label: 'Bis Wochenziel' },
    { value: 'free', label: 'Freie Tage' },
    { value: 'off', label: 'Aus' },
  ],
  suggestHint: {
    goal: 'So viele, wie zum Ziel der Einheiten fehlen.',
    free: 'An jedem freien Tag einer.',
    off: 'Planen zeigt keine Vorschläge.',
  } satisfies Record<SuggestMode, string>,
  suggestDays: 'An diesen Tagen',
  suggestMax: 'Dauer',
  leadIn: 'Vorlauf',
  leadInUnit: 'Sekunden bis zum Start',
  holdPrep: 'Vorbereitung',
  holdPrepUnit: 'Sekunden vor Zeit-Übungen wie Plank',
  theme: 'Darstellung',
  themes: [
    { value: 'auto', label: 'System' },
    { value: 'light', label: 'Hell' },
    { value: 'dark', label: 'Dunkel' },
  ],
  themeAuto: 'Wie am Handy oder PC eingestellt.',
  timerColors: 'Farben',
  timerColorPairs: [
    { value: 'blue', label: 'Blau' },
    { value: 'greenRed', label: 'Grün und Rot' },
  ],
  timerColorsHint: {
    blue: 'Arbeit blau, Pause dunkel.',
    greenRed: 'Arbeit grün, Pause rot.',
  } satisfies Record<TimerColors, string>,
  sound: 'Klänge',
  sounds: [
    { value: 'off', label: 'Aus' },
    { value: 'quiet', label: 'Leise' },
    { value: 'normal', label: 'Normal' },
    { value: 'loud', label: 'Laut' },
  ],
  finalPush: 'Endspurt',
  finalPushHint: 'Klopfen 10 Sekunden vor Ende der Arbeit',
  soundOff: 'Die Klänge sind aus.',
  vibration: 'Vibration',
  vibrationHint: 'Bei jedem Tipp, bei Start, Wechsel und Ende',
  calendar: 'Kalender öffnet mit',
  calendars: [
    { value: 'woche', label: 'Woche' },
    { value: 'monat', label: 'Monat' },
    { value: 'planen', label: 'Planen' },
  ],
} as const;

export const PLACES = {
  title: 'Orte und Equipment',
  sub: 'Jeder Ort hat sein eigenes Equipment. Ein Workout nutzt die Gewichte seines Ortes.',
  empty: 'Noch kein Ort. Lege den Ort an, an dem du meistens trainierst.',
  create: 'Ort anlegen',
  name: 'Name des Ortes',
  namePlaceholder: 'z. B. Home Gym',
  rename: 'Umbenennen',
  copy: 'Kopieren',
  copyOf: (name: string) => copyName(name, 40),
  remove: 'Ort löschen',
  removeAsk: (name: string) =>
    `„${name}“ mit Equipment, Scheiben und Bedingungen löschen? Workouts mit diesem Ort haben danach keinen Ort.`,
  notFound: 'Diesen Ort gibt es nicht mehr.',
  toList: 'Zu den Orten',
  withWeights: (n: number) => `Mit Gewichten · ${num(n)}`,
  withoutWeights: (n: number) => `Ohne Gewichte · ${num(n)}`,
  equipCount: (n: number) => `${num(n)} Equipment`,
  noGear: 'Noch kein Equipment. Wähle aus, was es hier gibt.',
  select: 'Equipment auswählen',
  sets: 'Hantelscheiben',
  setsNone: 'Noch keine Hantelscheiben. Equipment mit Scheiben nutzt dann nur eigene.',
  setCreate: 'Scheiben-Satz anlegen',
  setName: 'Name oder Durchmesser',
  setDiameters: ['50 mm', '30 mm', '25 mm'] as readonly string[],
  setExists: 'Diesen Satz gibt es hier schon.',
  rules: 'Bedingungen',
  ruleTitle: 'Nur eins gleichzeitig',
  ruleNone: 'Geht etwas nicht gleichzeitig, z. B. aus Platzgründen? Lege dafür eine Bedingung an.',
  ruleCreate: 'Bedingung anlegen',
  ruleEdit: 'Bedingung ändern',
  ruleHint: 'Nur eins gleichzeitig: Workouts, die zwei davon brauchen, sind hier nicht machbar.',
  ruleMin: 'Mindestens 2 wählen.',
  ruleRemove: 'Bedingung löschen',
  ruleSave: 'Anlegen',
  ruleCount: (n: number) => plural(n, 'Bedingung', 'Bedingungen'),
  ruleTooFew: 'Eine Bedingung geht erst ab zwei Stück Equipment.',
  apply: 'Übernehmen',
} as const;

export const GEAR = {
  /** Name des Feldes für Vorleser: „Anzahl 16 kg“. */
  countOf: (what: string) => `Anzahl ${what}`,
  noWeights: 'noch keine Gewichte',
  noGear: 'noch kein Equipment',
  noPlates: 'keine Scheiben',
  ownPlates: 'eigene Scheiben',
  weight: 'Gewicht',
  ownPlatesTitle: 'Eigene Scheiben',
  bands: 'Bänder',
  count: 'Anzahl',
  pieces: 'Anzahl Stück',
  piecesText: (n: number) => `${num(n)} Stück`,
  addWeight: 'Gewicht',
  addTitle: 'Gewichte hinzufügen',
  addSingle: 'Einzeln',
  addRange: 'Von–bis',
  addLabel: 'Gewicht in kg',
  addFrom: 'Von kg',
  addTo: 'Bis kg',
  addStep: 'Schritt kg',
  addButton: 'Hinzufügen',
  addSingleHint: 'Hinzufügen, dann das nächste eintippen.',
  addAdded: (w: string) => `Hinzugefügt: ${w}`,
  addPreview: (list: string, n: number) => `${list} (${num(n)} Gewichte)`,
  addInvalid: 'Bitte ein Gewicht über 0 und bis 500 kg eingeben.',
  addRangeInvalid: 'Von, bis und Schritt prüfen (höchstens 60 Gewichte, bis 500 kg).',
  addCount: 'Anzahl je Gewicht',
  removeItem: (w: string) => `${w} entfernen`,
  base: 'Leergewicht',
  baseHint: 'zählt zur Last',
  stepPlates: 'Je Seite eine Scheibe: der Schritt ist zwei kleinste Scheiben.',
  band: 'Band',
  addBand: 'Band',
  bandAdd: 'Band hinzufügen',
  bandEdit: 'Band ändern',
  bandColor: 'Farbe',
  bandName: 'Name',
  bandNameHint: 'leer = Farbe',
  bandKg: 'Zählt als kg',
  bandCounts: (w: string) => `zählt als ${w.replace(' ', '\u00a0')}`,
  bandInvalid: 'Bitte „zählt als“ über 0 und bis 500 kg eingeben.',
  combine: 'Bänder kombinierbar',
  combineOn: 'mehrere Bänder zugleich, ihre Werte zählen zusammen',
  combineOff: 'immer nur ein Band',
  source: 'Scheiben',
  sourceOwn: 'eigene',
  noSetsHint: 'Dieser Ort hat noch keine Hantelscheiben.',
  possible: 'Mögliche Last',
  lightest: 'Leichteste Last',
  step: 'Kleinster Schritt',
  heaviest: 'Schwerste Last',
  nothingYet: 'Noch keine Last möglich: Gewichte oder Scheiben eintragen.',
  rounding: 'Rundung',
  roundingDown: 'Abrunden',
  roundingUp: 'Aufrunden',
  roundingHint: {
    down: 'Schwerstes Gewicht bis zum Ziel.',
    up: 'Leichtestes Gewicht ab dem Ziel.',
  },
  remove: 'Vom Ort entfernen',
  removeAsk: (name: string) => `„${name}“ von diesem Ort entfernen? Eingetragene Gewichte und Bedingungen mit diesem Equipment fallen weg.`,
  notFound: 'Dieses Equipment ist an diesem Ort nicht ausgewählt.',
  setTitle: 'Hantelscheiben',
  setHint: 'Anzahl = Stück insgesamt. Gilt nur für diesen Ort.',
  setRemove: 'Satz löschen',
  setRemoveAsk: (name: string) => `„${name}“ löschen? Equipment, das ihn nutzt, nimmt dann den Standard-Satz.`,
  setNotFound: 'Diesen Scheiben-Satz gibt es nicht mehr.',
  done: 'Fertig',
} as const;

export const FORMAT_KIND_LABEL: Record<FormatKind, string> = {
  forTime: 'For Time',
  amrap: 'AMRAP',
  everyX: 'EMOM / EXMOM',
  intervals: 'Intervalle',
  rest: 'Pause',
  amrapUntilCap: 'AMRAP in der Restzeit',
};

const ends = (s: readonly number[]) => `${s.slice(0, 3).map(num).join('-')} … ${num(s.at(-1) ?? 0)}`;
/** Mengen je Stufe, „21-15-9“; bei einer Leiter mit gleichem Schritt sagt „1-2-3 … 20“ dasselbe kürzer (E-254). */
export function sequence(s: readonly number[]): string {
  const step = (s[1] ?? 0) - (s[0] ?? 0);
  const even = step !== 0 && s.every((v, i) => i === 0 || v - (s[i - 1] ?? 0) === step);
  return even && s.length > 5 ? ends(s) : s.map(num).join('-');
}
/** Schema im Titel eines Moduls im Editor; ab zehn Stufen immer kurz, denn bei der Übung steht es ganz. */
export const shortSchema = (s: readonly number[]): string => (s.length < 10 ? sequence(s) : ends(s));
/** Mengen einer Übung in jeder Stufe des Schemas. */
const amounts = (e: Entry, m: Module) => sequence((m.schema ?? []).map((_, i) => resolveDose(e, m, i + 1).value ?? 0));

/** Titel eines Moduls im Editor: „Tabata 8 × 20/10“, „For Time · 5 Runden“; die Cap steht rechts, das Schema daneben. */
export function editorTitle(m: Module): string {
  const f = m.format;
  if (f.kind === 'intervals')
    return `${f.workSec === 20 && f.restSec === 10 && !f.stepSec ? 'Tabata' : FORMAT_KIND_LABEL.intervals} ${formatLabel(f)}`;
  if (f.kind !== 'forTime') return formatLabel(f);
  return m.schema?.length || f.rounds === 1 ? FORMAT_KIND_LABEL.forTime : `${FORMAT_KIND_LABEL.forTime} · ${ED.roundsCount(f.rounds)}`;
}

/** Eigener Titel, der mehr sagt als der Timer. */
export const ownTitle = (m: Module): string => (m.title === shortTitle(m.format) ? '' : m.title);

/** Kurzer Modultitel, wenn keiner eingetragen ist (Timer-Kopfzeile „Rolle · Titel“). */
export function shortTitle(f: Format): string {
  if (f.kind === 'intervals' && f.workSec === 20 && f.restSec === 10 && f.rounds === 8 && !f.stepSec) return 'Tabata';
  if (f.kind === 'everyX') return formatLabel(f).split(' × ')[0] ?? 'EMOM';
  return FORMAT_KIND_LABEL[f.kind];
}

/** Übung mit fester Seite wie im Timer: „Single Arm KB Press · L“; „nacheinander“ sind zwei Zeilen (E-128). */
export const sidedName = (e: Entry) => (e.side ? `${e.name}\u00a0·\u00a0${e.side}` : e.name);
/** Dieselbe Übung neben ihrer Menge im Ergebnis: „40 KB Snatch · je Seite“ (E-031). */
export const doneName = (e: Entry) => (e.sides ? `${e.name}\u00a0· ${PER_SIDE}` : sidedName(e));

/** Menge mit Einheit: „45“ (Wdh), „400 m“. */
export const amountOf = (measure: Measure, n: number): string => (measure === 'reps' ? num(n) : `${num(n)} ${MEASURE_UNIT[measure]}`);

const MEASURE_UNIT: Record<Measure, string> = { reps: 'Wdh', seconds: 's', calories: 'cal', meters: 'm' };

const MAX_TIME = 'Max Zeit';
/** In Intervallen gibt der Timer die Haltezeit vor (B-107). */
export const setsTime = (e: Entry, m: Module): boolean => e.measure === 'seconds' && m.format.kind === 'intervals';
/** Die Haltezeiten aller Stufen: „20“, „60-45-30“ (E-265). */
const setTimes = (m: Module): string => (m.format.kind === 'intervals' ? sequence(workSteps(m.format)) : '');

/** Dosis eines Eintrags im Editor: „21-15-9 Wdh“, „× 2 → 42-30-18“, „200 m je Runde“, „Max Wdh“ (Entwurf S-Editor). */
export function entryDoseLabel(e: Entry, m: Module): string {
  const unit = MEASURE_UNIT[e.measure];
  const d = e.dose;
  if (setsTime(e, m)) return `${setTimes(m)} ${unit}`;
  if (d.mode === 'max') return e.measure === 'seconds' ? MAX_TIME : `Max ${unit}`;
  if (d.mode === 'fixed') return `${num(d.value)} ${unit}${m.schema?.length && !e.insert ? ' je Runde' : ''}`;
  const seq = amounts(e, m);
  if (!seq) return `Schema ${unit}`;
  return d.factor === 1 ? `${seq} ${unit}` : `× ${num(d.factor)} → ${seq}`;
}

export const minutes = (sec: number) => `${Math.max(1, Math.round(sec / 60))} min`;

/** „Do 24. Dez“. */
export const planDay = (iso: string) => CAL.dayHead(iso, weekdayIndex(iso), false);

export const ED = {
  ladder: '1 bis 10',
  deathBy: 'Death By',
  target: 'Ziel-Tempo',
  targetNone: 'Ohne',
  targetValue: 'Ziel',
  title: 'Workout bauen',
  save: 'Speichern',
  undo: 'Rückgängig',
  redo: 'Wiederholen',
  name: 'Name des Workouts',
  namePlaceholder: 'Name des Workouts',
  draftSaved: 'Entwurf gesichert',
  saved: 'in der Bibliothek',
  /** Geplantes Workout nur für einen Tag (E-183). */
  planTitle: (iso: string) => `Für ${planDay(iso)}`,
  planSame: 'wie das Original',
  planDiffers: 'weicht vom Original ab',
  takeOver: 'Ins Original übernehmen',
  takeOverAsk: (n: string) =>
    `„${n || 'Ohne Namen'}“ in der Bibliothek wird durch diese Fassung ersetzt. Andere geplante Tage und der Verlauf bleiben.`,
  takeOverYes: 'Übernehmen',
  modules: (n: number) => plural(n, 'Modul', 'Module'),
  noPlace: 'kein Ort',
  placeTitle: 'Ort für dieses Workout',
  placeNone: 'Kein Ort',
  placeNoneSub: 'ohne Rundung, alles machbar',
  placeHint: 'Mit Ort rechnen Lasten mit den Gewichten dort.',
  placeSetup: 'Orte legst du unter Profil › Orte und Equipment an.',
  missingAt: (list: string) => `Am Ort fehlt: ${list}`,
  ruleAt: (list: string) => `Nur eins gleichzeitig: ${list}`,
  addModule: 'Modul',
  addEntry: 'Übung',
  start: 'Starten',
  estimate: (sec: number) => `≈ ${minutes(sec)}`,
  /** Dauer eines Moduls: Was die Uhr vorgibt, ist keine Schätzung (B-188). */
  moduleTime: (m: Module, sec: number) => (isFixedTime(m) ? minutes(sec) : `≈ ${minutes(sec)}`),
  pickTitle: 'Übung hinzufügen',
  /** Fuß der Übungsauswahl, die für mehrere Übungen offen bleibt (E-186). */
  picked: (n: number, last: string) => `${num(n)} hinzugefügt, zuletzt ${last}`,
  /** Stellen einer Übung im Modul: „1 · 3“, ab vier nur noch wie oft („5×“), damit die Zeile schmal bleibt. */
  pickedShort: (places: readonly number[]) => (places.length > 3 ? `${num(places.length)}×` : places.map(num).join(' · ')),
  /** Für Vorleser an einer Übung, die schon im Modul steht. */
  pickedAt: (places: readonly number[]) => `im Modul an Stelle ${places.map(num).join(', ')}`,
  moduleTitle: 'Modul',
  role: 'Rolle',
  easyRole: 'Zählt zur Dauer, aber nicht zu den Mustern.',
  format: 'Timer',
  rounds: 'Runden',
  roundsFromSchema: 'aus dem Schema',
  roundRest: 'Pause zwischen den Runden',
  /** Unter den Übungen in Editor und Briefing (E-186). */
  roundRestLabel: (sec: number) => `Zwischen den Runden: Pause ${min(sec)}`,
  cap: 'Time Cap',
  capMin: 'Cap in Minuten',
  duration: 'Dauer in Minuten',
  every: 'Alle … Sekunden',
  work: 'Arbeit in Sekunden',
  /** Arbeit je Runde (E-265). */
  workStep: 'Arbeit je Runde',
  workWays: { same: 'Gleich', up: 'Länger', down: 'Kürzer' },
  workBy: 'Sekunden je Runde',
  workTimes: (secs: readonly number[]) => `${sequence(secs)} s`,
  stages: 'Stufen',
  /** Eine Stufe hat jede Übung einmal, „nacheinander“ je Seite. */
  stageRounds: (rounds: number) => `Je Stufe jede Übung einmal: ${num(rounds)} Runden.`,
  rest: 'Pause in Sekunden',
  skipLastRest: 'Letzte Pause weglassen',
  schema: 'Schema für alle Übungen',
  schemaHint: 'z. B. 21-15-9; jede Übung liest es in ihrer Einheit',
  schemaNone: 'kein Schema',
  schemaOff: 'Ohne',
  schemaInvalid: 'Zahlen mit Bindestrich, z. B. 21-15-9 (höchstens 50 Stufen).',
  ownTitle: 'Eigener Titel',
  ownTitleHint: 'leer = Name des Timers',
  transition: 'Zwischen den Modulen',
  /** Übergang als Taste zwischen zwei Modulen: „Pause 1:00“. */
  transitionLabel: (t: Transition) =>
    t.kind === 'direct' ? 'direkt weiter' : `${t.kind === 'rest' ? 'Pause' : 'Countdown'} ${min(t.sec)}`,
  transitionKinds: { direct: 'Direkt', rest: 'Pause', countdown: 'Countdown' },
  transitionSec: 'Sekunden',
  up: 'Nach oben',
  down: 'Nach unten',
  duplicate: 'Duplizieren',
  remove: 'Entfernen',
  done: 'Fertig',
  dose: 'Dosis',
  doseModes: { schema: 'Schema', factor: '× Faktor', fixed: 'Eigene', max: 'Max' },
  value: 'Je Runde',
  factor: 'Faktor',
  measure: 'Einheit',
  load: 'Arbeitsgewicht',
  loadNone: 'Ohne',
  loadBody: BW,
  extra: 'Zusatz',
  extraNone: 'Ohne',
  extraGear: 'Equipment',
  extraKg: (kind: 'added' | 'assist') => (kind === 'added' ? 'Zusatzgewicht' : 'Hilfe'),
  kg: 'Gewicht',
  kgUnit: 'Gewicht in kg',
  /** Gewicht je Runde (E-262). */
  ramp: 'Gewicht je Runde',
  rampWays: { same: 'Gleich', up: 'Schwerer', down: 'Leichter' },
  rampKg: 'kg je Runde',
  rampRounded: (place: string) => `Gerundet auf Gewichte am Ort ${place}.`,
  entryNote: 'Notiz',
  entryNoteHint: 'nur für dieses Workout',
  sides: 'Seiten',
  /** „Seite je Runde“ mit ungerader Zahl (E-127). */
  oddSides: (n: number) => (n === 1 ? 'Nur einmal dran: rechts fehlt.' : `${num(n)}-mal dran: links einmal öfter als rechts.`),
  /** Zeit-Übung im Intervall (B-107): „20 s, so lange wie die Arbeit im Intervall“. */
  setTime: (dose: string) => `${dose}, so lange wie die Arbeit im Intervall`,
  turns: 'Im Wechsel',
  turnsHint: 'je Fenster eine Übung statt alle',
  /** Intervalle (E-184) und EMOM im Wechsel (E-255) mit mehreren Übungen. */
  takeTurns: (rounds: number, rows: number) => {
    const each = Math.floor(rounds / rows);
    const rest = rounds % rows;
    const first = rest === 1 ? 'die erste' : `die ersten ${num(rest)}`;
    if (!each) return `Reihum: nur ${first} von ${num(rows)} ${rest === 1 ? 'kommt' : 'kommen'} dran.`;
    if (!rest) return `Reihum: jede Übung ${num(each)}×.`;
    const others = rows - rest === 1 ? 'die andere' : 'die anderen je';
    return `Reihum: ${first}${rest === 1 ? '' : ' je'} ${num(each + 1)}×, ${others} ${num(each)}×.`;
  },
  /** Der Schnitt eines Schemas steht mit einer Stelle da und nie aufgerundet: 6,5 sind Heavy, 7 wären es nicht (B-323). */
  rangeMismatch: (reps: number, fits: string, chosen: string) =>
    `${num(Math.floor(reps * 10) / 10)} Wdh passen zu ${fits}, nicht zu ${chosen}.`,
  takeRange: (r: string, kg?: string) => (kg ? `${r} nehmen · ${kg}` : `${r} nehmen`),
  empty: 'Noch keine Übung. Ohne Übungen läuft das Modul als reiner Timer.',
  problemsTitle: 'Zum Starten fehlt noch',
  problem: {
    noName: 'ein Name für das Workout',
    noModules: 'mindestens ein Modul',
    noEntries: 'Übungen im For-Time-Modul (es endet erst, wenn die letzte Runde geschafft ist)',
    noCap: '„AMRAP in der Restzeit“ braucht direkt davor ein For Time mit Cap',
    schemaWithoutSchema: 'ein Schema im Modul, weil eine Übung dem Schema folgt',
  },
  newWorkout: 'Neues Workout',
  copyName: (n: string) => copyName(n, 80),
  copyWorkout: 'Workout kopieren',
  draft: 'Entwurf',
  removeWorkout: 'Workout löschen',
  removeAsk: (n: string) => `„${n || 'Ohne Namen'}“ löschen? Pläne und Verlauf bleiben. Das lässt sich nicht rückgängig machen.`,
  removeYes: 'Löschen',
  roundsCount: (n: number) => plural(n, 'Runde', 'Runden'),
  untitled: 'Ohne Namen',
  notFound: 'Dieses Workout gibt es nicht mehr.',
  note: 'So läuft es gut',
  notePlaceholder: 'Plan, Strategie, Hinweise (optional)',
  balance: 'Bilanz',
  balanceHint: 'Geschätzt aus Timer und Tempo.',
  balanceEmpty: 'Noch keine Übung mit Bewegungsmuster.',
  balanceEasy: 'Ohne Warm-up und Cool-down.',
  library: 'Bibliothek',
  searchKey: '/ zum Suchen',
  libHint: (into?: string) =>
    into
      ? `Ziehen an eine Stelle; Klick oder Enter fügt in „${into}“ ein.`
      : 'Ziehen an eine Stelle; Klick fügt ein neues Modul mit der Übung an.',
  entries: (n: number) => plural(n, 'Übung', 'Übungen'),
  briefingStart: 'Briefing und Start',
  keys: 'Alt+↑/↓ verschiebt · Entf löscht · Strg+Z rückgängig, Strg+Umschalt+Z wiederholt · / sucht',
  text: 'Als Text',
  textTitle: 'Workout als Text',
  textHint: 'Z. B. „AMRAP 20“, darunter „15x KB Swing w/ 24kg“. „Rückgängig“ nimmt das Übernehmen zurück.',
  textPreview: (modules: number, entries: number, unknown: number) =>
    `${plural(modules, 'Modul', 'Module')} · ${plural(entries, 'Übung', 'Übungen')}${unknown ? ` · ${num(unknown)} unbekannt` : ''}`,
  textUnknown: (line: number, name: string, similar: boolean) =>
    `Zeile ${num(line)}: „${name}“ kenne ich nicht.${similar ? ' Meintest du …' : ''}`,
  textUnread: (line: number, text: string) => `Zeile ${num(line)}: „${text}“ fehlt im Workout.`,
  textApply: 'Übernehmen',
  copy: 'Kopieren',
  copied: 'Kopiert',
  copyError: 'Kopieren ging nicht:',
} as const;

/** Einschub: alle X Minuten eine Übung, während das Modul weiterläuft (E-264). */
export const INSERT = {
  title: 'Wann',
  when: { round: 'In jeder Runde', insert: 'Alle X Minuten' },
  step: 'Alle (min)',
  value: 'Je Einschub',
  hint: ({ everySec }: Insert) => `Erster Einschub nach ${min(everySec)}. Die Uhr läuft weiter.`,
  /** „alle 4:00“ in Editor, Briefing, Ablauf und Danach. */
  every: ({ everySec }: Insert) => `alle\u00a0${min(everySec)}`,
  /** Unter dem Namen im Timer. */
  row: ({ everySec }: Insert) => `Einschub, alle\u00a0${min(everySec)}`,
  now: 'jetzt',
  /** „Seite je Runde“: Hier wechselt sie mit jedem Einschub. */
  sides: 'Seite je Einschub',
} as const;

/** Menge wie am Whiteboard: Wdh ohne Einheit („21-15-9“, „8“), sonst mit („200 m“, „30 s“). */
export function boardDose(e: Entry, m: Module): string {
  const d = e.dose;
  const unit = e.measure === 'reps' ? '' : ` ${MEASURE_UNIT[e.measure]}`;
  if (setsTime(e, m)) return `${setTimes(m)}${unit}`;
  if (d.mode === 'max') return e.measure === 'seconds' ? MAX_TIME : `Max${unit}`;
  if (d.mode === 'fixed') return `${num(d.value)}${unit}`;
  const seq = amounts(e, m);
  return seq ? `${seq}${unit}` : '–';
}

/** Übungen eines Moduls in einer Zeile: „15 KB Swing 24 kg · 10 Push-up“. Wdh genau nach Schema stehen schon in `moduleHead`. */
export const entriesLine = (m: Module): string =>
  m.entries
    .map((e) => {
      const dose = e.measure === 'reps' && e.dose.mode === 'schema' && e.dose.factor === 1 && m.schema?.length ? '' : boardDose(e, m);
      return [dose, e.name, e.side && `(${SIDE[e.side]})`, loadLabel(e, m), e.insert && INSERT.every(e.insert)].filter(Boolean).join(' ');
    })
    .join(' · ');

/** Was in einem Modul steckt, für Listen: „For Time · 3 Runden · 8 Goblet Squat 12 kg · 30 s Plank“ (E-285). */
export const moduleLine = (m: Module): string =>
  [editorTitle(m), m.schema?.length ? shortSchema(m.schema) : '', entriesLine(m)]
    .filter(Boolean)
    .join(' · ')
    // „12 kg“ bricht nicht um, und keine Zeile beginnt mit „·“ (P-12).
    .replace(/ (?=·|(?:kg|cal|m|s)\b)/g, '\u00a0');

/** „Kettlebell 16 · 24 kg“, „Weste 10 kg“, „Strecke 200 m“. */
export function needLabel(n: Need): string {
  if (n.equipment === undefined) return `Strecke ${num(n.meters ?? 0)} m`;
  const kgs = n.loads.flatMap((l) => (l.kg === undefined ? [] : [`${l.count && l.count > 1 ? `${l.count} × ` : ''}${num(l.kg)}`]));
  return kgs.length ? `${n.equipment} ${kgs.join(' · ')} kg` : n.equipment;
}

export const BR = {
  placeTitle: 'Ort für diesen Start',
  placeHint: 'Gilt nur für diesen Start; das Workout behält seinen Ort.',
  flow: 'Ablauf',
  plan: 'So läuft es gut',
  ready: 'Bereitlegen',
  readyCount: (done: number, all: number) => `${done} von ${all}`,
  firstIn: (role: string) => `erst im ${role}`,
  perRound: 'je Runde',
  timerOnly: 'nur Timer, ohne Übungen',
  afterwards: (t: Transition) => (t.kind === 'direct' ? 'dann direkt' : `dann ${t.kind === 'rest' ? 'Pause' : 'Countdown'} ${min(t.sec)}`),
  rounds: (n: number) => {
    const k = Math.max(1, Math.round(n));
    return `≈ ${plural(k, 'Runde', 'Runden')}`;
  },
  adjust: 'Anpassen',
  replan: 'Umplanen',
  plannedFor: (iso: string, today: boolean) => `Geplant für ${today ? 'heute, ' : ''}${planDay(iso)}`,
  start: 'Starten',
  notFound: 'Dieses Workout gibt es nicht mehr.',
} as const;
