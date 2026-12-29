// Sätze mit Gewicht je Bereich im Fortschritt (E-321): alle zusammen, je Muster und je Körperregion.
import { cached } from '../cached';
import { byId, countedFamilies, countedPatterns, type Exercise, PATTERN_FAMILIES, type PatternFamily } from '../library/exercise';
import { REGIONS, type Region, regionsOf } from '../library/region';
import { RANGES, type Range } from '../rules/ranges';
import { type Lib, type RangeSets, weightSets } from '../workout/balance';
import { linkExercises } from '../workout/edit';
import { type HistoryEntry, ownRounds, workedIn } from '../workout/history';
import { type Level, periodOf } from './body';
import { inWeeks } from './week';

export type ByRange = Readonly<Record<Range, number>>;

export interface SetSums {
  readonly total: ByRange;
  /** Jede Übung zählt für alle ihre Muster und Regionen voll, für jede einmal. */
  readonly families: Readonly<Record<PatternFamily, ByRange>>;
  readonly regions: Readonly<Record<Region, ByRange>>;
  /** Workouts, in denen Sätze fehlen, weil weder Runden noch Wdh eingetragen sind, und die Muster dieser Sätze. */
  readonly missing: number;
  readonly unknown: ReadonlySet<PatternFamily>;
}

export interface PeriodSets extends SetSums {
  /** Durch so viele Wochen teilt der Schnitt. */
  readonly weeks: number;
}

export interface WeekSets extends SetSums {
  /** Montag der Woche. */
  readonly start: string;
}

/** Gemachte Sätze eines Trainings, und Übungen, deren Sätze niemand kennt. */
export type SetCounter = (e: HistoryEntry) => { readonly sets: readonly RangeSets[]; readonly missing: readonly Exercise[] };

/** Zählt nach dem Ergebnis und mit der Bibliothek verknüpft, wie `patternCounter`. Freies Training hat keine Sätze (E-215). */
export function setCounter(exercises: readonly Exercise[], lib: Lib = byId(exercises)): SetCounter {
  return cached((e: HistoryEntry) => {
    const sets: RangeSets[] = [];
    const missing: Exercise[] = [];
    if (!e.patterns)
      linkExercises(e.workout, exercises).modules.forEach((m, i) => {
        const worked = workedIn(e, i);
        sets.push(...weightSets(m, lib, worked));
        // Gemacht, aber keine Runde getippt oder geschafft und nichts eingetragen: Niemand weiß, wie viel. Die Einheit zählt trotzdem.
        const done = e.results.some((r) => r.moduleIndex === i);
        const unknown = done && !worked.rounds && !worked.extraReps && !ownRounds(e, i);
        // Übungen mit eigener Menge sind bekannt, auch mit 0: Sie fallen hier ganz weg.
        const adjust = (id: string) => (worked.adjust?.(id) === undefined ? undefined : Number.NEGATIVE_INFINITY);
        if (unknown) missing.push(...weightSets(m, lib, { ...worked, rounds: 1, adjust }).map((s) => s.exercise));
      });
    return { sets, missing };
  });
}

type Sums = Record<Range, number>;
const none = (): Sums => ({ heavy: 0, moderate: 0, light: 0, volume: 0 });
const emptyFor = <K extends string>(keys: readonly K[]) => Object.fromEntries(keys.map((k) => [k, none()])) as Record<K, Sums>;

function tally(entries: readonly HistoryEntry[], count: SetCounter): SetSums {
  const [total, families, regions] = [none(), emptyFor(PATTERN_FAMILIES), emptyFor(REGIONS)];
  const unknown = new Set<PatternFamily>();
  let missing = 0;
  for (const e of entries) {
    const done = count(e);
    if (done.missing.length) missing++;
    for (const f of done.missing.flatMap(countedFamilies)) unknown.add(f);
    for (const { exercise, range, sets } of done.sets) {
      const all = [total, ...countedFamilies(exercise).map((f) => families[f])];
      for (const sums of [...all, ...regionsOf(countedPatterns(exercise)).map((r) => regions[r])]) sums[range] += sets;
    }
  }
  return { total, families, regions, missing, unknown };
}

/** Summe über `weeks` Wochen bis zur Woche von `date`. */
export function rangeSets(date: string, weeks: number, history: readonly HistoryEntry[], count: SetCounter, today: string): PeriodSets {
  const period = periodOf(date, weeks, history, today);
  return { ...tally(period.entries, count), weeks: period.weeks };
}

/** Dasselbe je Woche (E-324). */
export const weeklySets = (date: string, weeks: number, history: readonly HistoryEntry[], count: SetCounter): WeekSets[] =>
  inWeeks(date, weeks, history).map(({ start, entries }) => ({ start, ...tally(entries, count) }));

export const sumOf = (sets: ByRange): number => RANGES.reduce((n, r) => n + sets[r], 0);

/** Ab hier mittel und viel in der Figur, in Sätzen je Woche; fest, damit eine Farbe in jeder Woche dasselbe heißt. */
const MEDIUM = 3;
const MUCH = 6;
/** Sätze im Schnitt je Woche und ihre Farbe; beide aus derselben gerundeten Zahl, sonst stünde „3 je Woche“ neben „wenig“. */
export function setLevel(sets: number, weeks: number): { readonly perWeek: number; readonly level: Level } {
  const perWeek = Math.round((sets / weeks) * 10) / 10;
  return { perWeek, level: sets === 0 ? 0 : perWeek < MEDIUM ? 1 : perWeek < MUCH ? 2 : 3 };
}
