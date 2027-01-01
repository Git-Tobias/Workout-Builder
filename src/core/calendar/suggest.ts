// „Was passt heute?“ und die Vorschläge in Planen (E-063, E-217, E-218): eine Regel für beide. Nichts wird erzeugt, nur
// ausgewählt: Gesucht ist die beste Woche, nicht das beste Workout je Tag. Regeln: docs/spezifikation/heute.md.
import { feasibleAt, type Location } from '../equipment/location';
import type { PatternFamily } from '../library/exercise';
import { type Pause, pausedOn, pauseOf } from '../library/pause';
import type { Settings } from '../settings';
import { fitsMinutes, type LibraryWorkout } from '../workout/find';
import { addDays, daysBetween, weekDays, weekdayIndex, weekStart } from './dates';
import {
  type Choice,
  candidate,
  chooser,
  doseOf,
  type FitSources,
  jumpOf,
  type Placed,
  type Unit,
  VOLUME_SLACK,
  type Week,
  weekOf,
} from './fit';
import { type VolumeSources, volume } from './volume';
import { countedItems, dateOf } from './week';

/** Ein Muster, das am selben Tag, am Tag davor oder danach auch dran ist, beide Male mit nennenswerter Arbeit. */
export interface Near {
  readonly side: 'same' | 'before' | 'after';
  readonly family: PatternFamily;
}

export interface Suggestion {
  readonly item: LibraryWorkout;
  /** Muster des Workouts, die diese Woche noch offen sind (weder gemacht noch geplant). */
  readonly open: readonly PatternFamily[];
  /** Muster mit genug Einheiten, denen zum Wdh-Ziel noch etwas fehlt. */
  readonly reps: readonly { readonly family: PatternFamily; readonly missing: number }[];
  readonly near: readonly Near[];
  /** Deutlich mehr als in den letzten 30 Tagen: ein Muster oder die ganze Dauer. */
  readonly jump?: PatternFamily | 'minutes';
  /** Letzter Tag; fehlt = noch nie gemacht. */
  readonly last?: string;
}

/** Am gewählten Ort machbar; ohne Wahl am Ort des Workouts, sonst irgendwo. Orte ohne Equipment sagen noch nichts. */
export function doable(item: LibraryWorkout, places: readonly Location[], chosen?: Location): boolean {
  if (chosen) return feasibleAt(item.needs, chosen);
  const known = places.filter((p) => p.gear.length > 0);
  const own = known.filter((p) => p.id === item.workout.place);
  const at = own.length ? own : known;
  return !at.length || at.some((p) => feasibleAt(item.needs, p));
}

/** Pausen, nach denen sich die Vorschläge der Woche von `date` richten: die von heute, in einer späteren Woche die von ihrem Montag (E-286). */
export const pausesFor = (date: string, today: string, pauses: readonly Pause[]): Pause[] => {
  const monday = weekStart(date);
  return pausedOn(monday > today ? monday : today, pauses);
};

/** Zur Wahl: kurz genug (0 = ohne Grenze), ohne Pausiertes und mit dem Equipment machbar. */
export const fitting = (
  items: readonly LibraryWorkout[],
  minutes: number,
  paused: readonly Pause[],
  places: readonly Location[],
  chosen?: Location,
): LibraryWorkout[] =>
  items.filter(
    (x) => (!minutes || fitsMinutes(x.sec, minutes)) && !x.exercises.some((e) => pauseOf(e, paused)) && doable(x, places, chosen),
  );

/** Alle Auswahlen von `n` Tagen, die früheren zuerst; bei sieben Tagen höchstens 35. */
function choices(days: readonly string[], n: number): string[][] {
  if (n === 0) return [[]];
  return days.flatMap((d, i) => choices(days.slice(i + 1), n - 1).map((more) => [d, ...more]));
}

/** Zwei Trainingstage hintereinander kosten viermal so viel wie einer Pause dazwischen; ab zwei Tagen Pause kosten sie nichts. */
const closeness = (gap: number): number => (gap === 1 ? 1 : gap === 2 ? 0.25 : 0);

