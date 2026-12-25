// „Was passt heute?“ und die Vorschläge in Planen (E-063, E-217): eine Regel für beide. Nichts wird erzeugt, nur ausgewählt
// und sortiert. Die genaue Reihenfolge steht in docs/spezifikation/heute.md.
import { feasibleAt, type Location } from '../equipment/location';
import type { PatternFamily } from '../library/exercise';
import type { LibraryWorkout } from '../workout/find';
import type { HistoryEntry } from '../workout/history';
import { addDays, daysBetween } from './dates';

/** Ein Muster, das am Tag davor oder danach das Hauptmuster ist und hier wieder vorkommt. */
export interface Near {
  readonly side: 'before' | 'after';
  readonly family: PatternFamily;
}

export interface Suggestion {
  readonly item: LibraryWorkout;
  /** Muster des Workouts, die diese Woche noch offen sind (weder gemacht noch geplant). */
  readonly open: readonly PatternFamily[];
  readonly near: readonly Near[];
  /** Letzter Tag; fehlt = noch nie gemacht. */
  readonly last?: string;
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

/** Am gewählten Ort machbar; ohne Wahl am Ort des Workouts, sonst irgendwo. Orte ohne Equipment sagen noch nichts. */
export function doable(item: LibraryWorkout, places: readonly Location[], chosen?: Location): boolean {
  if (chosen) return feasibleAt(item.needs, chosen);
  const known = places.filter((p) => p.gear.length > 0);
  const own = known.filter((p) => p.id === item.workout.place);
  const at = own.length ? own : known;
  return !at.length || at.some((p) => feasibleAt(item.needs, p));
}

export interface Situation {
  readonly open: ReadonlySet<PatternFamily>;
  readonly near: readonly Near[];
  /** Schon in dieser Woche: kein zweites Mal. */
  readonly skip: ReadonlySet<string>;
}

/** Ohne Sterne steht ein Workout in der Mitte. */
const UNRATED = 3;

export function rank(items: readonly LibraryWorkout[], now: Situation, times: ReadonlyMap<string, LastTime>): Suggestion[] {
  return items
    .filter(({ workout }) => !now.skip.has(workout.id) && times.get(workout.id)?.again !== false)
    .map((item) => {
      const time = times.get(item.workout.id);
      const s: Suggestion = {
        item,
        open: item.families.filter((f) => now.open.has(f)),
        near: now.near.filter((n) => item.families.includes(n.family)),
        ...(time ? { last: time.date } : {}),
      };
      // Kleiner = weiter oben; der erste Unterschied entscheidet.
      const keys = [s.open.length ? 0 : 1, s.near.length ? 1 : 0, item.source === 'own' ? 0 : 1, -s.open.length, -(time?.stars ?? UNRATED)];
      return { s, keys };
    })
    .sort((a, b) => {
      const i = a.keys.findIndex((k, n) => k !== b.keys[n]);
      return i < 0 ? (a.s.last ?? '').localeCompare(b.s.last ?? '') : (a.keys[i] ?? 0) - (b.keys[i] ?? 0);
    })
    .map((x) => x.s);
}

/** Hauptmuster der Nachbartage; `main` nennt je Tag die Hauptmuster seiner Workouts. */
export const nearDays = (day: string, main: (day: string) => readonly PatternFamily[]): Near[] =>
  ([-1, 1] as const).flatMap((step) =>
    [...new Set(main(addDays(day, step)))].map((family) => ({ side: step < 0 ? ('before' as const) : ('after' as const), family })),
  );

export interface WeekSituation {
  /** Tage, die einen Vorschlag bekommen dürfen, der früheste zuerst. */
  readonly free: readonly string[];
  /** Tage mit Training, auch aus den Wochen daneben. */
  readonly taken: readonly string[];
  /** Wie viele Vorschläge; fehlt = bis jedes offene Muster dabei ist. */
  readonly count?: number;
  /** Je offenem Muster, wie viele Einheiten fehlen. */
  readonly open: ReadonlyMap<PatternFamily, number>;
  readonly main: (day: string) => readonly PatternFamily[];
  readonly skip: ReadonlySet<string>;
}

/** Alle Auswahlen von `n` Tagen, die früheren zuerst; bei sieben Tagen höchstens 35. */
function choices(days: readonly string[], n: number): string[][] {
  if (n === 0) return [[]];
  return days.flatMap((d, i) => choices(days.slice(i + 1), n - 1).map((more) => [d, ...more]));
}

/** `n` freie Tage mit möglichst viel Abstand zu allem Training. */
function spread({ free, taken }: WeekSituation, n: number): string[] {
  let best: { days: string[]; least: number; sum: number } | undefined;
  for (const days of choices(free, n)) {
    const gaps = days.map((d) => Math.min(...[...taken, ...days].filter((t) => t !== d).map((t) => Math.abs(daysBetween(t, d)))));
    const least = Math.min(...gaps);
    const sum = gaps.reduce((a, b) => a + b, 0);
    if (!best || least > best.least || (least === best.least && sum > best.sum)) best = { days, least, sum };
  }
  return best?.days ?? [];
}

/** Je Tag das passendste Workout; jeder Vorschlag rechnet die vorigen mit ein. */
function fill(items: readonly LibraryWorkout[], days: readonly string[], week: WeekSituation, times: ReadonlyMap<string, LastTime>) {
  const out = new Map<string, Suggestion>();
  const missing = new Map(week.open);
  const skip = new Set(week.skip);
  const main = (day: string) => out.get(day)?.item.families.slice(0, 1) ?? week.main(day);
  for (const day of days) {
    const best = rank(items, { open: new Set(missing.keys()), near: nearDays(day, main), skip }, times)[0];
    if (!best) break;
    out.set(day, best);
    skip.add(best.item.workout.id);
    for (const f of best.open) {
      const left = (missing.get(f) ?? 0) - 1;
      if (left > 0) missing.set(f, left);
      else missing.delete(f);
    }
  }
  return { out, missing: missing.size };
}

/** Vorschläge an freien Tagen, je Tag höchstens einer (E-217). Reichen die Tage nicht, werden es weniger. */
export function suggestWeek(
  items: readonly LibraryWorkout[],
  week: WeekSituation,
  times: ReadonlyMap<string, LastTime>,
): Map<string, Suggestion> {
  let last = { out: new Map<string, Suggestion>(), missing: week.open.size };
  for (let n = 1; n <= Math.min(week.count ?? week.free.length, week.free.length); n++) {
    // Ohne Zahl hört es auf, sobald alles Offene dabei ist oder ein weiterer Tag nichts Offenes mehr abdeckt.
    if (week.count === undefined && !last.missing) break;
    const next = fill(items, spread(week, n), week, times);
    // Gehen die Workouts aus, bleibt die letzte Verteilung, die ganz belegt war (B-170).
    if (next.out.size < n) break;
    if (week.count === undefined && [...next.out.values()].some((s) => !s.open.length)) break;
    last = next;
  }
  return last.out;
}
