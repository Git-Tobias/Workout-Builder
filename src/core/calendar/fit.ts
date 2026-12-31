// Wie gut passen Workouts in die Woche (E-218)? Ein Wert in Punkten für alle Vorschläge einer Woche zusammen.
// Die Regeln stehen in docs/spezifikation/heute.md, Gründe, Quellen und Grenzen in docs/grundlagen/11-belastung-und-kalender.md.
import { cached } from '../cached';
import { familyOf, PATTERN_FAMILIES, PATTERNS, type Pattern, type PatternFamily } from '../library/exercise';
import type { Workout } from '../timer/model';
import { grossOf, type HistoryEntry } from '../workout/history';
import { addDays, daysBetween, weekStart } from './dates';
import { type PatternGoal, patternGoals } from './goals';
import { expectedLoad, loadOf, loadOfItem, type VolumeSources, weekAverage } from './volume';
import { type CountedPatterns, counted, countedItems, countOf, type DayItem, dateOf, type PatternCounter } from './week';

/** 1 Punkt = eine fehlende Einheit eines Musters mit genug Arbeit; die anderen Teile sind dagegen abgewogen. */
export const POINTS = {
  /** Anteil des Punktes, den es schon gibt, sobald das Muster überhaupt dabei ist. */
  present: 0.4,
  rested: 0.3,
  sameNextDay: 0.5,
  sameAfterNext: 0.175,
  hardDays: 0.5,
  jump: 1.5,
  volume: 1,
  duration: 0.5,
  sameExercises: 0.2,
  again: 0.4,
  star: 0.1,
  own: 0.2,
} as const;

/** Mehr Arbeit an einem Muster bringt danach kaum noch etwas dazu, s. */
export const ENOUGH_SEC = 180;
/** Nach so vielen Tagen ohne Training gilt ein Muster als ganz ausgeruht. */
export const RESTED_DAYS = 14;
/** So lange nach dem letzten Mal ist ein Workout wieder wie neu. */
export const AGAIN_DAYS = 21;
/** Der Vergleich für Sprünge: das Längste der letzten 30 Tage, ohne Verlauf mindestens diese Arbeit und Dauer. */
export const PEAK = { days: 30, sec: 240, minutes: 20, free: 1.1 } as const;
/** Üblich ist der Schnitt der letzten zehn Einheiten; darunter braucht es mindestens drei. */
export const USUAL = { most: 10, least: 3 } as const;
/** Höchstens so viel über dem eigenen Wochenschnitt, wie die Warnschwelle im ATP. */
export const MAX_RISE = 1.15;
/** So weit darf der Umfang daneben liegen, ohne dass es zählt. */
export const VOLUME_SLACK = 0.1;
/** Verpasstes holt eine Einheit höchstens bis zum Anderthalbfachen nach. */
export const CATCH_UP = 1.5;
/** Ohne jede Gesamt-RPE: so anstrengend ist ein MetCon ungefähr. */
export const DEFAULT_RPE = 7;
const UNRATED = 3;

/** Ein Workout, wie die Vorschläge es sehen. */
export interface Unit {
  readonly id: string;
  readonly own: boolean;
  readonly minutes: number;
  readonly load: number;
  readonly work: ReadonlyMap<PatternFamily, { readonly sec: number; readonly reps: number }>;
  readonly patterns: readonly Pattern[];
  readonly exercises: ReadonlySet<string>;
}

export interface Placed {
  readonly date: string;
  readonly unit: Unit;
}

/** Was vom letzten Mal zählt. */
export interface LastTime {
  readonly date: string;
  readonly stars?: number;
  readonly again?: boolean;
}

/** Je Workout das letzte Mal; Sterne und „Wieder machen?“ von der letzten Bewertung, die sie nennt. */
export function lastTimes(history: readonly HistoryEntry[]): Map<string, LastTime> {
  const out = new Map<string, LastTime>();
  for (const e of [...history].sort((a, b) => a.endedAt - b.endedAt)) {
    const { stars, again } = e.review ?? {};
    out.set(e.workoutId, {
      ...out.get(e.workoutId),
      date: e.date,
      ...(stars === undefined ? {} : { stars }),
      ...(again === undefined ? {} : { again }),
    });
  }
  return out;
}

export interface FitSources extends VolumeSources {
  readonly count: PatternCounter;
}

