import { daysBetween } from '../core/calendar/dates';
import { fitsOf } from '../core/equipment/catalog';
import { bandsFor, type ExtraType, extraGear } from '../core/equipment/extra';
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
  NO_GEAR,
  setFor,
  type WeightCount,
} from '../core/equipment/location';
import type { EditProblem } from '../core/library/edit';
import {
  type Equipment,
  type Exercise,
  isOwnKind,
  type Kind,
  ownName,
  type Pattern,
  type PatternFamily,
  type TempoMeasure,
} from '../core/library/exercise';
import { type PaceUnit, toPace } from '../core/rules/pace';
import { RANGE_REPS, type Range } from '../core/rules/ranges';
import { type ResolvedDose, resolveDose, roundSide } from '../core/timer/dose';
import type { Segment } from '../core/timer/engine';
import { formatClock } from '../core/timer/format';
import type { Entry, Format, Load, Measure, Module, Side, SideFlow, TempoKind, Transition } from '../core/timer/model';
import type { Need } from '../core/workout/balance';
import { extraOf, type FormatKind, roundingAt } from '../core/workout/edit';
import type { WorkoutSource } from '../core/workout/find';
import type { Usage } from '../core/workout/history';
import { EQUIP_LABEL_MAX } from '../core/workout/schema';

// Alle Oberflächentexte an einem Ort (Doku 16, Ordnerstruktur).

const UNIT: Record<ResolvedDose['measure'], string> = { reps: '', seconds: ' s', calories: ' Cal', meters: ' m' };

/** Zahl vor dem Übungsnamen, z. B. „21“, „200 m“, „Max Cal“. */
export function doseLabel(d: ResolvedDose): string {
  if (d.value === undefined) return d.measure === 'reps' ? 'Max' : `Max${UNIT[d.measure]}`;
  return `${d.value}${UNIT[d.measure]}`;
}

const min = (sec: number) => formatClock(sec * 1000, false);

const BW = 'BW';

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
  if (loc && load?.kg === undefined && load?.want !== undefined && extraOf(load))
    return `Ziel ${BW} ${load.kind === 'assist' ? '−' : '+'} ${num(load.want)} kg · ${loc.name} hat keinen passenden Zusatz: nur ${BW}`;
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

/** Feste Seite einer Zeile (aus „nacheinander“, E-128) oder die Seite der Runde bei „Seite je Runde“. */
export function entrySide(entry: Entry, round: number): Side | undefined {
  return entry.side ?? (entry.sides === 'perRound' ? roundSide(round) : undefined);
}

/** Seite unter dem Namen (E-028, E-127, E-128): „Links“, „Rechts“ oder „je Seite, abwechselnd“. */
export function sideLabel(entry: Entry, round: number): string | undefined {
  const side = entrySide(entry, round);
  if (side) return SIDE[side];
  return entry.sides === 'alternating' ? 'je Seite, abwechselnd' : undefined;
}

