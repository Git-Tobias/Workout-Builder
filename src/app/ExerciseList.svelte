<script lang="ts">
import { type Exercise, familyOf, PATTERN_FAMILIES, type PatternFamily, patternsOf } from '../core/library/exercise';
import { type ExerciseFilter, filterExercises } from '../core/library/filter';
import { exerciseEquipLabel, FAMILY_LABEL, LIB } from '../i18n/de';
import { EXERCISE_DRAG } from './editor/drag';
import { router } from './router.svelte';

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
let filter = $state<ExerciseFilter>({ query: '', mine: true, families: [] });
const shown = $derived(filterExercises(exercises, filter));
const filtered = $derived(filter.query !== '' || filter.mine || filter.families.length > 0);

function toggleFamily(f: PatternFamily) {
  const has = filter.families.includes(f);
  filter = { ...filter, families: has ? filter.families.filter((x) => x !== f) : [...filter.families, f] };
}

/** Gerät hinter den Mustern; steckt es schon im Namen (Airbike), steht „ohne Muster“ (E-027, E-127). */
function meta(e: Exercise): string {
  const equip = exerciseEquipLabel(e);
  if (!e.primary) return equip.toLowerCase() === e.name.toLowerCase() ? LIB.noPattern : equip;
  return ` · ${equip}`;
}

/** Muster einmal je Familie, Hauptmuster zuerst; Ergometer haben keins (E-027). */
function families(e: Exercise): string {
  const list = [...new Set(patternsOf(e).map(familyOf))];
  return list.map((f) => FAMILY_LABEL[f]).join(' · ');
}
</script>

<label class="search">
  <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"
    ><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="2.2" /><path d="m16 16 4 4" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" /></svg
  >
  <input type="search" placeholder={LIB.search} aria-label={LIB.search} value={filter.query} oninput={(e) => (filter = { ...filter, query: e.currentTarget.value })} enterkeyhint="search" />
</label>

<div class="chips" role="group" aria-label={LIB.patterns}>
  <button class="chip" aria-pressed={filter.mine} onclick={() => (filter = { ...filter, mine: !filter.mine })}>{LIB.mine}</button>
  {#each PATTERN_FAMILIES as f (f)}
    <button class="chip" aria-pressed={filter.families.includes(f)} onclick={() => toggleFamily(f)}>{FAMILY_LABEL[f]}</button>
  {/each}
</div>

<p class="count">{shown.length} {LIB.of} {exercises.length} {LIB.exercises}</p>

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
      <button class="pill outline" onclick={() => (filter = { query: '', mine: false, families: [] })}>{LIB.resetFilter}</button>
    {/if}
  </div>
{/if}

<style>
  .search {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 52px;
    padding: 0 18px;
    border-radius: 999px;
    background: var(--surf);
    border: 1.5px solid var(--line2);
    color: var(--ink2);
  }
  .search:focus-within {
    border-color: var(--acc-ink);
  }
  input {
    flex: 1;
    min-width: 0;
    border: 0;
    outline: 0;
    background: none;
    font: inherit;
    font-size: 16px;
    color: var(--ink);
  }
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