/**
 * `n` freie Tage mit möglichst viel Pause zwischen allen Trainingstagen, bei Gleichstand die früheren. Die Woche zählt als Kreis,
 * denn auf So folgt wieder Mo: Drei Einheiten liegen auf Mo, Mi und Fr.
 */
export function spread(free: readonly string[], taken: readonly string[], n: number): string[] {
  const cost = (a: string, b: string) => {
    const gap = Math.abs(daysBetween(a, b));
    return closeness(weekStart(a) === weekStart(b) ? Math.min(gap, 7 - gap) : gap);
  };
  let best: { days: string[]; sum: number } | undefined;
  for (const days of choices(free, n)) {
    const sum = days.reduce((all, d, i) => [...taken, ...days.slice(0, i)].reduce((s, t) => s + cost(d, t), all), 0);
    if (!best || sum < best.sum) best = { days, sum };
  }
  return best?.days ?? [];
}

/** Suche: so viele Zwischenstände und so viele Ergebnisse, die noch gefeilt werden. */
const WIDTH = 20;
const POLISH = 8;

/**
 * Je Workout am ersten Tag die beste Woche dazu, die besten zuerst. Alle Kombinationen durchzuprobieren dauerte zu lange: Die
 * anderen Tage werden der Reihe nach belegt und nur die besten Zwischenstände behalten; danach wird getauscht, bis nichts mehr
 * besser wird.
 */
function bestWeeks(days: readonly string[], first: readonly Unit[], rest: readonly Unit[], week: Week): Choice[] {
  const { empty, put } = chooser(days, week);
  const sorted = (choices: Choice[]) => choices.sort((a, b) => b.points - a.points);
  const best = (choices: readonly Choice[]) => choices.reduce<Choice | undefined>((a, b) => (a && a.points >= b.points ? a : b), undefined);
  const has = (c: Choice, u: Unit) => c.units.some((x) => x?.id === u.id);
  const others = days.slice(1).map((_, i) => i + 1);
  const fill = (c: Choice, i: number) => rest.filter((u) => !has(c, u)).map((u) => put(c, i, u));

  let open = [empty];
  for (const i of others) open = sorted(open.flatMap((c) => fill(c, i))).slice(0, WIDTH);

  const build = (units: Choice['units']) => units.reduce((c, u, i) => (u ? put(c, i, u) : c), empty);
  /** `u` am ersten Tag; stand es dort schon später, kommt an die Stelle das nächstbeste (B-171). */
  const start = (c: Choice, u: Unit): Choice => {
    const i = c.units.findIndex((x) => x?.id === u.id);
    if (i < 0) return put(c, 0, u);
    const moved = build(c.units.with(i, undefined).with(0, u));
    return best(fill(moved, i)) ?? moved;
  };
  const full = sorted(
    first.map((u) => {
      const without = open.filter((c) => !has(c, u));
      return best((without.length ? without : open.slice(0, 1)).map((c) => start(c, u))) ?? put(empty, 0, u);
    }),
  );
  /** Tauscht einzelne Workouts und Tage, solange es besser wird; der erste Tag bleibt. */
  const polished = (from: Choice): Choice => {
    const { units } = from;
    const tries = others.flatMap((i) => [
      ...fill(build(units.with(i, undefined)), i),
      ...others.filter((j) => j > i).map((j) => build(units.with(i, units[j]).with(j, units[i]))),
    ]);
    const top = best(tries);
    return top && top.points > from.points + 1e-9 ? polished(top) : from;
  };
  return sorted([...full.slice(0, POLISH).map(polished), ...full.slice(POLISH)]);
}

export interface SuggestSources extends FitSources {
  /** Zur Wahl für alle Tage der Woche: machbar und kurz genug. */
  readonly pool: readonly LibraryWorkout[];
}

/** Welche Tage der Woche einen Vorschlag bekommen dürfen, der früheste zuerst, und wie viele; ohne Zahl bis nichts mehr offen ist. */
export interface Wish {
  readonly free: readonly string[];
  readonly count?: number;
}

