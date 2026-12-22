<script lang="ts">
import { BODY_FOCUS, PATTERN_FAMILIES } from '../core/library/exercise';
import { EQUIP_TAGS, hasTags, toggled } from '../core/library/tags';
import type { Workout } from '../core/timer/model';
import {
  describeWorkouts,
  filterWorkouts,
  type LibraryWorkout,
  NO_WORKOUT_FILTER,
  type SourcedWorkout,
  splitAtPlace,
  WORKOUT_SOURCES,
  type WorkoutFilter,
} from '../core/workout/find';
import type { StoredWorkout } from '../core/workout/schema';
import { ED, EQUIP_TAG_LABEL, EX, FAMILY_LABEL, FOCUS_LABEL, formatLabel, gapLines, LIB, WL } from '../i18n/de';
import { equipment } from './equipment.svelte';
import { historyLog } from './history.svelte';
import { library } from './library.svelte';
import PlaceChip from './PlaceChip.svelte';
import { router } from './router.svelte';
import TagChip from './TagChip.svelte';
import { currentDay } from './today.svelte';
import SearchField from './ui/SearchField.svelte';

// Workout-Bibliothek (Entwurf W-Workouts, E-141): Suche, Herkunft und Muster wie bei den Übungen; ohne Filter
// in Abschnitten. Antippen öffnet das Briefing, dort geht es zu Start oder Anpassen; Entwürfe öffnen den Editor.
interface Props {
  own: readonly StoredWorkout[];
  /** Beispiele und Startbestand, fest mit der App ausgeliefert. */
  catalog: readonly SourcedWorkout[];
  onstart: (w: Workout) => void;
}
let { own, catalog, onstart }: Props = $props();

const items = $derived(describeWorkouts([...own.map((workout) => ({ workout, source: 'own' as const })), ...catalog], library.exercises));
const sources = $derived(WORKOUT_SOURCES.filter((s) => items.some((w) => w.source === s)));
let filter = $state<WorkoutFilter>(NO_WORKOUT_FILTER);
const place = $derived(equipment.filterPlace);
const matched = $derived(filterWorkouts(items, filter));
// Mit Ort-Chip: machbare oben, die übrigen ausgegraut mit Grund darunter (E-063, E-166).
const split = $derived(place ? splitAtPlace(matched, place) : undefined);
const shown = $derived(split ? split.ok : matched);
const blocked = $derived(split?.not.map((x) => x.item) ?? []);
const why = $derived(new Map(place ? (split?.not ?? []).map((x) => [x.item.workout.id, gapLines(x.gaps, place)] as const) : []));
const filtered = $derived(filter.query.trim() !== '' || filter.source !== undefined || hasTags(filter) || !!place);
const sections = $derived(sources.map((s) => ({ source: s, list: shown.filter((w) => w.source === s) })));
const drafts = $derived(new Set(own.filter((w) => w.status === 'draft').map((w) => w.id)));
const today = $derived(currentDay.iso);

/** Setzt auch den Ort-Chip auf „Alle Orte“ (Spezifikation Start). */
let resetError = $state('');

function reset() {
  filter = NO_WORKOUT_FILTER;
  resetError = '';
  if (place) equipment.setFilter(undefined).catch((e: unknown) => (resetError = `${EX.saveError} ${String(e)}`));
}

/** Entwürfe sind noch nicht fertig: der Editor zeigt, was fehlt (Doku 15). */
function open(w: LibraryWorkout) {
  if (drafts.has(w.workout.id)) router.go({ tab: 'bibliothek', view: 'bauen', id: w.workout.id });
  else onstart(w.workout);
}

/** Muster (höchstens drei), Formate und Dauer; die Dauer bricht nie zwischen Zahl und „min“ um (P-12). */
function meta(w: LibraryWorkout): { pat: string; formats: string; est: string } {
  return {
    pat: w.families
      .slice(0, 3)
      .map((f) => FAMILY_LABEL[f])
      .join(' · '),
    formats: w.workout.modules.map((m) => formatLabel(m.format)).join(' + '),
    est: w.sec > 0 ? ED.estimate(w.sec) : '',
  };
}
</script>

<SearchField value={filter.query} label={WL.search} oninput={(query) => (filter = { ...filter, query })} />