/** Unbekannte Mengen (freies Training, keine Runde getippt) gelten als genug Arbeit. */
function workOf(c: CountedPatterns): Unit['work'] {
  const out = new Map<PatternFamily, { sec: number; reps: number }>();
  for (const p of c.patterns) {
    const { sec, reps } = out.get(familyOf(p)) ?? { sec: 0, reps: 0 };
    out.set(familyOf(p), { sec: sec + (c.work.get(p) ?? ENOUGH_SEC), reps: reps + (c.amounts.get(p)?.reps ?? 0) });
  }
  return out;
}

const unitOf = (id: string, own: boolean, minutes: number, load: number | undefined, c: CountedPatterns): Unit => ({
  id,
  own,
  minutes,
  load: load ?? DEFAULT_RPE * minutes,
  work: workOf(c),
  patterns: c.patterns,
  exercises: c.exercises,
});

export const candidate = (w: Workout, own: boolean, src: FitSources): Unit =>
  unitOf(w.id, own, src.seconds(w) / 60, expectedLoad(w, src), src.count.planned(w));

const placedUnit = (it: DayItem, src: FitSources): Unit =>
  unitOf(
    it.workout.id,
    false,
    it.kind === 'done' ? grossOf(it.entry) / 60_000 : src.seconds(it.workout) / 60,
    loadOfItem(it, src),
    countOf(it, src.count),
  );

/** Was um die Vorschläge herum schon feststeht. */
export interface Week {
  /** Gemacht und noch geplant, von einer Woche davor bis eine danach. */
  readonly placed: readonly Placed[];
  /** Davon in dieser Woche. */
  readonly units: readonly Unit[];
  readonly goals: ReadonlyMap<PatternFamily, PatternGoal>;
  /** Musterziele selbst eingetragen; sonst ist „jedes einmal“ nur eine Richtung. */
  readonly asked: boolean;
  /** Muster, die diese Woche noch nicht dabei sind: 0 (gestern) bis 1 (lange nicht dran). */
  readonly rested: ReadonlyMap<Pattern, number>;
  readonly peak: { readonly minutes: number; readonly work: ReadonlyMap<PatternFamily, number> };
  /** Übliche Belastung einer Einheit. */
  readonly usual?: number;
  /** Minuten-Ziel der ganzen Woche; ohne gilt `load`. */
  readonly minutes?: number;
  /** Übliche Belastung für so viele Einheiten. */
  readonly load: (units: number) => number | undefined;
  /** Einheiten je Zeitbereich, mit der Woche davor. */
  readonly durations: readonly number[];
  readonly times: ReadonlyMap<string, LastTime>;
}

/** Kurz unter 10, mittel bis 20, lang über 20 min. */
const DURATIONS = [0, 1, 2] as const;
const durationOf = (minutes: number): (typeof DURATIONS)[number] => (minutes < 10 ? 0 : minutes <= 20 ? 1 : 2);

function usualLoad(history: readonly HistoryEntry[]): number | undefined {
  const loads = counted(history)
    .sort((a, b) => b.endedAt - a.endedAt)
    .flatMap((e) => loadOf(e) ?? [])
    .slice(0, USUAL.most);
  return loads.length < USUAL.least ? undefined : loads.reduce((a, b) => a + b, 0) / loads.length;
}

function restedPatterns(start: string, units: readonly Unit[], src: FitSources): Map<Pattern, number> {
  const last = new Map<Pattern, string>();
  for (const it of countedItems(addDays(start, -RESTED_DAYS), addDays(start, -1), src.plans, src.history, src.today))
    for (const p of countOf(it, src.count).patterns) last.set(p, dateOf(it));
  const now = new Set(units.flatMap((u) => u.patterns));
  const share = (p: Pattern) => {
    const day = last.get(p);
    return day === undefined ? 1 : Math.min(1, daysBetween(day, start) / RESTED_DAYS);
  };
  return new Map(PATTERNS.filter((p) => !now.has(p)).map((p) => [p, share(p)]));
}

function peakOf(units: readonly Unit[]): Week['peak'] {
  const most = (f: PatternFamily) => Math.max(PEAK.sec, ...units.map((u) => u.work.get(f)?.sec ?? 0));
  return {
    minutes: Math.max(PEAK.minutes, ...units.map((u) => u.minutes)),
    work: new Map(PATTERN_FAMILIES.map((f) => [f, most(f)])),
  };
}

