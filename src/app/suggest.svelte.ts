// Vorschläge aus den geladenen Daten (E-217, E-218): für Heute, für „+“ in Planen und für die freien Tage einer Woche.
import { weekStart } from '../core/calendar/dates';
import { openCounts } from '../core/calendar/goals';
import { fitting, type Suggestion, type SuggestSources, suggestDay, suggestWeek, wishFor } from '../core/calendar/suggest';
import { patternCounter } from '../core/calendar/week';
import type { Location } from '../core/equipment/location';
import type { PatternFamily } from '../core/library/exercise';
import { describeWorkouts } from '../core/workout/find';
import { CATALOG } from './catalog';
import { equipment } from './equipment.svelte';
import { goals } from './goals.svelte';
import { library } from './library.svelte';
import { progressOf, volumeSources } from './progress.svelte';
import { settings } from './settings.svelte';
import { currentDay } from './today.svelte';
import { workouts as own } from './workouts.svelte';

const saved = $derived(own.list.filter((w) => w.status === 'saved'));
const items = $derived(describeWorkouts([...saved.map((workout) => ({ workout, source: 'own' as const })), ...CATALOG], library.exercises));
const count = $derived(patternCounter(library.exercises));

/** Offene Muster der Woche von `day`. */
export const openIn = (day: string): PatternFamily[] => [...openCounts(progressOf(day, 1), goals.get(weekStart(day))).keys()];

const pool = (minutes: number, place?: Location) => fitting(items, minutes, equipment.data.locations, place);
const sources = (): SuggestSources => ({ ...volumeSources(), count, pool: pool(settings.data.suggestMinutes) });

const wish = (date: string) => wishFor(date, settings.data, volumeSources());

/** Heute (E-217): Dauer und Ort gelten nur hier; am nächsten Tag beginnt beides von vorn, der Ort bleibt wie auf Start gewählt. */
const FIRST = 3;
class TodayFit {
  private day = $state('');
  private own = $state<number | undefined>();
  private more = $state(0);
  private readonly fresh = $derived(this.day === currentDay.iso);

  readonly minutes = $derived(this.fresh && this.own !== undefined ? this.own : settings.data.suggestMinutes);
  private readonly all = $derived(suggestDay(currentDay.iso, pool(this.minutes, equipment.filterPlace), wish(currentDay.iso), sources()));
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

/** „Passt in die Woche“ für einen Tag, der Vorschlag dieses Tages zuerst. */
const PICKS = 5;
export function picksFor(day: string, proposal: Suggestion | undefined): Suggestion[] {
  const src = sources();
  const others = suggestDay(day, src.pool, wish(day), src).filter((s) => s.item.workout.id !== proposal?.item.workout.id);
  return [...(proposal ? [proposal] : []), ...others].slice(0, PICKS);
}

/** Vorschläge an den freien Tagen der Woche, je nach Wahl im Profil. */
export const weekSuggestions = (date: string): Map<string, Suggestion> =>
  settings.data.suggestMode === 'off' ? new Map() : suggestWeek(date, wish(date), sources());
