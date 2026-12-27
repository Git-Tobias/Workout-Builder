<script module lang="ts">
/** Letzte Suche und Filter je Seite, für den Weg zurück (B-176). */
const kept = new Map<string, WorkoutFilter>();
</script>

<script lang="ts">
import { untrack } from 'svelte';
import { BODY_FOCUS } from '../core/library/exercise';
import { EQUIP_FILTERS, only, toggleEquip } from '../core/library/tags';
import { MAX_MINUTES_CHOICES } from '../core/settings';
import type { Workout } from '../core/timer/model';
import { CATEGORIES, TIMERS } from '../core/workout/category';
import {
  filterWorkouts,
  isFilteredWorkouts,
  type LibraryWorkout,
  NO_WORKOUT_FILTER,
  ORDERS,
  sortWorkouts,
  splitAtPlace,
  WORKOUT_SOURCES,
  type WorkoutFilter,
} from '../core/workout/find';
import type { StoredWorkout } from '../core/workout/schema';
import { COLL, EQUIP_FILTER_LABEL, FIT, FOCUS_LABEL, gapLines, LIB, num, WL } from '../i18n/de';
import CollectionsSheet from './CollectionsSheet.svelte';
import { collections, withCatalog } from './collections.svelte';
import { described } from './counted.svelte';
import { equipment } from './equipment.svelte';
import FilterBar from './FilterBar.svelte';
import { filterGroup } from './filter-groups';
import { historyLog } from './history.svelte';
import { router } from './router.svelte';
import { growing } from './ui/growing.svelte';
import WorkoutMenu from './WorkoutMenu.svelte';
import WorkoutRow from './WorkoutRow.svelte';

// Workout-Bibliothek (Entwurf W-Workouts, E-141): Suche und Filter wie bei den Übungen (E-244); ohne Filter
// in Abschnitten. Antippen öffnet das Briefing, dort geht es zu Start oder Anpassen; Entwürfe öffnen den Editor.
interface Props {
  own: readonly StoredWorkout[];
  onstart: (w: Workout) => void;
  /**
   * Seite, auf der die Liste steht: Zurück bringt dort Suche und Filter wieder, und langes Drücken öffnet das Menü (E-228).
   * In Blättern wählt man nur aus, und die Liste beginnt immer ohne Filter.
   */
  page?: 'start' | 'bibliothek';
}
let { own, onstart, page }: Props = $props();

const items = $derived(described(withCatalog(own)));
const sources = $derived(WORKOUT_SOURCES.filter((s) => items.some((w) => w.source === s)));
let wanted = $state.raw<WorkoutFilter>(untrack(() => (page && router.returned && kept.get(page)) || NO_WORKOUT_FILTER));
/** Alles, was unter „Sammlung“ zur Wahl steht, mit Namen: erst die festen, dann die eigenen (E-273). */
const names = $derived(new Map<string, string>([...sources.map((s) => [s, WL.source[s]] as const), ...collections.list.map((c) => [c.id, c.name] as const)]));
/** Eine gelöschte oder ausgeblendete Sammlung filtert nicht mehr. */
const filter = $derived<WorkoutFilter>({ ...wanted, sources: wanted.sources.filter((s) => names.has(s)) });
$effect(() => {
  if (page) kept.set(page, filter);
});
const place = $derived(equipment.filterPlace);
const found = $derived(filterWorkouts(items, filter));
const matched = $derived(filter.order ? sortWorkouts(found, filter.order, (id) => historyLog.last.get(id)) : found);
// Mit Ort-Chip: machbare oben, die übrigen ausgegraut mit Grund darunter (E-063, E-166).
const split = $derived(place ? splitAtPlace(matched, place) : undefined);
const shown = $derived(split ? split.ok : matched);
const blocked = $derived(split?.not.map((x) => x.item) ?? []);
const why = $derived(new Map(place ? (split?.not ?? []).map((x) => [x.item.workout.id, gapLines(x.gaps, place)] as const) : []));
const filtered = $derived(isFilteredWorkouts({ ...filter, place }));
const sections = $derived(sources.map((s) => ({ source: s, list: shown.filter((w) => w.source === s) })));
const drafts = $derived(new Set(own.filter((w) => w.status === 'draft').map((w) => w.id)));
const rows = growing(() => items.length);

const EQUIP = EQUIP_FILTERS.filter((x) => x !== 'bodyweight');
const MINUTES = MAX_MINUTES_CHOICES.filter((n) => n > 0);