export function weekOf(date: string, src: FitSources): Week {
  const start = weekStart(date);
  const end = addDays(start, 6);
  const placed = countedItems(addDays(start, -7), addDays(end, 7), src.plans, src.history, src.today).map((it) => ({
    date: dateOf(it),
    unit: placedUnit(it, src),
  }));
  const units = placed.filter((p) => p.date >= start && p.date <= end).map((p) => p.unit);
  const goals = src.goals(start);
  const recent = countedItems(addDays(src.today, -PEAK.days), src.today, [], src.history, src.today).map((it) => placedUnit(it, src));
  const usual = usualLoad(src.history);
  const average = weekAverage(date, 'load', src.history, src.today)?.value;
  return {
    placed,
    units,
    goals: patternGoals(goals),
    asked: Object.values(goals?.patterns ?? {}).some((g) => g.units || g.reps),
    rested: restedPatterns(start, units, src),
    peak: peakOf(recent),
    ...(usual === undefined ? {} : { usual }),
    ...(goals?.minutes ? { minutes: goals.minutes } : {}),
    load: (n) => (usual === undefined ? undefined : Math.min(usual * n, average ? MAX_RISE * average : Infinity)),
    durations: DURATIONS.map((k) => placed.filter((p) => p.date <= end && durationOf(p.unit.minutes) === k).length),
    times: lastTimes(src.history),
  };
}

/** Wirksame Arbeit an einem Muster: 0 bis 1 = genug. */
export const doseOf = (u: Unit, f: PatternFamily): number => Math.min(1, (u.work.get(f)?.sec ?? 0) / ENOUGH_SEC);

/** Was zwei Workouts gemeinsam haben: gleiche Muster mit genug Arbeit in beiden und der Anteil gleicher Übungen. */
const shared = cached((a: Unit) =>
  cached((b: Unit) => {
    let patterns = 0;
    for (const f of a.work.keys()) patterns += doseOf(a, f) * doseOf(b, f);
    const same = [...a.exercises].filter((x) => b.exercises.has(x)).length;
    return { patterns, exercises: same ? same / Math.min(a.exercises.size, b.exercises.size) : 0 };
  }),
);

/** Abzug für zwei Einheiten mit `gap` Tagen Abstand. */
function clash(a: Unit, b: Unit, gap: number, usual: number | undefined): number {
  if (gap >= 7) return 0;
  const { patterns, exercises } = shared(a)(b);
  const hard = gap <= 1 && usual ? POINTS.hardDays * Math.max(0, (a.load + b.load) / usual - 2) : 0;
  const same = gap <= 1 ? POINTS.sameNextDay : gap === 2 ? POINTS.sameAfterNext : 0;
  return hard + same * patterns + POINTS.sameExercises * (1 - gap / 7) * exercises;
}

/** Wie weit ein Workout über das Längste der letzten 30 Tage hinausgeht: 1 = gleich viel, 2 = doppelt so viel. */
export function jumpOf(u: Unit, { peak }: Week): { readonly ratio: number; readonly by: PatternFamily | 'minutes' } {
  let top: { ratio: number; by: PatternFamily | 'minutes' } = { ratio: u.minutes / peak.minutes, by: 'minutes' };
  for (const [by, { sec }] of u.work) {
    const ratio = sec / (peak.work.get(by) ?? PEAK.sec);
    if (ratio > top.ratio) top = { ratio, by };
  }
  return top;
}

/** Punkte eines Workouts an einem Tag, unabhängig von den anderen Vorschlägen. */
function alone(day: string, week: Week): (u: Unit) => number {
  const around = week.placed.map((p) => ({ unit: p.unit, gap: Math.abs(daysBetween(p.date, day)) }));
  return cached((u) => {
    const time = week.times.get(u.id);
    const again = time ? POINTS.again * Math.max(0, 1 - daysBetween(time.date, day) / AGAIN_DAYS) : 0;
    const jump = POINTS.jump * Math.min(1, Math.max(0, jumpOf(u, week).ratio - PEAK.free));
    const beside = around.reduce((n, p) => n + clash(u, p.unit, p.gap, week.usual), 0);
    return (u.own ? POINTS.own : 0) + POINTS.star * ((time?.stars ?? UNRATED) - UNRATED) - again - jump - beside;
  });
}

/**
 * Was sich über eine Woche zusammenzählen lässt, als eine Zahlenreihe: So ist „noch ein Workout dazu“ nur eine Addition, und die
 * Suche bleibt auch am Handy schnell. Je Familie Einheiten, wirksame Arbeit und Wdh, je Muster die Einheiten, je Zeitbereich
 * die Einheiten, dann Minuten und Belastung.
 */
