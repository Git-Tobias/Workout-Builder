// Vorschläge aus den geladenen Daten (E-217, E-218): für Heute, für „+“ in Planen und für die freien Tage einer Woche.
import { weekStart } from '../core/calendar/dates';
import { openCounts } from '../core/calendar/goals';
import { fitting, pausesFor, type Suggestion, type SuggestSources, suggestDay, suggestWeek, wishFor } from '../core/calendar/suggest';
import type { Location } from '../core/equipment/location';
import type { PatternFamily } from '../core/library/exercise';
import { withCatalog } from './collections.svelte';
import { counter, described } from './counted.svelte';
import { equipment } from './equipment.svelte';
import { aims } from './pauses.svelte';
import { progressOf, volumeSources } from './progress.svelte';
import { settings } from './settings.svelte';
import { currentDay } from './today.svelte';
import { workouts as own } from './workouts.svelte';

const saved = $derived(own.list.filter((w) => w.status === 'saved'));
const items = $derived(described(withCatalog(saved)));

/** Offene Muster der Woche von `day`. */
export const openIn = (day: string): PatternFamily[] => [...openCounts(progressOf(day, 1), aims(weekStart(day))).keys()];

/** Zur Wahl in der Woche von `date`. */
const pool = (date: string, minutes: number, place?: Location) =>
  fitting(items, minutes, pausesFor(date, currentDay.iso, settings.data.pauses), equipment.data.locations, place);
const sources = (date: string): SuggestSources => ({
  ...volumeSources(),
  count: counter(),
  pool: pool(date, settings.data.suggestMinutes),
});

const wish = (date: string) => wishFor(date, settings.data, volumeSources());

/** Heute (E-217): Dauer und Ort gelten nur hier; am nächsten Tag beginnt beides von vorn, der Ort bleibt wie auf Start gewählt. */
const FIRST = 3;
class TodayFit {
  private day = $state('');
  private own = $state<number | undefined>();
  private more = $state(0);
  private asked = $state('');
  private readonly fresh = $derived(this.day === currentDay.iso);

  readonly minutes = $derived(this.fresh && this.own !== undefined ? this.own : settings.data.suggestMinutes);
  private readonly all = $derived.by(() => {
    const today = currentDay.iso;
    return suggestDay(today, pool(today, this.minutes, equipment.filterPlace), wish(today), sources(today));
  });
  readonly shown = $derived(this.all.slice(0, FIRST + (this.fresh ? this.more : 0)));
  readonly hasMore = $derived(this.all.length > this.shown.length);

  /** „Noch ein Workout?“ gilt bis zum nächsten gemachten Workout oder Tag (E-339). `done` = heute gemacht. */
  wants(done: number): boolean {
    return !done || this.asked === `${currentDay.iso} ${done}`;
  }
  ask(done: number): void {
    this.asked = `${currentDay.iso} ${done}`;
  }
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

/** „Passt in die Woche“ für einen Tag, der Vorschlag dieses Tages zuerst. */
const PICKS = 5;
export function picksFor(day: string, proposal: Suggestion | undefined): Suggestion[] {
  const src = sources(day);
  const others = suggestDay(day, src.pool, wish(day), src).filter((s) => s.item.workout.id !== proposal?.item.workout.id);
  return [...(proposal ? [proposal] : []), ...others].slice(0, PICKS);
}

/** Vorschläge an den freien Tagen der Woche, je nach Wahl im Profil. */
export const weekSuggestions = (date: string): Map<string, Suggestion> =>
  settings.data.suggestMode === 'off' ? new Map() : suggestWeek(date, wish(date), sources(date));
