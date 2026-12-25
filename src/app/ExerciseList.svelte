<script module lang="ts">
/** Letzte Suche und Filter in der Bibliothek, für den Weg zurück (B-176). */
let kept: ExerciseFilter = NO_FILTER;
</script>

<script lang="ts">
import { untrack } from 'svelte';
import { BODY_FOCUS, type Exercise, familyOf, PATTERN_FAMILIES } from '../core/library/exercise';
import { type ExerciseFilter, filterExercises, NO_FILTER } from '../core/library/filter';
import { sameName } from '../core/library/match';
import { EQUIP_TAGS, hasTags, toggled, toggleFocus } from '../core/library/tags';
import { ED, EQUIP_TAG_LABEL, EX, exerciseEquipLabel, FAMILY_LABEL, FOCUS_LABEL, LIB } from '../i18n/de';
import { EXERCISE_DRAG } from './editor/drag';
import { equipment } from './equipment.svelte';
import PlaceChip from './PlaceChip.svelte';
import { router } from './router.svelte';
import TagChip from './TagChip.svelte';
import Icon from './ui/Icon.svelte';
import SearchField from './ui/SearchField.svelte';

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
const place = $derived(equipment.filterPlace);
const shown = $derived(filterExercises(exercises, { ...filter, place }));
const filtered = $derived(filter.query !== '' || hasTags(filter) || !!place);

/** Gerät hinter den Mustern; steckt es schon im Namen (Airbike), steht „ohne Muster“ (E-027, E-127). */
function meta(e: Exercise): string {
  const equip = exerciseEquipLabel(e);
  if (!e.patterns.length) return sameName(equip, e.name) ? LIB.noPattern : equip;
  return ` · ${equip}`;
}

let resetError = $state('');

/** Setzt auch den Ort-Chip zurück (Spezifikation Bibliothek). */
function reset() {
  filter = NO_FILTER;
  resetError = '';
  if (place) equipment.setFilter(undefined).catch((e: unknown) => (resetError = `${EX.saveError} ${String(e)}`));
}

/** Muster einmal je Familie; Ergometer haben keins (E-027). */
function families(e: Exercise): string {
  const list = [...new Set(e.patterns.map(familyOf))];
  return list.map((f) => FAMILY_LABEL[f]).join(' · ');
}
</script>

<SearchField value={filter.query} label={LIB.search} oninput={(query) => (filter = { ...filter, query })} />

<div class="chips" role="group" aria-label={LIB.filters}>
  <PlaceChip />
  <TagChip title={LIB.focus} labels={FOCUS_LABEL} options={BODY_FOCUS} selected={filter.focus} toggle={toggleFocus} onchange={(focus) => (filter = { ...filter, focus })} />
  <TagChip title={LIB.equip} labels={EQUIP_TAG_LABEL} options={EQUIP_TAGS} selected={filter.equip} any onchange={(equip) => (filter = { ...filter, equip })} />
</div>
<div class="chips" role="group" aria-label={LIB.patterns}>
  {#each PATTERN_FAMILIES as f (f)}
    <button class="chip" aria-pressed={filter.families.includes(f)} onclick={() => (filter = { ...filter, families: toggled(filter.families, f) })}><Icon name={f} />{FAMILY_LABEL[f]}</button>
  {/each}
</div>

<!-- Ohne Filter steht die Zahl schon im Reiter (E-174). -->
{#if filtered}<p class="count">{LIB.count(shown.length, exercises.length)}{#if place}{` · ${LIB.placeAt(place.name)}`}{/if}</p>{/if}

{#if shown.length}
  <ul class="card list" aria-label={LIB.exercises}>
    {#each shown as e (e.id)}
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
{:else}
  <div class="card empty">
    <p>{LIB.none}</p>
    {#if filtered}
      <button class="pill outline" onclick={reset}>{LIB.resetFilter}</button>
      {#if resetError}<p class="error" role="alert">{resetError}</p>{/if}
    {/if}
  </div>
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
  .count {
    margin: 0;
    font-size: 13px;
    color: var(--ink2);
  }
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