/** Name eines Schritts für Timer ohne Übungen (E-124), z. B. „Work“, „Rest“, „Runde 3“. */
export function stepLabel(seg: Segment, m: Module | undefined): string {
  if (seg.kind === 'prep') return 'Vorbereitung';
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

export function formatLabel(f: Format): string {
  switch (f.kind) {
    case 'forTime':
      return f.capSec ? `For Time · Cap ${min(f.capSec)}` : 'For Time';
    case 'amrap':
      return `AMRAP ${min(f.durationSec)}`;
    case 'amrapUntilCap':
      return 'AMRAP in der Restzeit';
    case 'everyX':
      // Nur volle Minuten heißen EXMOM; sonst „Alle 1:30 × 10“.
      if (f.intervalSec === 60) return `EMOM × ${f.rounds}`;
      return f.intervalSec % 60 === 0 ? `E${f.intervalSec / 60}MOM × ${f.rounds}` : `Alle ${min(f.intervalSec)} × ${f.rounds}`;
    case 'intervals':
      return `${f.rounds} × ${f.workSec}/${f.restSec}`;
    case 'rest':
      return `Pause ${min(f.durationSec)}`;
  }
}

export function moduleHeading(m: Module): string {
  return `${m.role} · ${m.title}`;
}

export const T = {
  start: 'Starten',
  resume: 'Fortsetzen',
  discard: 'Verwerfen',
  running: 'Workout läuft noch',
  prep: 'Gleich geht’s los',
  rest: 'Pause',
  next: 'Gleich',
  pause: 'Pause',
  continue: 'Weiter',
  complete: 'Fertig',
  roundDone: 'Runde fertig',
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
  round: 'Runde',
  of: 'von',
  capped: 'Cap erreicht',
  endedEarly: 'vorzeitig beendet',
  rounds: 'Runden',
  more: 'Mehr',
  undo: 'Runde zurück',
  inPrep: 'in',
  undoLast: 'Letzte Runde zurücknehmen',
  close: 'Schließen',
  clock: 'Uhr',
  schema: 'Schema',
  roundList: 'Übungen dieser Runde',
  roundOf: (r: number, all: number) => `Runde ${num(r)} von ${num(all)}`,
  roundN: (r: number) => `Runde ${num(r)}`,
} as const;

// „Danach“ (Meilenstein 3, E-085, E-145).
export const DA = {
  fromTimer: 'aus dem Timer',
  extraReps: '+ Wdh',
  roundsDone: (done: number, all: number) => `${num(done)}/${num(all)}`,
  scale: 'Gemacht wie geplant',
  scales: [
    { value: 'scaled', label: 'Scaled' },
    { value: 'rx', label: 'Rx' },
    { value: 'rxplus', label: 'Rx+' },
  ] as const,
  how: 'Wie war’s?',
  starsRequired: 'nur die Sterne sind Pflicht',
  stars: 'Sterne',
  sessionRpe: 'Gesamt-RPE',
  weights: 'Wie schwer war das Gewicht?',
  weightsHint: 'Nur Übungen mit Gewicht. Nicht angetippt bleibt offen.',
  verdict: { light: 'zu leicht', ok: 'passt', heavy: 'zu schwer', open: 'noch offen' },
  target: (range: string, rpe: number) => `${range} · Ziel-RPE ${num(rpe)}`,
  offerUp: (name: string) => `${name} steigern?`,
  offerDown: (name: string) => `${name} senken?`,
  offerLine: (range: string, from: number, to: number) => `${range} ${kg(from)} → ${kg(to)}`,
  noOffer: (up: boolean) =>
    up
      ? 'Kein schwereres Gewicht am Ort eingetragen (Profil › Orte und Equipment).'
      : 'Kein leichteres Gewicht am Ort eingetragen (Profil › Orte und Equipment).',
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
  more: 'Mehr bewerten',
  moreSub: 'Spaß, Stimulus, Ablauf, Notiz',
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

// Bibliothek und Navigation (Meilenstein 2).

export const NAV = { today: 'Heute', library: 'Bibliothek', start: 'Start', calendar: 'Kalender', profile: 'Profil' } as const;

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

/** Arten der Übungen, englisch wie die Übungsnamen (E-154). */
export const EQUIPMENT_LABEL: Record<Equipment, string> = {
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
  airbike: 'Air Bike',
  skiErg: 'SkiErg',
  bikeErg: 'BikeErg',
  sled: 'Sled',
  bench: 'Bench',
  rack: 'Squat Rack',
  run: 'Running',
};

/** Name eines Geräts: Standard-Equipment englisch, eigenes unter seinem Namen (E-165). */
export const kindLabel = (k: Kind): string => (isOwnKind(k) ? ownName(k) : EQUIPMENT_LABEL[k]);

/** Was am Ort fehlt: „Barbell“, „2 × Kettlebell“ (E-166). */
export const missingLabel = (m: Missing): string => (m.count > 1 ? `${num(m.count)} × ${kindLabel(m.kind)}` : kindLabel(m.kind));

/** Equipment einer Bedingung mit seinen Namen am Ort: „Rower · Air Bike“. */
export const ruleLabel = (loc: Location, rule: readonly string[]): string =>
  rule
    .flatMap((id) => loc.gear.find((g) => g.id === id) ?? [])
    .map(gearName)
    .join(' · ');

/** Gründe, warum ein Workout am Ort nicht geht, je ein Satz (Briefing, Editor, Liste; E-166). */
export function gapLines(g: Gaps, loc: Location): string[] {
  return [
    ...(g.missing.length ? [ED.missingAt(g.missing.map(missingLabel).join(' · '))] : []),
    ...g.rules.map((r) => ED.ruleAt(ruleLabel(loc, r))),
  ];
}

/** „Kettlebell“, bei Double „2 × Kettlebell“ (E-127). */
const counted = (e: Pick<Exercise, 'equipmentCount'>, name: string) => (e.equipmentCount > 1 ? `${e.equipmentCount} × ${name}` : name);
/** Weiteres Equipment hinten an: „Dumbbell + Plyo Box“ (E-165). */
const withSecond = (base: string, second: string | undefined) => (second ? `${base} + ${second}` : base);

/** Gerät in Listen: „Kettlebell“, „2 × Kettlebell“, „Dumbbell + Plyo Box“, ohne Gerät „Körpergewicht“ (E-127, E-165). */
export function exerciseEquipLabel(e: Exercise): string {
  if (!e.equipment) return LIB.bodyweight;
  return withSecond(counted(e, kindLabel(e.equipment)), e.second && kindLabel(e.second));
}

/** Gerät einer Übung an einem Ort (E-154): das dort gewählte bzw. automatische, „Keins“ = ohne; sonst die Art. */
export function equipLabelAt(ex: Exercise, loc: Location | undefined, load?: Load): string | undefined {
  const base = baseLabelAt(ex, loc);
  const extra = loc ? extraLabel(loc, ex, load) : undefined;
  const label = extra ? (base ? `${base} + ${extra}` : extra) : base;
  // Viele lange Bandnamen: kürzen, damit das Workout speicherbar bleibt (B-057).
  return label && label.length > EQUIP_LABEL_MAX ? `${label.slice(0, EQUIP_LABEL_MAX - 1)}…` : label;
}

function baseLabelAt(ex: Exercise, loc: Location | undefined): string | undefined {
  if (!loc) return ex.equipment ? exerciseEquipLabel(ex) : undefined;
  // Das weitere Equipment heißt wie am Ort, sonst wie das Gerät (E-165).
  const g2 = ex.second ? autoGear(loc, ex.second) : undefined;
  const second = ex.second && (g2 ? gearName(g2) : kindLabel(ex.second));
  if (ex.gearAt?.[loc.id] === NO_GEAR) return second;
  const g = gearFor(loc, ex);
  const base = g ? gearName(g) : ex.equipment && kindLabel(ex.equipment);
  return base ? withSecond(counted(ex, base), second) : second;
}

/** Zusatz am Ort (E-156): „Dip Belt“, bei Bändern deren Namen („Rot + Gelb“, „2 × Rot“). */
function extraLabel(loc: Location, ex: Exercise, load: Load | undefined): string | undefined {
  const kind = extraOf(load);
  const g = kind ? extraGear(loc, kind, load, ex.extras ?? [])?.gear : undefined;
  if (!g) return undefined;
  const bands = g.load.kind === 'bands' && load?.kg !== undefined ? bandsFor(g, load.kg) : undefined;
  if (!bands) return gearName(g);
  const counts = new Map<Band, number>();
  for (const b of bands) counts.set(b, (counts.get(b) ?? 0) + 1);
  return [...counts].map(([b, n]) => (n > 1 ? `${n} × ${bandName(b)}` : bandName(b))).join(' + ');
}

export const LIB = {
  title: 'Bibliothek',
  workouts: 'Workouts',
  exercises: 'Übungen',
  search: 'Übung suchen',
  mine: 'Meine Übungen',
  bodyweight: 'Körpergewicht',
  noPattern: 'ohne Muster',
  count: (n: number, all: number) => `${num(n)} von ${num(all)} Übungen`,
  none: 'Keine Übung passt. Filter lockern oder anders suchen.',
  resetFilter: 'Filter zurücksetzen',
  loading: 'Bibliothek wird geladen …',
  loadError: 'Die Bibliothek ließ sich nicht laden.',
  patterns: 'Muster',
  place: 'Ort',
  placeTitle: 'Machbar an welchem Ort?',
  placeAll: 'Alle Orte',
  placeAllSub: 'Filter aus',
  placeAt: (name: string) => `machbar in ${name}`,
} as const;

/** Workout-Bibliothek (E-141). */
export const WL = {
  search: 'Workout suchen',
  sources: 'Herkunft',
  source: { own: 'Eigene', sample: 'Beispiele', kb: 'KB-Komplexe', girls: 'The Girls', heroes: 'Heroes' } satisfies Record<
    WorkoutSource,
    string
  >,
  count: (n: number, all: number) => `${num(n)} von ${num(all)} Workouts`,
  notHere: (n: number) => `Hier nicht machbar · ${num(n)}`,
  none: 'Kein Workout passt. Filter lockern oder anders suchen.',
  never: 'noch nie gemacht',
  /** „3× · vor 2 Tagen“ in der Liste. */
  usage: (u: Usage, today: string) => `${num(u.count)}× · ${ago(u.last, today)}`,
  /** „3× gemacht, zuletzt gestern“ im Briefing. */
  usageLong: (u: Usage, today: string) => `${num(u.count)}× gemacht, zuletzt ${ago(u.last, today)}`,
  saveError: 'Das Workout ließ sich nicht im Verlauf speichern:',
} as const;

/** „heute“, „gestern“, „vor 12 Tagen“, ab einem Monat das Datum. */
export function ago(iso: string, today: string): string {
  const d = daysBetween(iso, today);
  if (d <= 0) return 'heute';
  if (d === 1) return 'gestern';
  return d <= 30 ? `vor ${num(d)} Tagen` : `am ${shortDate(iso)}`;
}

export const NOTICE = { close: 'Meldung schließen' } as const;

export const START = {
  sub: 'Eigene Workouts, Beispiele und Klassiker; vor dem Start kommt das Briefing.',
} as const;

export const TODAY = {
  nothingPlanned: 'Heute ist nichts geplant.',
  choose: 'Workout wählen',
  planWeek: 'Woche planen',
  week: (week: number, atp?: string) => [`Woche ${num(week)}`, atp ?? ''].filter(Boolean).join(' · '),
  /** „2 gemacht · 1 geplant“ im Wochenblock; geplant = noch offen. */
  weekDone: (done: number, open: number) =>
    [done ? `${num(done)} gemacht` : '', open ? `${num(open)} geplant` : ''].filter(Boolean).join(' · ') || 'noch nichts geplant',
} as const;

const WEEKDAY_SHORT = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'] as const;

/** Kalender (E-095, E-142). */
export const CAL = {
  title: (week: number) => `Woche ${num(week)}`,
  range: (from: string, to: string) => `${shortDate(from).replace(/ .*/, '')}–${shortDate(to)}`,
  prev: 'Vorige Woche',
  next: 'Nächste Woche',
  thisWeek: 'Diese Woche',
  plan: 'Planen',
  days: 'Tage der Woche',
  weekday: (i: number) => WEEKDAY_SHORT[i] ?? '',
  dayHead: (iso: string, i: number, today: boolean) => `${WEEKDAY_SHORT[i] ?? ''} ${shortDate(iso)}${today ? ' · heute' : ''}`,
  nothing: 'Nichts geplant.',
  patternCol: 'Muster',
  done: 'gemacht',
  planned: 'geplant',
  open: (name: string) => `${name} öffnen`,
  gross: (clock: string) => `Brutto ${clock}`,
  patterns: 'Muster der Woche',
  patternsHint: 'Woche: gemacht/Soll je Muster, dahinter +geplant. ✓ = Ziel erreicht.',
  weekCol: 'Woche',
  lastCol: 'zuletzt',
  agoShort: (days: number) => (days <= 0 ? 'heute' : days === 1 ? 'gestern' : `vor ${num(days)} T`),
  planTitle: (week: number) => `Woche ${num(week)} planen`,
  planHint:
    'Mit + legst du ein Workout auf den Tag; ein Tipp auf ein Workout verschiebt oder entfernt es. Geplant wird eine Kopie, die Vorlage bleibt, wie sie ist.',
  finish: 'Fertig',
  pickTitle: (day: string) => `Workout für ${day}`,
  remove: (name: string) => `${name} aus dem Plan nehmen`,
  add: 'Workout hinzufügen',
  saveError: 'Der Plan ließ sich nicht speichern:',
  views: 'Ansicht',
  week: 'Woche',
  month: 'Monat',
  monthName: (iso: string) =>
    new Date(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, 1).toLocaleDateString('de-DE', { month: 'long' }),
  monthSub: (iso: string, done: number, planned: number) =>
    [iso.slice(0, 4), done ? `${num(done)} gemacht` : '', planned ? `${num(planned)} geplant` : ''].filter(Boolean).join(' · '),
  prevMonth: 'Voriger Monat',
  nextMonth: 'Nächster Monat',
  weekRow: (week: number, done: number, planned: number) => `Woche ${num(week)}: ${num(done)} gemacht, ${num(planned)} geplant`,
  kw: (week: number) => `KW ${num(week)}`,
  monthPatterns: (iso: string): string => `Muster im ${CAL.monthName(iso)}`,
  monthEmpty: 'In diesem Monat ist noch nichts gemacht.',
  suggest: 'Passt in die Woche',
  all: 'Alle Workouts',
  openPatterns: (fams: string) => `offen: ${fams}`,
  noOpen: 'Alle Muster sind diese Woche schon dabei. Unter „Alle Workouts“ findest du den Rest.',
  moveTitle: (name: string) => `${name} verschieben`,
  moveTo: (day: string) => `Auf ${day} legen`,
  goals: 'Ziele',
  goalsOpen: 'Wochenziele ansehen',
  noGoals: 'Noch keine Wochenziele für diese Woche.',
  setGoals: 'Ziele eintragen',
  mc: (done: number, units: number | undefined) => (units ? `MC ${num(done)}/${num(units)}` : ''),
  reached: 'Ziel erreicht',
  soll: (done: number, units: number) => `${num(done)}/${num(units)}`,
  repsOf: (reps: number, goal: number) => `${num(reps)}/${num(goal)} Wdh`,
} as const;

/** Wochenziele von Hand (Entwurf W-Ziele, E-083, E-088, E-144). */
export const GOALS = {
  title: 'Wochenziele',
  save: 'Speichern',
  copy: 'Vorwoche kopieren',
  atp: 'ATP-Woche',
  atpPlaceholder: 'z. B. Base 2 · W3 · Build',
  units: 'MC-Einheiten',
  minutes: 'MC-Minuten',
  prev: (v: number | undefined) => (v === undefined ? 'Vorwoche ohne Ziel' : `Vorwoche ${num(v)}`),
  patterns: 'Muster',
  patternsHint: 'Einheiten je Woche, Wdh-Ziel optional',
  reps: 'Wdh',
  repsLabel: (fam: string) => `${fam}: Wdh-Ziel`,
  repsInvalid: 'Ganze Zahl von 1 bis 5000, leer = kein Ziel.',
  saveError: 'Die Wochenziele ließen sich nicht speichern:',
  weekFit: 'Diese Woche',
  weekFitOpen: (fams: string) => `offen: ${fams}`,
  weekFitCovers: (fams: string) => `Dieses Workout deckt ${fams} ab.`,
  weekFitNone: 'Dieses Workout deckt keines der offenen Muster ab.',
  weekFitDone: 'Alle Muster der Woche sind gemacht oder geplant.',
} as const;

export const MEASURE_LABEL: Record<Measure, string> = { reps: 'Wdh', seconds: 'Zeit', calories: 'Kalorien', meters: 'Meter' };
export const TEMPO_UNIT: Record<Measure, string> = { reps: 'Wdh je 10 s', seconds: '', calories: 'Cal je 10 s', meters: 'm je 10 s' };
export const SIDE_FLOW_LABEL: Record<SideFlow, string> = {
  sequential: 'nacheinander',
  alternating: 'abwechselnd',
  perRound: 'Seite je Runde',
};

/** Zahlen deutsch: „0,5“. */
export const num = (n: number) => n.toLocaleString('de-DE', { maximumFractionDigits: 2 });

export const EX = {
  back: 'Zurück',
  edit: 'Bearbeiten',
  newTitle: 'Neue Übung',
  editTitle: 'Übung bearbeiten',
  cancel: 'Abbrechen',
  save: 'Speichern',
  add: 'Übung anlegen',
  notFound: 'Diese Übung gibt es nicht (mehr).',
  toList: 'Zur Übungsliste',
  mine: 'In Meine Übungen',
  inMine: 'in Meine Übungen',
  bilateral: 'beidseitig',
  unilateral: 'einseitig',
  own: 'eigene Übung',
  changed: 'geändert',
  cue: 'Hinweis',
  details: 'Details',
  name: 'Name',
  aliases: 'Weitere Namen',
  aliasesHint: 'mit Komma trennen, hilft bei der Suche',
  primary: 'Hauptmuster',
  noPrimary: 'keins (Ergometer)',
  secondary: 'Nebenmuster',
  addSecondary: 'Nebenmuster',
  remove: 'Entfernen',
  factor: 'Faktor',
  tempi: 'Tempi',
  tempiHint: 'Was zur Übung passt. Im Editor wählbar, Zeit geht immer.',
  onlyTime: 'Nur Zeit',
  standardMeasure: 'Standard',
  equipment: 'Equipment',
  noEquipment: 'keins (Körpergewicht)',
  count: 'Anzahl gleichzeitig',
  equipmentHint:
    'Mit Gewichten (Kettlebell, eigenes mit Gewichten …) bekommt die Übung Arbeitsgewichte, mit Körpergewicht den Zusatz, Ergometer nur Tempo.',
  second: 'Weiteres Equipment',
  noSecond: 'keins',
  sides: 'Einseitig',
  sideFlow: 'Seitenablauf',
  tempo: 'Tempo',
  cueHint: 'steht im Workout klein bei der Übung',
  reset: 'Auf Standard zurücksetzen',
  resetConfirm: 'Wirklich zurücksetzen? Eigene Änderungen gehen verloren.',
  delete: 'Übung löschen',
  deleteConfirm: 'Wirklich löschen? Das lässt sich nicht rückgängig machen.',
  yes: 'Ja',
  no: 'Nein',
  saveError: 'Speichern ging nicht:',
  more: 'Verlauf und „In Workouts“ folgen.',
} as const;

export const EDIT_PROBLEM: Record<EditProblem, string> = {
  nameMissing: 'Name fehlt.',
  nameTaken: 'Diesen Namen gibt es schon.',
  secondaryIsPrimary: 'Ein Nebenmuster ist gleich dem Hauptmuster.',
  secondaryTwice: 'Ein Nebenmuster ist doppelt.',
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
  title: 'Arbeitsgewichte',
  perTen: '/10 s',
  empty: '–',
  oneRm: '1RM',
  oneRmNone: 'nicht eingetragen',
  oneRmHint: 'je Hand bzw. Stück; ändert die Arbeitsgewichte nicht',
  weight: 'Gewicht',
  weightHint: 'kg je Hand bzw. Stück',
  tempo: 'Tempo',
  clear: 'Leeren',
  apply: 'Übernehmen',
  cancel: 'Abbrechen',
  startTitle: 'Startwerte aus dem 1RM',
  startHint: 'Einmalig vorgeschlagen, abgerundet auf 2,5 kg. Danach änderst du sie hier oder nach dem Workout.',
  invalid: 'Bitte eine Zahl größer als 0 eingeben.',
} as const;

/** Steckbrief-Karte „Last und Tempo“ (E-159): eine Tabelle für Gewicht und Körpergewicht, sonst Tempo je Messart. */
export const LT = {
  title: 'Last und Tempo',
  tempoTitle: 'Tempo',
  tempoHint: 'Ohne Gewicht: ein Tempo je Messart.',
  range: 'Bereich',
  load: 'Last',
  weight: 'Gewicht',
  standard: 'Standard',
  /** Spaltenkopf je Messart: „Wdh /10 s“. */
  column: { reps: 'Wdh /10 s', calories: 'Cal /10 s', meters: 'm /10 s' } satisfies Record<Exclude<Measure, 'seconds'>, string>,
  tempoOf: (measure: string) => `Tempo ${measure}`,
} as const;

/** Tempi zur Auswahl an der Übung (E-160). */
export const TEMPO_KIND_LABEL: Record<TempoKind, string> = {
  reps: 'Wdh je 10 s',
  calories: 'Cal/min',
  pace: 'Pace /km',
  split500: 'Split /500 m',
  split1000: 'Split /1.000 m',
  meters: 'Meter je 10 s',
};

/** Tempo in der Einheit des Geräts (E-159): „2:00 /500 m“, „4:45 /km“, „18 Cal/min“, sonst „3 Wdh je 10 s“. */
export const PACE = {
  unit: (u: PaceUnit, m: TempoMeasure): string =>
    u.kind === 'split' ? (u.km ? '/km' : `/${num(u.per)} m`) : u.kind === 'perMin' ? 'Cal/min' : TEMPO_UNIT[m],
  column: (u: PaceUnit, m: TempoMeasure): string => (u.kind === 'per10' ? LT.column[m] : PACE.unit(u, m)),
  /** Wert in der Anzeige-Einheit; Split als m:ss. */
  value: (u: PaceUnit, shown: number): string => (u.kind === 'split' ? formatClock(shown * 1000, false) : num(shown)),
  text: (u: PaceUnit, m: TempoMeasure, per10: number): string => `${PACE.value(u, toPace(u, per10))} ${PACE.unit(u, m)}`,
  target: (pace: string) => `Ziel ${pace}`,
  estimate: (clock: string) => `≈ ${clock}`,
};

/** Steckbrief-Karte „Zusatz und Körpergewicht“ (E-157). */
export const BWT = {
  title: 'Zusatz',
  hint: 'Zusatz, der passt. Der Editor bietet nur das an, wenn es am Ort da ist.',
  share: 'Körperanteil',
  shareUnit: '% des Körpergewichts',
  noBodyweight: 'Trag dein Körpergewicht im Profil ein, dann rechnet die App mit der Gesamtlast.',
  preview: (kg: string) => `= ${kg} gesamt mit deinem Körpergewicht von heute`,
  invalid: 'So bleibt keine Last übrig: weniger Hilfe wählen.',
  mode: 'Zusatz',
  modes: { bw: 'Nur BW', added: '+ Gewicht', assist: 'Hilfe' },
  kg: 'Zusatz',
  kgUnit: 'kg',
  remove: 'Entfernen',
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

/** „12 · 16 ×2 · 24 kg“ (Anzahl nur, wenn mehr als eins). */
export function weightsText(list: readonly WeightCount[]): string {
  if (!list.length) return '';
  return `${list.map((w) => (w.count > 1 ? `${num(w.kg)} ×${w.count}` : num(w.kg))).join(' · ')} kg`;
}

/** „8–24 kg · 6 Stück“: Spanne und Stück insgesamt, kurz genug für jede Zeile (P-12). */
export function spanText(list: readonly WeightCount[]): string {
  if (!list.length) return GEAR.noWeights;
  const kgs = list.map((w) => w.kg);
  const lo = Math.min(...kgs);
  const hi = Math.max(...kgs);
  const pieces = list.reduce((n, w) => n + w.count, 0);
  return `${lo === hi ? num(lo) : `${num(lo)}–${num(hi)}`} kg · ${num(pieces)} Stück`;
}

/** Was es von einem Equipment an einem Ort gibt: „8–24 kg · 6 Stück“, „20 kg + 50 mm“ (Spezifikation Profil). */
export function placeGearSummary(g: Gear, loc: Location): string {
  const l = g.load;
  if (l.kind === 'none') return GEAR.piecesText(g.count);
  if (l.kind === 'fixed' || l.kind === 'bands') return spanText(l.items);
  const src = l.own ? GEAR.ownPlates : (setFor(loc, g)?.name ?? GEAR.noPlates);
  return `${kg(l.base)} + ${src}`;
}

/** „nutzbar als: Pull-up Bar · Rings“ bzw. „nutzbar als: keiner“ (E-152, E-155). */
export const fitsLabel = (g: Pick<Gear, 'type' | 'also' | 'asExtra'>): string =>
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
  removeOwnAsk: (name: string) => `„${name}“ an diesem Ort löschen? Es fällt auch aus den Bedingungen.`,
  drop: 'Abwählen',
  nameInvalid: 'Bitte einen Namen eingeben (höchstens 40 Zeichen).',
} as const;

/** „16. Dez“ für Datumsangaben „JJJJ-MM-TT“. */
export function shortDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y ?? 2000, (m ?? 1) - 1, d ?? 1).toLocaleDateString('de-DE', { day: 'numeric', month: 'short' }).replace(/\.$/, '');
}

