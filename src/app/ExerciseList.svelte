<script module lang="ts">
/** Letzte Suche und Filter in der Bibliothek, für den Weg zurück (B-176). */
let kept: ExerciseFilter = NO_FILTER;
</script>

<script lang="ts">
import { untrack } from 'svelte';
import { BODY_FOCUS, type Exercise, familyOf } from '../core/library/exercise';
import { type ExerciseFilter, filterExercises, isFiltered, matches, NO_FILTER } from '../core/library/filter';
import { sameName } from '../core/library/match';
import { EQUIP_FILTERS, toggleFocus } from '../core/library/tags';
import { ED, EQUIP_FILTER_LABEL, exerciseEquipLabel, FAMILY_LABEL, FOCUS_LABEL, LIB } from '../i18n/de';
import { EXERCISE_DRAG } from './editor/drag';
import { equipment } from './equipment.svelte';
import FilterBar from './FilterBar.svelte';
import { filterGroup } from './filter-groups';
import { router } from './router.svelte';
import { growing } from './ui/growing.svelte';
import Icon from './ui/Icon.svelte';

interface Props {
  exercises: readonly Exercise[];
  /** Im Editor: Antippen fügt die Übung ein, statt den Steckbrief zu öffnen (Doku 15). */
  onpick?: ((e: Exercise) => void) | undefined;
  /** Am PC: Zeilen lassen sich in den Editor ziehen (Doku 15 „Bibliothek daneben“). */
  draggable?: boolean;
  /** Stellen im Modul je Übung, die schon darin steht (E-186): dieselben Nummern wie im Editor. */
  places?: ReadonlyMap<string, readonly number[]> | undefined;
}
let { exercises, onpick, draggable = false, places }: Props = $props();

function dragStart(ev: DragEvent, e: Exercise) {
  ev.dataTransfer?.setData(EXERCISE_DRAG, e.id);
  if (ev.dataTransfer) ev.dataTransfer.effectAllowed = 'copy';
}

// Mit `onpick` ist es die Auswahl im Editor: Sie beginnt immer ohne Filter.
let filter = $state.raw<ExerciseFilter>(untrack(() => (!onpick && router.returned ? kept : NO_FILTER)));
$effect(() => {
  if (!onpick) kept = filter;
});
const current = $derived<ExerciseFilter>({ ...filter, place: equipment.filterPlace });
const shown = $derived(filterExercises(exercises, current));
const rows = growing(() => exercises.length);

const set = (change: Partial<ExerciseFilter>) => (filter = { ...filter, ...change });
const hits = (change: Partial<ExerciseFilter>) => exercises.some((e) => matches(e, { ...current, ...change }));
const groups = $derived([
  filterGroup({
    title: LIB.equip,
    options: EQUIP_FILTERS,
    label: (x) => EQUIP_FILTER_LABEL[x],
    hint: (x) => LIB.equipHint[x],
    chosen: filter.equip,
    onchange: (equip) => set({ equip }),
    hits: (equip) => hits({ equip }),
    any: true,
  }),
  filterGroup({
    title: LIB.focus,
    options: BODY_FOCUS,
    label: (x) => FOCUS_LABEL[x],
    chosen: filter.focus,
    onchange: (focus) => set({ focus }),
    hits: (focus) => hits({ focus }),
    toggle: toggleFocus,
  }),
]);

/** Gerät hinter den Mustern; steckt es schon im Namen (Airbike), steht „ohne Muster“ (E-027, E-127). */
function meta(e: Exercise): string {
  const equip = exerciseEquipLabel(e);
  if (!e.patterns.length) return sameName(equip, e.name) ? LIB.noPattern : equip;
  return ` · ${equip}`;
}

/** Muster einmal je Familie; Ergometer haben keins (E-027). */
function families(e: Exercise): string {
  const list = [...new Set(e.patterns.map(familyOf))];
  return list.map((f) => FAMILY_LABEL[f]).join(' · ');
}
</script>

<FilterBar
  search={LIB.search}
  query={filter.query}
  onquery={(query) => set({ query })}
  families={filter.families}
  onfamilies={(families) => set({ families })}
  {groups}
  filtered={isFiltered(current)}
  none={shown.length ? undefined : LIB.none}
  count={LIB.count(shown.length, exercises.length)}
  show={LIB.show(shown.length)}
  onreset={() => (filter = NO_FILTER)}
/>

{#if shown.length}
  <ul class="card list" aria-label={LIB.exercises}>
    {#each shown.slice(0, rows.count) as e (e.id)}
      {const at = $derived(places?.get(e.id))}
      <li>
        <button
          class="rowbtn"
          {draggable}
          ondragstart={(ev) => dragStart(ev, e)}
          onclick={() => (onpick ? onpick(e) : router.go({ tab: 'bibliothek', view: 'uebung', id: e.id }))}
        >
          <span class="text">
            <span class="name">{e.name}</span>
            <span class="meta">{#if e.patterns.length}<span class="pat">{families(e)}</span>{/if}{meta(e)}</span>
          </span>
          {#if at}<span class="at" role="img" aria-label={ED.pickedAt(at)}>{ED.pickedShort(at)}</span>{/if}
          {#if onpick}
            <Icon name="plus" />
          {:else}
            <Icon name="right" />
          {/if}
        </button>
      </li>
    {/each}
  </ul>
{/if}

<style>
  .list {
    list-style: none;
    margin: 0;
  }
  li {
    border-bottom: 1px solid var(--line);
  }
  .rowbtn {
    width: 100%;
    min-height: 60px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 10px 0;
    text-align: left;
    color: var(--ink);
  }
  .rowbtn > :global(svg) {
    flex-shrink: 0;
    color: var(--ink2);
  }
  .text {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
    flex: 1;
  }
  .at {
    flex-shrink: 0;
    min-width: 28px;
    height: 28px;
    padding: 0 8px;
    display: grid;
    place-items: center;
    border-radius: 999px;
    background: var(--acc-soft);
    color: var(--acc-ink);
    font-size: 14px;
    font-weight: 800;
  }
  li:last-child {
    border-bottom: 0;
  }
  .name {
    font-size: 16px;
    font-weight: 750;
  }
  .meta {
    font-size: 13px;
    color: var(--ink2);
  }
  .pat {
    color: var(--acc-ink);
    font-weight: 650;
  }
</style>