const set = (change: Partial<WorkoutFilter>) => (wanted = { ...filter, ...change });
// Ohne Ort: Was dort nicht geht, steht weiter unten in der Liste.
const hits = (change: Partial<WorkoutFilter>) => filterWorkouts(items, { ...filter, ...change }).length > 0;
const sorting = $derived(
  filterGroup({
    title: WL.sort,
    options: ORDERS,
    label: (x) => WL.orders[x],
    chosen: ORDERS.filter((x) => x === filter.order),
    onchange: ([order]) => set({ order }),
    // Ohne ein Mal im Verlauf gibt es nichts umzuordnen.
    hits: ([order]) => items.some(({ workout }) => (order === 'best' ? historyLog.last.get(workout.id)?.stars : historyLog.last.has(workout.id))),
    toggle: only,
  }),
);
// Zuerst, was von außen vorgegeben ist (Equipment, Zeit), dann worauf man Lust hat.
const groups = $derived([
  filterGroup({
    title: LIB.equip,
    options: EQUIP,
    label: (x) => EQUIP_FILTER_LABEL[x],
    hint: (x) => LIB.equipHint[x],
    chosen: filter.equip,
    onchange: (equip) => set({ equip }),
    hits: (equip) => hits({ equip }),
    toggle: toggleEquip,
  }),
  filterGroup({
    title: WL.duration,
    options: MINUTES,
    label: num,
    active: FIT.upTo,
    chosen: MINUTES.filter((n) => n === filter.minutes),
    onchange: ([minutes]) => set({ minutes }),
    hits: ([minutes]) => hits({ minutes }),
    toggle: only,
  }),
  filterGroup({
    title: WL.category,
    options: CATEGORIES,
    label: (x) => WL.categories[x],
    hint: (x) => WL.categoryHint[x],
    chosen: CATEGORIES.filter((x) => x === filter.category),
    onchange: ([category]) => set({ category }),
    hits: ([category]) => hits({ category }),
    toggle: only,
  }),
  {
    ...filterGroup({
      title: WL.sources,
      options: [...names.keys()],
      label: (x) => names.get(x) ?? x,
      chosen: filter.sources,
      onchange: (list) => set({ sources: list }),
      hits: (list) => hits({ sources: list }),
      any: true,
    }),
    // In Blättern wählt man nur aus.
    action: page && { label: COLL.edit, name: COLL.editOwn, run: () => (editing = true) },
  },
  filterGroup({
    title: WL.timer,
    options: TIMERS,
    label: (x) => WL.timers[x],
    chosen: TIMERS.filter((x) => x === filter.timer),
    onchange: ([timer]) => set({ timer }),
    hits: ([timer]) => hits({ timer }),
    toggle: only,
  }),
  filterGroup({
    title: LIB.focus,
    options: BODY_FOCUS,
    label: (x) => FOCUS_LABEL[x],
    chosen: filter.focus,
    onchange: (focus) => set({ focus }),
    hits: (focus) => hits({ focus }),
  }),
]);

/** Blatt „Eigene Sammlungen“, über dem Filter. */
let editing = $state(false);
/** Lange gedrücktes Workout. */
let menu = $state.raw<Workout | undefined>();

/** Entwürfe sind noch nicht fertig: der Editor zeigt, was fehlt (Doku 15). */
function open(w: LibraryWorkout) {
  if (drafts.has(w.workout.id)) router.go({ tab: 'bibliothek', view: 'bauen', id: w.workout.id });
  else onstart(w.workout);
}
</script>

<FilterBar
  search={WL.search}
  query={filter.query}
  onquery={(query) => set({ query })}
  families={filter.families}
  onfamilies={(families) => set({ families })}
  first={sorting}
  {groups}
  {filtered}
  none={shown.length || blocked.length ? undefined : WL.none}
  count={WL.count(shown.length, items.length)}
  show={WL.show(shown.length)}
  onreset={() => (wanted = NO_WORKOUT_FILTER)}
/>

{#snippet list(ws: readonly LibraryWorkout[], label: string, reasons?: ReadonlyMap<string, readonly string[]>)}
  <ul class="card list" aria-label={label}>
    {#each ws.slice(0, rows.count) as w (w.workout.id)}
      <li><WorkoutRow {w} draft={drafts.has(w.workout.id)} reasons={reasons?.get(w.workout.id)} onopen={() => open(w)} onhold={page && (() => (menu = w.workout))} /></li>
    {/each}
  </ul>
{/snippet}

{#if filtered}
  {#if shown.length}{@render list(shown, WL.search)}{/if}
  {#if blocked.length}
    <h2 class="section">{WL.notHere(blocked.length)}</h2>
    {@render list(blocked, WL.notHere(blocked.length), why)}
  {/if}
{:else}
  {#each sections as s (s.source)}
    {#if s.list.length}
      <h2 class="section">{WL.source[s.source]}</h2>
      {@render list(s.list, WL.source[s.source])}
    {/if}
  {/each}
{/if}

{#if menu}<WorkoutMenu w={menu} draft={drafts.has(menu.id)} onclose={() => (menu = undefined)} />{/if}
{#if editing}<CollectionsSheet onclose={() => (editing = false)} />{/if}

<style>
  .section {
    margin: 8px 0 -4px;
    font-size: 13px;
    font-weight: 700;
    color: var(--ink2);
    text-transform: uppercase;
    letter-spacing: 0.4px;
  }
  .list {
    list-style: none;
    margin: 0;
  }
  li {
    border-bottom: 1px solid var(--line);
  }
  li:last-child {
    border-bottom: 0;
  }
</style>