/** „Cap 20:00“ im Modulkopf und im Timer. */
export const capLabel = (sec: number): string => `Cap ${formatClock(sec * 1000, false)}`;

/** Tag im Monat aus „JJJJ-MM-TT“ („17“), für Tagesleisten und Raster. */
export const dayOfMonth = (iso: string): string => num(Number(iso.slice(8)));

/** „Donnerstag, 17. Dezember“ (Kopf von Heute). */
export function longDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y ?? 2000, (m ?? 1) - 1, d ?? 1).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
}

export const PROFILE = {
  training: 'Training',
  bodyweight: 'Körpergewicht',
  bodyweightNone: 'nicht eingetragen',
  bodyweightHint: 'kg, mit Datum von heute; die App rechnet mit dem neuesten Wert',
  places: 'Orte und Equipment',
  placesCount: (n: number) => (n === 0 ? 'noch kein Ort' : n === 1 ? '1 Ort' : `${num(n)} Orte`),
  history: 'Verlauf',
  later: 'Timer-Standards, Klänge, Darstellung und Sync kommen in den nächsten Schritten.',
} as const;

export const PLACES = {
  title: 'Orte und Equipment',
  sub: 'Jeder Ort hat sein eigenes Equipment. Ein Workout nutzt die Gewichte seines Ortes.',
  empty: 'Noch kein Ort. Lege den Ort an, an dem du meistens trainierst.',
  create: 'Ort anlegen',
  name: 'Name des Ortes',
  namePlaceholder: 'z. B. Home Gym',
  nameInvalid: 'Bitte einen Namen eingeben (höchstens 40 Zeichen).',
  rename: 'Umbenennen',
  copy: 'Kopieren',
  copyOf: (name: string) => `${name} (Kopie)`.slice(0, 40),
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
  ruleNone: 'Kannst du zwei Equipments nicht gleichzeitig nutzen, z. B. wegen Platz? Lege eine Bedingung an.',
  ruleCreate: 'Bedingung anlegen',
  ruleEdit: 'Bedingung ändern',
  ruleHint: (place: string) => `Nur eins gleichzeitig: Workouts, die zwei davon brauchen, zeigt der Ortsfilter für ${place} nicht an.`,
  ruleMin: 'Mindestens 2 wählen.',
  ruleRemove: 'Bedingung löschen',
  ruleSave: 'Anlegen',
  ruleCount: (n: number) => (n === 1 ? '1 Bedingung' : `${num(n)} Bedingungen`),
  ruleTooFew: 'Für eine Bedingung braucht der Ort mindestens zwei Equipments.',
  apply: 'Übernehmen',
} as const;

