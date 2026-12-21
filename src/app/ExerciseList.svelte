<script lang="ts">
import { BODY_FOCUS, type Exercise, familyOf, PATTERN_FAMILIES, patternsOf } from '../core/library/exercise';
import { type ExerciseFilter, filterExercises, NO_FILTER } from '../core/library/filter';
import { sameName } from '../core/library/match';
import { EQUIP_TAGS, hasTags, NO_TAGS, toggled } from '../core/library/tags';
import { EQUIP_TAG_LABEL, EX, exerciseEquipLabel, FAMILY_LABEL, FOCUS_LABEL, LIB } from '../i18n/de';
import { EXERCISE_DRAG } from './editor/drag';
import { equipment } from './equipment.svelte';
import PlaceChip from './PlaceChip.svelte';
import { router } from './router.svelte';
import TagChip from './TagChip.svelte';
import SearchField from './ui/SearchField.svelte';

interface Props {
  exercises: readonly Exercise[];
  /** Im Editor: Antippen fügt die Übung ein, statt den Steckbrief zu öffnen (Doku 15). */
  onpick?: ((e: Exercise) => void) | undefined;
  /** Am PC: Zeilen lassen sich in den Editor ziehen (Doku 15 „Bibliothek daneben“). */
  draggable?: boolean;
}
let { exercises, onpick, draggable = false }: Props = $props();

function dragStart(ev: DragEvent, e: Exercise) {
  ev.dataTransfer?.setData(EXERCISE_DRAG, e.id);
  if (ev.dataTransfer) ev.dataTransfer.effectAllowed = 'copy';
}

// Startet wie im Entwurf mit „Meine Übungen“ (E-058); die Zeile darunter sagt, wie viele es insgesamt gibt.
let filter = $state<ExerciseFilter>({ query: '', mine: true, ...NO_TAGS });
const place = $derived(equipment.filterPlace);
const shown = $derived(filterExercises(exercises, { ...filter, place }));
const filtered = $derived(filter.query !== '' || filter.mine || hasTags(filter) || !!place);

/** Gerät hinter den Mustern; steckt es schon im Namen (Airbike), steht „ohne Muster“ (E-027, E-127). */
function meta(e: Exercise): string {
  const equip = exerciseEquipLabel(e);
  if (!e.primary) return sameName(equip, e.name) ? LIB.noPattern : equip;
  return ` · ${equip}`;
}

/** Setzt auch „Meine Übungen“ und den Ort-Chip zurück (Spezifikation Bibliothek). */
let resetError = $state('');

function reset() {
  filter = NO_FILTER;
  resetError = '';
  if (place) equipment.setFilter(undefined).catch((e: unknown) => (resetError = `${EX.saveError} ${String(e)}`));
}

/** Muster einmal je Familie, Hauptmuster zuerst; Ergometer haben keins (E-027). */
function families(e: Exercise): string {
  const list = [...new Set(patternsOf(e).map(familyOf))];
  return list.map((f) => FAMILY_LABEL[f]).join(' · ');
}
</script>

<SearchField value={filter.query} label={LIB.search} oninput={(query) => (filter = { ...filter, query })} />

<div class="chips" role="group" aria-label={LIB.filters}>
  <button class="chip" aria-pressed={filter.mine} onclick={() => (filter = { ...filter, mine: !filter.mine })}>{LIB.mine}</button>
  <PlaceChip />
  <TagChip title={LIB.focus} labels={FOCUS_LABEL} options={BODY_FOCUS} selected={filter.focus} onchange={(focus) => (filter = { ...filter, focus })} />
  <TagChip title={LIB.equip} labels={EQUIP_TAG_LABEL} options={EQUIP_TAGS} selected={filter.equip} onchange={(equip) => (filter = { ...filter, equip })} />
</div>
<div class="chips" role="group" aria-label={LIB.patterns}>
  {#each PATTERN_FAMILIES as f (f)}
    <button class="chip" aria-pressed={filter.families.includes(f)} onclick={() => (filter = { ...filter, families: toggled(filter.families, f) })}>{FAMILY_LABEL[f]}</button>
  {/each}
</div>

<p class="count">{LIB.count(shown.length, exercises.length)}{#if place}{` · ${LIB.placeAt(place.name)}`}{/if}</p>

{#if shown.length}
  <ul class="card list" aria-label={LIB.exercises}>
    {#each shown as e (e.id)}
      <li>
        <button
          class="rowbtn"
          {draggable}
          ondragstart={(ev) => dragStart(ev, e)}
          onclick={() => (onpick ? onpick(e) : router.go({ tab: 'bibliothek', view: 'uebung', id: e.id }))}
        >
          <span class="text">
            <span class="name">{e.name}</span>
            <span class="meta">{#if e.primary}<span class="pat">{families(e)}</span>{/if}{meta(e)}</span>
          </span>
          {#if onpick}
            <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" /></svg>
          {:else}
            <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"
              ><path d="m9 5 7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" /></svg
            >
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
    padding: 4px 16px;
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
  .rowbtn svg {
    flex-shrink: 0;
    color: var(--ink2);
  }
  .text {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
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