/** Freie Tage der Woche und wie viele davon ein Workout brauchen, je nach Wahl im Profil; bei „Aus“ für Heute wie „Bis Wochenziel“. */
export function wishFor(
  date: string,
  { suggestMode, suggestDays }: Pick<Settings, 'suggestMode' | 'suggestDays'>,
  src: VolumeSources,
): Wish {
  const days = weekDays(date);
  // Nur was zählt, belegt seinen Tag: Ein Warm-up für etwas anderes ändert keinen Vorschlag (E-339).
  const taken = new Set(countedItems(days[0] ?? date, days[6] ?? date, src.plans, src.history, src.today).map(dateOf));
  const free = days.filter((d) => d >= src.today && !taken.has(d) && suggestDays.includes(weekdayIndex(d)));
  if (suggestMode === 'free') return { free, count: free.length };
  const { done, planned, goal } = volume(date, 1, src);
  return goal.units ? { free, count: Math.max(0, goal.units - done.units - planned.units) } : { free };
}

/** Was zur Wahl steht. Nie dabei: ohne Übungen außerhalb von Warm-up und Cool-down, schon in dieser Woche oder „Wieder machen?“ Nein. */
function candidates(items: readonly LibraryWorkout[], week: Week, src: FitSources): Map<Unit, LibraryWorkout> {
  const here = new Set(week.units.map((u) => u.id));
  const free = items.filter(({ workout }) => !here.has(workout.id) && week.times.get(workout.id)?.again !== false);
  return new Map(
    free.map((item) => [candidate(item.workout, item.source === 'own', src), item] as const).filter(([u]) => u.exercises.size),
  );
}

/** Fehlende Einheiten je Muster, wenn `more` dazukommt. */
function missing(week: Week, more: readonly Unit[]): Map<PatternFamily, number> {
  const all = [...week.units, ...more];
  const left = [...week.goals].map(([f, g]) => [f, g.units - all.filter((u) => u.work.has(f)).length] as const);
  return new Map(left.filter(([, n]) => n > 0));
}

/** Ab dieser Arbeit in beiden Workouts (je die Hälfte von genug) lohnt der Hinweis auf den Nachbartag. */
const NEAR_FROM = 0.25;
/** Ab hier heißt es „ungewohnt viel“. */
const JUMP_FROM = 1.5;

const STEP = { same: 0, before: -1, after: 1 } as const satisfies Record<Near['side'], number>;
/** Was am selben Tag, am Tag davor und am Tag danach liegt; einmal je Tag gesucht, nicht je Workout. */
const besides = (day: string, around: readonly Placed[]) =>
  (['same', 'before', 'after'] as const).map((side) => {
    const date = addDays(day, STEP[side]);
    return { side, units: around.filter((p) => p.date === date).map((p) => p.unit) };
  });

/** Warum dieses Workout an diesem Tag: `before` = Vorschläge an früheren Tagen, `beside` = was am selben Tag und daneben liegt. */
function explain(item: LibraryWorkout, unit: Unit, before: readonly Unit[], beside: ReturnType<typeof besides>, week: Week): Suggestion {
  const left = missing(week, before);
  const has = [...unit.work.keys()];
  const repsLeft = (f: PatternFamily) =>
    (week.goals.get(f)?.reps ?? 0) - [...week.units, ...before].reduce((n, u) => n + (u.work.get(f)?.reps ?? 0), 0);
  const near = beside.flatMap(({ side, units }) => {
    const heavy = (f: PatternFamily) => units.some((u) => u !== unit && doseOf(unit, f) * doseOf(u, f) >= NEAR_FROM);
    return has.filter(heavy).map((family) => ({ side, family }));
  });
  const jump = jumpOf(unit, week);
  const last = week.times.get(unit.id)?.date;
  return {
    item,
    open: item.families.filter((f) => left.has(f)),
    reps: has
      .filter((f) => !left.has(f) && unit.work.get(f)?.reps && repsLeft(f) > 0)
      .map((family) => ({ family, missing: Math.round(repsLeft(family)) })),
    near,
    ...(jump.ratio >= JUMP_FROM ? { jump: jump.by } : {}),
    ...(last ? { last } : {}),
  };
}