const GEAR_PRESENT = 'vorhanden';

export const GEAR = {
  present: GEAR_PRESENT,
  noWeights: 'noch keine Gewichte',
  noGear: 'noch kein Equipment',
  platesShort: 'Scheiben',
  noPlates: 'keine Scheiben',
  ownPlates: 'eigene Scheiben',
  weight: 'Gewicht',
  ownPlatesTitle: 'Eigene Scheiben',
  bands: 'Bänder',
  count: 'Anzahl',
  pieces: 'Anzahl Stück',
  piecesText: (n: number) => (n === 1 ? GEAR_PRESENT : `${num(n)} Stück`),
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
  less: (w: string) => `${w} weniger`,
  more: (w: string) => `${w} mehr`,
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
  bandCounts: (w: string) => `zählt als ${w}`,
  bandRemove: 'Band entfernen',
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
    down: 'Nimmt das schwerste vorhandene Gewicht, das nicht über dem Ziel liegt: lieber etwas leichter.',
    up: 'Nimmt das leichteste vorhandene Gewicht, das nicht unter dem Ziel liegt: lieber etwas schwerer.',
  },
  name: 'Name',
  remove: 'Vom Ort entfernen',
  removeAsk: (name: string) => `„${name}“ von diesem Ort entfernen? Eingetragene Gewichte und Bedingungen mit diesem Equipment fallen weg.`,
  notFound: 'Dieses Equipment ist an diesem Ort nicht ausgewählt.',
  setTitle: 'Hantelscheiben',
  setHint: 'Anzahl = Stück insgesamt. Gilt nur für diesen Ort.',
  setRemove: 'Satz löschen',
  setRemoveAsk: (name: string) => `„${name}“ löschen? Equipment, das ihn nutzt, nimmt dann den Standard-Satz.`,
  setNotFound: 'Diesen Scheiben-Satz gibt es nicht mehr.',
  done: 'Fertig',
  perPlace: 'Equipment je Ort',
  onlyPieces: (n: number) => `nur ${num(n)} Stück`,
  noSame: (n: number) => `keine ${num(n)} gleichen`,
  auto: 'automatisch',
  autoTitle: 'Automatisch',
  autoPick: (name: string) => `nimmt ${name}`,
  autoNone: 'nichts Passendes am Ort',
  nothing: 'nichts Passendes',
  none: 'Keins',
  noneHint: 'ohne Equipment',
  pickTitle: (place: string) => `Equipment in ${place}`,
  pickHint: (ex: string) => `Gilt für ${ex} an diesem Ort.`,
  noPlaces: 'Lege unter Profil › Orte und Equipment Orte an, dann steht hier, was die Übung dort nutzt.',
} as const;