type Sum = readonly number[];
const FAMILIES = PATTERN_FAMILIES.length;
const AT = { units: 0, dose: FAMILIES, reps: 2 * FAMILIES, pattern: 3 * FAMILIES, duration: 3 * FAMILIES + PATTERNS.length } as const;
const SIZE = { minutes: AT.duration + DURATIONS.length, load: AT.duration + DURATIONS.length + 1 } as const;

const sumOf = cached(
  (u: Unit): Sum => [
    ...PATTERN_FAMILIES.map((f) => (u.work.has(f) ? 1 : 0)),
    ...PATTERN_FAMILIES.map((f) => doseOf(u, f)),
    ...PATTERN_FAMILIES.map((f) => u.work.get(f)?.reps ?? 0),
    ...PATTERNS.map((p) => (u.patterns.includes(p) ? 1 : 0)),
    ...DURATIONS.map((k) => (durationOf(u.minutes) === k ? 1 : 0)),
    u.minutes,
    u.load,
  ],
);
const NOTHING: Sum = Array.from({ length: SIZE.load + 1 }, () => 0);
function plus(a: Sum, b: Sum): Sum {
  const out = [...a];
  for (let i = 0; i < b.length; i++) out[i] = (out[i] ?? 0) + (b[i] ?? 0);
  return out;
}

/** Punkte, die erst die ganze Woche ergibt: Muster-Ziele, lange nicht dran, Zeitbereiche, Umfang. `days` = Tage mit Vorschlag. */
function together(week: Week, days: number): (picks: Sum, count: number) => number {
  const done = week.units.map(sumOf).reduce(plus, NOTHING);
  const of = (s: Sum, i: number) => s[i] ?? 0;
  const goals = PATTERN_FAMILIES.flatMap((family, f) => {
    const goal = week.goals.get(family);
    return goal ? [{ goal, f }] : [];
  });
  const rested = PATTERNS.map((p) => POINTS.rested * (week.rested.get(p) ?? 0));
  const units = week.units.length + days;
  const target = week.minutes ?? week.load(units);
  const each = (target ?? 0) / units;
  const size = week.minutes ? SIZE.minutes : SIZE.load;
  const left = Math.min(Math.max(0, (target ?? 0) - of(done, size)), CATCH_UP * each * days);

  return (picks, count) => {
    let points = 0;
    for (const { goal, f } of goals) {
      const both = (at: number) => of(done, at + f) + of(picks, at + f);
      const amount = goal.reps ? goal.units * Math.min(1, both(AT.reps) / goal.reps) : Math.min(goal.units, both(AT.dose));
      points += POINTS.present * Math.min(goal.units, both(AT.units)) + (1 - POINTS.present) * amount;
    }
    rested.forEach((p, i) => {
      if (of(picks, AT.pattern + i)) points += p;
    });
    // Der erste eines Zeitbereichs zählt ganz, jeder weitere halb so viel wie der davor.
    week.durations.forEach((n, k) => {
      points += 2 * POINTS.duration * (0.5 ** n - 0.5 ** (n + of(picks, AT.duration + k)));
    });
    // Solange noch Tage offen sind, gilt der Anteil der belegten.
    if (target) points -= (POINTS.volume * Math.max(0, Math.abs(of(picks, size) - (left * count) / days) - VOLUME_SLACK * target)) / each;
    return points;
  };
}

/** Eine Auswahl: je Tag ein Workout, oder der Tag ist noch offen. */
export interface Choice {
  readonly units: readonly (Unit | undefined)[];
  readonly points: number;
  /** Punkte der Workouts für sich und zueinander. */
  readonly single: number;
  readonly sum: Sum;
}

/** Bewertet Auswahlen für diese Tage, ein Workout nach dem anderen. */
export function chooser(days: readonly string[], week: Week) {
  const single = days.map((day) => alone(day, week));
  const gaps = days.map((a) => days.map((b) => Math.abs(daysBetween(a, b))));
  const whole = together(week, days.length);
  const empty: Choice = { units: days.map(() => undefined), points: 0, single: 0, sum: NOTHING };
  /** Legt `u` auf den offenen Tag `i`. */
  const put = (c: Choice, i: number, u: Unit): Choice => {
    let points = c.single + (single[i]?.(u) ?? 0);
    let count = 1;
    c.units.forEach((other, j) => {
      if (!other) return;
      count += 1;
      points -= clash(u, other, gaps[i]?.[j] ?? 0, week.usual);
    });
    const sum = plus(c.sum, sumOf(u));
    return { units: c.units.with(i, u), single: points, sum, points: points + whole(sum, count) };
  };
  return { empty, put };
}