interface Plan {
  readonly days: readonly string[];
  readonly weeks: readonly Choice[];
}

/** Was mit `picks` noch zum Wochenziel fehlt: Einheiten je Muster, dazu Wdh und Minuten als Anteil (B-172). */
function short(week: Week, picks: readonly Unit[]): number {
  const all = [...week.units, ...picks];
  const share = (goal: number | undefined, of: (u: Unit) => number) => {
    const part = goal ? 1 - all.reduce((n, u) => n + of(u), 0) / goal : 0;
    return part > VOLUME_SLACK ? part : 0;
  };
  const units = [...missing(week, picks).values()].reduce((a, b) => a + b, 0);
  const reps = [...week.goals].reduce((n, [f, g]) => n + share(g.reps, (u) => u.work.get(f)?.reps ?? 0), 0);
  return units + reps + share(week.minutes, (u) => u.minutes);
}

/**
 * Ohne Ziel der Einheiten so viele Tage, bis alles erreicht ist oder ein Tag mehr nichts davon voranbringt; bei eigenen Musterzielen
 * die wenigsten, mit denen am wenigsten offen bleibt (B-172).
 */
function grow(most: number, week: Week, at: (n: number) => Plan): Plan {
  const left = ({ weeks }: Plan) =>
    short(
      week,
      (weeks[0]?.units ?? []).flatMap((u) => u ?? []),
    );
  let best = at(0);
  for (let n = 1; n <= most && left(best) > 0; n++) {
    const next = at(n);
    if (left(next) < left(best)) best = next;
    else if (!week.asked) break;
  }
  return best;
}

/** Vorschläge an freien Tagen, je Tag höchstens einer (E-217). Reichen Tage oder Workouts nicht, werden es weniger (B-170). */
export function suggestWeek(date: string, { free, count }: Wish, src: SuggestSources): Map<string, Suggestion> {
  const week = weekOf(date, src);
  const items = candidates(src.pool, week, src);
  const pool = [...items.keys()];
  const taken = [...new Set(week.placed.map((p) => p.date))];
  const most = Math.min(free.length, pool.length);
  const at = (n: number): Plan => {
    const days = spread(free, taken, n);
    return { days, weeks: days.length ? bestWeeks(days, pool, pool, week) : [] };
  };
  const { days, weeks } = count === undefined ? grow(most, week, at) : at(Math.min(count, most));
  const picks = days.flatMap((date, i) => {
    const unit = weeks[0]?.units[i];
    return unit ? [{ date, unit }] : [];
  });
  return new Map(
    picks.flatMap(({ date, unit }, i) => {
      const item = items.get(unit);
      const before = picks.slice(0, i).map((p) => p.unit);
      return item ? [[date, explain(item, unit, before, besides(date, [...week.placed, ...picks]), week)]] : [];
    }),
  );
}

/** Alle `items` für einen Tag, das passendste zuerst: Jedes zählt mit der besten Woche, die mit ihm noch möglich ist. */
export function suggestDay(day: string, items: readonly LibraryWorkout[], wish: Wish, src: SuggestSources): Suggestion[] {
  const week = weekOf(day, src);
  const first = candidates(items, week, src);
  const rest = [...candidates(src.pool, week, src).keys()];
  const others = wish.free.filter((d) => d !== day);
  const taken = [...new Set([...week.placed.map((p) => p.date), day])];
  const count = wish.count ?? suggestWeek(day, wish, src).size;
  const more = Math.max(0, Math.min(count, rest.length, 1 + others.length) - 1);
  const days = [day, ...spread(others, taken, more)];
  const beside = besides(day, week.placed);
  return bestWeeks(days, [...first.keys()], rest, week).flatMap(({ units: [unit] }) => {
    const item = unit && first.get(unit);
    return item ? [explain(item, unit, [], beside, week)] : [];
  });
}