export const FORMAT_KIND_LABEL: Record<FormatKind, string> = {
  forTime: 'For Time',
  amrap: 'AMRAP',
  everyX: 'EMOM / EXMOM',
  intervals: 'Intervalle',
  rest: 'Pause',
  amrapUntilCap: 'AMRAP in der Restzeit',
};

/** Kurzer Modultitel, wenn keiner eingetragen ist (Timer-Kopfzeile „Rolle · Titel“). */
export function shortTitle(f: Format): string {
  if (f.kind === 'intervals' && f.workSec === 20 && f.restSec === 10 && f.rounds === 8) return 'Tabata';
  if (f.kind === 'everyX') return formatLabel(f).split(' × ')[0] ?? 'EMOM';
  return FORMAT_KIND_LABEL[f.kind];
}

const MEASURE_UNIT: Record<Measure, string> = { reps: 'Wdh', seconds: 's', calories: 'Cal', meters: 'm' };

/** Dosis eines Eintrags im Editor: „21-15-9 Wdh“, „× 2 → 42-30-18“, „200 m je Runde“, „Max Wdh“ (Entwurf S-Editor). */
export function entryDoseLabel(e: Entry, m: Module): string {
  const unit = MEASURE_UNIT[e.measure];
  const d = e.dose;
  if (d.mode === 'max') return `Max ${unit}`;
  if (d.mode === 'fixed') return `${num(d.value)} ${unit}${m.schema?.length ? ' je Runde' : ''}`;
  const seq = (m.schema ?? []).map((_, i) => num(resolveDose(e, m, i + 1).value ?? 0)).join('-');
  if (!seq) return `Schema ${unit}`;
  return d.factor === 1 ? `${seq} ${unit}` : `× ${num(d.factor)} → ${seq}`;
}