<div class="chips" role="group" aria-label={LIB.filters}>
  <PlaceChip />
  <TagChip title={LIB.focus} labels={FOCUS_LABEL} options={BODY_FOCUS} selected={filter.focus} onchange={(focus) => (filter = { ...filter, focus })} />
  <TagChip title={LIB.equip} labels={EQUIP_TAG_LABEL} options={EQUIP_TAGS} selected={filter.equip} onchange={(equip) => (filter = { ...filter, equip })} />
  <!-- Herkunft im selben Band, für Vorleser als eigene Gruppe. -->
  <div class="sources" role="group" aria-label={WL.sources}>
    {#each sources.length > 1 ? sources : [] as s (s)}
      <button class="chip" aria-pressed={filter.source === s} onclick={() => (filter = { ...filter, source: filter.source === s ? undefined : s })}>
        {WL.source[s]}
      </button>
    {/each}
  </div>
</div>
<div class="chips" role="group" aria-label={LIB.patterns}>
  {#each PATTERN_FAMILIES as f (f)}
    <button class="chip" aria-pressed={filter.families.includes(f)} onclick={() => (filter = { ...filter, families: toggled(filter.families, f) })}>{FAMILY_LABEL[f]}</button>
  {/each}
</div>

{#if filtered}<p class="count">{WL.count(shown.length, items.length)}{#if place}{` · ${LIB.placeAt(place.name)}`}{/if}</p>{/if}

{#snippet list(ws: readonly LibraryWorkout[], label: string, reasons?: ReadonlyMap<string, readonly string[]>)}
  <ul class="card list" aria-label={label}>
    {#each ws as w (w.workout.id)}
      {@const m = meta(w)}
      {@const u = historyLog.usage.get(w.workout.id)}
      {@const r = reasons?.get(w.workout.id)}
      <li class:dim={!!r}>
        <button class="rowbtn" onclick={() => open(w)}>
          <span class="text">
            <span class="top">
              <span class="name">{w.workout.name || ED.untitled}</span>
              {#if drafts.has(w.workout.id)}<span class="badge">{ED.draft}</span>
              {:else if u}<span class="usage">{WL.usage(u, today)}</span>{/if}
            </span>
            {#if r}
              {#each r as line (line)}<span class="meta">{line}</span>{/each}
            {:else}
              <span class="meta"
                >{#if m.pat}<span class="pat">{m.pat}</span>{#if m.formats || m.est}{' · '}{/if}{/if}{m.formats}{#if m.est}{m.formats ? ' · ' : ''}<span class="est">{m.est}</span>{/if}</span
              >
            {/if}
          </span>
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"
            ><path d="m9 5 7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" /></svg
          >
        </button>
      </li>
    {/each}
  </ul>
{/snippet}

{#if !shown.length && !blocked.length}
  <div class="card empty">
    <p>{WL.none}</p>
    <button class="pill outline" onclick={reset}>{LIB.resetFilter}</button>
    {#if resetError}<p class="error" role="alert">{resetError}</p>{/if}
  </div>
{:else if filtered}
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

<style>
  .chips {
    display: flex;
    gap: 8px;
    overflow-x: auto;
    padding: 8px 20px;
    margin: -8px -20px;
    scrollbar-width: none;
  }
  .sources {
    display: flex;
    gap: 8px;
  }
  .count {
    margin: 0;
    font-size: 13px;
    color: var(--ink2);
  }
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
    padding: 4px 16px;
  }
  li {
    border-bottom: 1px solid var(--line);
  }
  li:last-child {
    border-bottom: 0;
  }
  /* Nicht machbar am Ort: Name wie Nebentext, weiter antippbar (E-166). */
  .dim .name {
    color: var(--ink2);
  }
  .rowbtn {
    width: 100%;
    min-height: 60px;
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px 0;
    text-align: left;
    color: var(--ink);
  }
  .rowbtn svg {
    flex-shrink: 0;
    color: var(--ink2);
  }
  .text {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }
  .top {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 8px;
  }
  .name {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 16px;
    font-weight: 750;
  }
  .usage {
    flex-shrink: 0;
    font-size: 13px;
    color: var(--ink2);
  }
  .badge {
    flex-shrink: 0;
    padding: 2px 10px;
    border-radius: 999px;
    background: var(--warn-bg);
    color: var(--warn-fg);
    font-size: 13px;
    font-weight: 700;
  }
  .meta {
    font-size: 13px;
    color: var(--ink2);
  }
  .est {
    white-space: nowrap;
  }
  .pat {
    color: var(--acc-ink);
    font-weight: 650;
  }
  .empty {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .empty p {
    margin: 0;
    font-size: 14px;
    color: var(--ink2);
  }
</style>
