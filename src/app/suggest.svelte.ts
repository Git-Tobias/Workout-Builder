// Vorschläge aus den geladenen Daten (E-217, E-218): für Heute, für „+“ in Planen und für die freien Tage einer Woche.
import { weekDays, weekdayIndex, weekStart } from '../core/calendar/dates';
import { openCounts } from '../core/calendar/goals';
import { doable, type Suggestion, type SuggestSources, suggestDay, suggestWeek, type Wish } from '../core/calendar/suggest';
import { countedItems, dateOf, patternCounter } from '../core/calendar/week';
import type { Location } from '../core/equipment/location';
import type { PatternFamily } from '../core/library/exercise';
import { describeWorkouts } from '../core/workout/find';
import { CATALOG } from './catalog';
import { equipment } from './equipment.svelte';
import { goals } from './goals.svelte';
import { historyLog } from './history.svelte';
import { library } from './library.svelte';
import { plans } from './plans.svelte';
import { progressOf, volumeOf, volumeSources } from './progress.svelte';
import { settings } from './settings.svelte';
import { currentDay } from './today.svelte';
import { workouts as own } from './workouts.svelte';

const saved = $derived(own.list.filter((w) => w.status === 'saved'));
const items = $derived(describeWorkouts([...saved.map((workout) => ({ workout, source: 'own' as const })), ...CATALOG], library.exercises));
const count = $derived(patternCounter(library.exercises));

/** Offene Muster der Woche von `day`. */
export const openIn = (day: string): PatternFamily[] => [...openCounts(progressOf(day, 1), goals.get(weekStart(day))).keys()];

/** Was zur Wahl steht: kurz genug und mit dem Equipment machbar. */
const pool = (minutes: number, place?: Location) =>
  items.filter((x) => (!minutes || x.sec <= minutes * 60) && doable(x, equipment.data.locations, place));
const sources = (): SuggestSources => ({ ...volumeSources(), count, pool: pool(settings.data.suggestMinutes) });

/** Freie Tage der Woche und wie viele davon ein Workout brauchen, je nach Wahl im Profil; bei „Aus“ für Heute wie „Bis Wochenziel“. */
function wishFor(date: string): Wish {
  const { suggestMode, suggestDays } = settings.data;
  const days = weekDays(date);
  const taken = new Set(countedItems(days[0] ?? date, days[6] ?? date, plans.list, historyLog.list, currentDay.iso).map(dateOf));
  const free = days.filter((d) => d >= currentDay.iso && !taken.has(d) && suggestDays.includes(weekdayIndex(d)));
  if (suggestMode === 'free') return { free, count: free.length };
  const { done, planned, goal } = volumeOf(date, 1);
  return goal.units ? { free, count: Math.max(0, goal.units - done.units - planned.units) } : { free };
}

/** Heute (E-217): Dauer und Ort gelten nur hier; am nächsten Tag beginnt beides von vorn, der Ort bleibt wie auf Start gewählt. */
const FIRST = 3;
class TodayFit {
  private day = $state('');
  private own = $state<number | undefined>();
  private more = $state(0);
  private readonly fresh = $derived(this.day === currentDay.iso);

  readonly minutes = $derived(this.fresh && this.own !== undefined ? this.own : settings.data.suggestMinutes);
  private readonly all = $derived(
    suggestDay(currentDay.iso, pool(this.minutes, equipment.filterPlace), wishFor(currentDay.iso), sources()),
  );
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

/** „Passt in die Woche“ für einen Tag, der angetippte Vorschlag zuerst. */
const PICKS = 5;
export function picksFor(day: string, tapped: Suggestion | undefined): Suggestion[] {
  const src = sources();
  const others = suggestDay(day, src.pool, wishFor(day), src).filter((s) => s.item.workout.id !== tapped?.item.workout.id);
  return [...(tapped ? [tapped] : []), ...others].slice(0, PICKS);
}

/** Vorschläge an den freien Tagen der Woche, je nach Wahl im Profil. */
export const weekSuggestions = (date: string): Map<string, Suggestion> =>
  settings.data.suggestMode === 'off' ? new Map() : suggestWeek(date, wishFor(date), sources());