export const minutes = (sec: number) => `${Math.max(1, Math.round(sec / 60))} min`;

export const ED = {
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
  modules: (n: number) => (n === 1 ? '1 Modul' : `${num(n)} Module`),
  noPlace: 'kein Ort',
  placeTitle: 'Ort für dieses Workout',
  placeNone: 'Kein Ort',
  placeNoneSub: 'Lasten ohne Ort, alles machbar',
  placeHint: 'Mit Ort rechnen Lasten mit den Gewichten dort.',
  placeSetup: 'Orte legst du unter Profil › Orte und Equipment an.',
  missingAt: (list: string) => `Am Ort fehlt: ${list}`,
  ruleAt: (list: string) => `Nur eins gleichzeitig: ${list}`,
  addModule: 'Modul',
  addEntry: 'Übung',
  start: 'Starten',
  estimate: (sec: number) => `≈ ${minutes(sec)}`,
  pickTitle: 'Übung hinzufügen',
  moduleTitle: 'Modul',
  role: 'Rolle',
  format: 'Timer',
  rounds: 'Runden',
  roundsFromSchema: 'aus dem Schema',
  cap: 'Time Cap',
  capMin: 'Cap in Minuten',
  duration: 'Dauer in Minuten',
  every: 'Alle … Sekunden',
  work: 'Arbeit in Sekunden',
  rest: 'Pause in Sekunden',
  restSec: 'Pause in Sekunden',
  skipLastRest: 'Letzte Pause weglassen',
  schema: 'Schema für alle Übungen',
  schemaHint: 'z. B. 21-15-9; jede Übung liest es in ihrer Messart',
  schemaNone: 'kein Schema',
  schemaInvalid: 'Zahlen mit Bindestrich, z. B. 21-15-9 (höchstens 50 Stufen).',
  ownTitle: 'Eigener Titel',
  ownTitleHint: 'leer = Name des Timers',
  transition: 'Danach',
  transitionKinds: { direct: 'direkt', rest: 'Pause', countdown: 'Countdown' },
  transitionSec: 'Sekunden',
  up: 'Nach oben',
  down: 'Nach unten',
  duplicate: 'Duplizieren',
  remove: 'Entfernen',
  removeModule: 'Modul entfernen',
  done: 'Fertig',
  dose: 'Dosis',
  doseModes: { schema: 'Schema', factor: '× Faktor', fixed: 'Eigene', max: 'Max' },
  value: 'Je Runde',
  factor: 'Faktor',
  perRound: 'je Runde',
  measure: 'Messart',
  load: 'Arbeitsgewicht',
  loadNone: 'ohne',
  extra: 'Zusatz',
  extraNone: 'Ohne',
  extraGear: 'Equipment',
  extraKg: (kind: 'added' | 'assist') => (kind === 'added' ? 'Zusatzgewicht' : 'Hilfe'),
  kg: 'Gewicht',
  sides: 'Seiten',
  rangeMismatch: (reps: string, fits: string, chosen: string) => `${reps} Wdh passen zu ${fits}, nicht zu ${chosen}.`,
  takeRange: (r: string, kg?: string) => (kg ? `${r} nehmen · ${kg}` : `${r} nehmen`),
  keep: 'lassen',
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
  copyName: (n: string) => `${n} (Kopie)`.slice(0, 80),
  draft: 'Entwurf',
  removeWorkout: 'Workout löschen',
  removeAsk: (n: string) => `„${n || 'Ohne Namen'}“ löschen? Pläne und Verlauf bleiben. Das lässt sich nicht rückgängig machen.`,
  removeYes: 'Löschen',
  roundsCount: (n: number) => (n === 1 ? '1 Runde' : `${num(n)} Runden`),
  untitled: 'Ohne Namen',
  notFound: 'Dieses Workout gibt es nicht mehr.',
  note: 'So läuft es gut',
  notePlaceholder: 'Plan, Strategie, Hinweise (optional)',
  balance: 'Bilanz',
  balanceOpen: 'Bilanz ansehen',
  balanceHint: 'Wdh je Muster und Arbeitsgewicht-Bereich, geschätzt aus Format und Tempo.',
  balanceEmpty: 'Noch keine Übungen mit Wdh.',
  library: 'Bibliothek',
  searchKey: '/ zum Suchen',
  libHint: (into?: string) =>
    into
      ? `Ziehen an eine Stelle; Klick oder Enter fügt in „${into}“ ein.`
      : 'Ziehen an eine Stelle; Klick fügt ein neues Modul mit der Übung an.',
  entries: (n: number) => (n === 1 ? '1 Übung' : `${num(n)} Übungen`),
  briefingStart: 'Briefing und Start',
  keys: 'Alt+↑/↓ verschiebt · Entf löscht · Strg+Z rückgängig, Strg+Umschalt+Z wiederholt · / sucht',
  text: 'Als Text',
  textTitle: 'Workout als Text',
  textHint:
    'Eintippen oder einfügen, z. B. „AMRAP 20“ und darunter „15x KB Swing w/ 24kg“. Übernehmen ersetzt die Module; Rückgängig holt sie zurück.',
  textPreview: (modules: number, entries: number, unknown: number) =>
    `${modules === 1 ? '1 Modul' : `${num(modules)} Module`} · ${entries === 1 ? '1 Übung' : `${num(entries)} Übungen`}${unknown ? ` · ${num(unknown)} unbekannt` : ''}`,
  textUnknown: (line: number, name: string) => `Zeile ${num(line)}: „${name}“ kenne ich nicht. Meintest du …`,
  textApply: 'Übernehmen',
  copy: 'Kopieren',
  copied: 'Kopiert',
  copyError: 'Kopieren ging nicht:',
} as const;

