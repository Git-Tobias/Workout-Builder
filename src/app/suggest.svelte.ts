// Vorschläge aus den geladenen Daten (E-217): für Heute, für „+“ in Planen und für die freien Tage einer Woche.
import { addDays, weekDays, weekdayIndex, weekStart } from '../core/calendar/dates';
import { openCounts } from '../core/calendar/goals';
import { doable, lastTimes, nearDays, rank, type Suggestion, suggestWeek } from '../core/calendar/suggest';
import { countedItems, familiesOf, patternCounter } from '../core/calendar/week';
import type { Location } from '../core/equipment/location';
import type { PatternFamily } from '../core/library/exercise';
import { describeWorkouts } from '../core/workout/find';
import { CATALOG } from './catalog';
import { equipment } from './equipment.svelte';
import { goals } from './goals.svelte';
import { historyLog } from './history.svelte';
import { library } from './library.svelte';
import { plans } from './plans.svelte';
import { progressOf, volumeOf } from './progress.svelte';
import { settings } from './settings.svelte';
import { currentDay } from './today.svelte';
import { workouts as own } from './workouts.svelte';

const saved = $derived(own.list.filter((w) => w.status === 'saved'));
const items = $derived(describeWorkouts([...saved.map((workout) => ({ workout, source: 'own' as const })), ...CATALOG], library.exercises));
const times = $derived(lastTimes(historyLog.list));
const count = $derived(patternCounter(library.exercises));

const between = (from: string, to: string) => countedItems(from, to, plans.list, historyLog.list, currentDay.iso);
const main = (day: string): PatternFamily[] => between(day, day).flatMap((it) => familiesOf(it, count).slice(0, 1));
const openOf = (day: string) => openCounts(progressOf(day, 1), goals.get(weekStart(day)));
/** Offene Muster der Woche von `day`. */
export const openIn = (day: string): PatternFamily[] => [...openOf(day).keys()];
const inWeek = (day: string) => between(weekStart(day), addDays(weekStart(day), 6)).map((it) => it.workout.id);

/** Was zur Wahl steht: kurz genug und mit dem Equipment machbar. */
const pool = (minutes: number, place?: Location) =>
  items.filter((x) => (!minutes || x.sec <= minutes * 60) && doable(x, equipment.data.locations, place));

const situation = (day: string) => ({ open: new Set(openOf(day).keys()), near: nearDays(day, main), skip: new Set(inWeek(day)) });

/** Heute (E-217): Dauer und Ort gelten nur hier; am nächsten Tag beginnt beides von vorn, der Ort bleibt wie auf Start gewählt. */
const FIRST = 3;
class TodayFit {
  private day = $state('');
  private own = $state<number | undefined>();
  private more = $state(0);
  private readonly fresh = $derived(this.day === currentDay.iso);

  readonly minutes = $derived(this.fresh && this.own !== undefined ? this.own : settings.data.suggestMinutes);
  private readonly all = $derived(rank(pool(this.minutes, equipment.filterPlace), situation(currentDay.iso), times));
  readonly shown = $derived(this.all.slice(0, FIRST + (this.fresh ? this.more : 0)));
  readonly hasMore = $derived(this.all.length > this.shown.length);

  limit(minutes: number): void {
    this.day = currentDay.iso;
    this.own = minutes;
    this.more = 0;
  }
  showMore(): void {
    if (!this.fresh) this.own = undefined;
    this.more = this.fresh ? this.more + FIRST : FIRST;
    this.day = currentDay.iso;
  }
}
export const todayFit = new TodayFit();

/** „Passt in die Woche“ für einen Tag: was offene Muster abdeckt, der angetippte Vorschlag zuerst. */
const PICKS = 5;
export function picksFor(day: string, tapped: Suggestion | undefined): Suggestion[] {
  const others = rank(pool(settings.data.suggestMinutes), situation(day), times).filter(
    (s) => s.open.length > 0 && s.item.workout.id !== tapped?.item.workout.id,
  );
  return [...(tapped ? [tapped] : []), ...others].slice(0, PICKS);
}

/** Vorschläge an den freien Tagen der Woche, je nach Wahl im Profil. */
export function weekSuggestions(date: string): Map<string, Suggestion> {
  const { suggestMode, suggestDays, suggestMinutes } = settings.data;
  if (suggestMode === 'off') return new Map();
  const days = weekDays(date);
  // Eine Woche davor und danach: so weit reicht der Abstand zum nächsten Training höchstens.
  const taken = [
    ...new Set(
      between(addDays(weekStart(date), -7), addDays(weekStart(date), 13)).map((it) => (it.kind === 'done' ? it.entry : it.plan).date),
    ),
  ];
  const free = days.filter((d) => d >= currentDay.iso && !taken.includes(d) && suggestDays.includes(weekdayIndex(d)));
  if (!free.length) return new Map();
  const { done, planned, goal } = volumeOf(date, 1);
  const wanted = suggestMode === 'free' ? free.length : goal.units && goal.units - done.units - planned.units;
  return suggestWeek(
    pool(suggestMinutes),
    {
      free,
      taken,
      open: openOf(date),
      main,
      skip: new Set(inWeek(date)),
      ...(wanted === undefined ? {} : { count: wanted }),
    },
    times,
  );
}
