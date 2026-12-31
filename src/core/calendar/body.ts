// Figur im Fortschritt (E-291): wie lange jede Körperregion im Zeitraum gearbeitet hat, im Schnitt je Woche.
import { cached } from '../cached';
import { byId, type Exercise } from '../library/exercise';
import { REGIONS, type Region, regionsOf } from '../library/region';
import { type Lib, REST_SHARE, regionTime } from '../workout/balance';
import { linkExercises } from '../workout/edit';
import { grossOf, type HistoryEntry, workedIn } from '../workout/history';
import { addDays, daysBetween, weekStart } from './dates';
import { counted, type PatternCounter } from './week';

/** Nichts, wenig, mittel, viel. */
export type Level = 0 | 1 | 2 | 3;

export interface RegionLoad {
  readonly region: Region;
  /** Arbeitszeit im Zeitraum und im Schnitt je Woche in s; 0, wenn nichts da ist oder die Menge fehlt. */
  readonly sec: number;
  readonly perWeek: number;
  readonly level: Level;
}

/**
 * Ab hier mittel und viel, in Minuten je Woche. 3 Minuten gelten auch bei den Vorschlägen als genug für ein Muster (E-218). Feste
 * Grenzen: So heißt dieselbe Farbe in jeder Woche und für jede Region dasselbe. Verglichen werden ganze Minuten, wie sie dastehen,
 * sonst wäre „3 je Woche“ hier wenig und dort mittel (B-321).
 */
const MEDIUM = 3;
const MUCH = 6;
const levelOf = (sec: number): Level => {
  const minutes = Math.round(sec / 60);
  return minutes < MEDIUM ? 1 : minutes < MUCH ? 2 : 3;
};

/** Gemachte Arbeitszeit eines Trainings je Region in s; 0 = belastet, aber ohne bekannte Menge. */
export type RegionCounter = (e: HistoryEntry) => ReadonlyMap<Region, number>;

/** Zählt nach dem Ergebnis und mit der Bibliothek verknüpft, wie `patternCounter`. */
export function regionCounter(count: PatternCounter, exercises: readonly Exercise[], lib: Lib = byId(exercises)): RegionCounter {
  return cached((e: HistoryEntry) => {
    const { patterns } = count.done(e);
    const out = new Map(regionsOf(patterns).map((r) => [r, 0]));
    const add = (r: Region, sec: number) => out.set(r, (out.get(r) ?? 0) + sec);
    if (e.patterns) {
      // Freies Training kennt nur Minuten und Muster (E-215): die Arbeit darin, gleich verteilt.
      const each = ((grossOf(e) / 1000) * (1 - (lib.restShare ?? REST_SHARE))) / patterns.length;
      for (const p of patterns) for (const r of regionsOf([p])) add(r, each);
    } else for (const [r, sec] of regionTime(linkExercises(e.workout, exercises), lib, (i) => workedIn(e, i))) add(r, sec);
    return out;
  });
}

/**
 * Trainings der `weeks` Wochen bis zur Woche von `date`, und durch wie viele Wochen ein Schnitt teilt: Künftige Tage und die vor
 * dem ersten Training verdünnen ihn nicht.
 */
export function periodOf(date: string, weeks: number, all: readonly HistoryEntry[], today: string) {
  const history = counted(all);
  const from = addDays(weekStart(date), -7 * (weeks - 1));
  const to = addDays(from, 7 * weeks - 1);
  let first = today;
  for (const h of history) if (h.date < first) first = h.date;
  const days = Math.min(...[to, today].flatMap((end) => [from, first].map((start) => daysBetween(start, end)))) + 1;
  return { entries: history.filter((h) => h.date >= from && h.date <= to), weeks: Math.max(1, days / 7) };
}

/** Arbeitszeit je Region in `weeks` Wochen bis zur Woche von `date`. */
export function bodyLoad(date: string, weeks: number, history: readonly HistoryEntry[], count: RegionCounter, today: string): RegionLoad[] {
  const { entries, weeks: n } = periodOf(date, weeks, history, today);
  const sums = new Map<Region, number>();
  for (const h of entries) for (const [r, sec] of count(h)) sums.set(r, (sums.get(r) ?? 0) + sec);
  return REGIONS.map((region) => {
    const sec = sums.get(region);
    return { region, sec: sec ?? 0, perWeek: (sec ?? 0) / n, level: sec === undefined ? 0 : levelOf(sec / n) };
  });
}