/** Menge wie am Whiteboard: Wdh ohne Einheit („21-15-9“, „8“), sonst mit („200 m“, „30 s“). */
export function boardDose(e: Entry, m: Module): string {
  const d = e.dose;
  const unit = e.measure === 'reps' ? '' : ` ${MEASURE_UNIT[e.measure]}`;
  if (d.mode === 'max') return `Max${unit}`;
  if (d.mode === 'fixed') return `${num(d.value)}${unit}`;
  const seq = (m.schema ?? []).map((_, i) => num(resolveDose(e, m, i + 1).value ?? 0)).join('-');
  return seq ? `${seq}${unit}` : '–';
}

/** „Kettlebell 16 · 24 kg“, „Weste 10 kg“, „Strecke 200 m“. */
export function needLabel(n: Need): string {
  if (n.equipment === undefined) return `Strecke ${num(n.meters ?? 0)} m`;
  const kgs = n.loads.flatMap((l) => (l.kg === undefined ? [] : [`${l.count && l.count > 1 ? `${l.count} × ` : ''}${num(l.kg)}`]));
  return kgs.length ? `${n.equipment} ${kgs.join(' · ')} kg` : n.equipment;
}

export const BR = {
  placeTitle: 'Ort für diesen Start',
  placeHint: 'Gilt nur für diesen Start; das Workout behält seinen Ort.',
  title: 'Briefing',
  flow: 'Ablauf',
  plan: 'So läuft es gut',
  planHint: 'Geschätzt aus deinem Tempo je Übung und Gewicht.',
  ready: 'Bereitlegen',
  readyCount: (done: number, all: number) => `${done} von ${all}`,
  firstIn: (role: string) => `erst im ${role}`,
  perRound: 'je Runde',
  perSide: 'je Seite',
  timerOnly: 'nur Timer, ohne Übungen',
  afterwards: (t: Transition) => (t.kind === 'direct' ? 'dann direkt' : `dann ${t.kind === 'rest' ? 'Pause' : 'Countdown'} ${min(t.sec)}`),
  rounds: (n: number) => {
    const k = Math.max(1, Math.round(n));
    return `≈ ${num(k)} ${k === 1 ? 'Runde' : 'Runden'}`;
  },
  adjust: 'Anpassen',
  replan: 'Umplanen',
  start: 'Starten',
  notFound: 'Dieses Workout gibt es nicht mehr.',
} as const;
