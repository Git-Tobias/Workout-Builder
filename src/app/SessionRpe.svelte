<script lang="ts">
import type { ModuleResult } from '../core/timer/engine';
import type { Workout } from '../core/timer/model';
import { onlyEasy } from '../core/workout/edit';
import { easyResults } from '../core/workout/history';
import type { ReviewDraft } from '../core/workout/review';
import { DA, moduleHead } from '../i18n/de';
import EasyHelp from './help/EasyHelp.svelte';
import RpeHelp from './help/RpeHelp.svelte';
import Parts from './ui/Parts.svelte';
import RpeCells from './ui/RpeCells.svelte';

// Gesamt-RPE und darunter je Warm-up und Cool-down eine eigene (E-280): So verzerrt ein langes, leichtes Warm-up die Belastung nicht.
// Gibt es nichts anderes, zählt keine Belastung und damit auch keine RPE (E-338).
interface Props {
  workout: Workout;
  results: readonly ModuleResult[];
  draft: ReviewDraft;
  /** Beim Nachtragen ein Feld unter den Minuten, in „Danach“ Überschriften unter „Wie war’s?“. */
  field?: boolean;
}
let { workout, results, draft = $bindable(), field = false }: Props = $props();
const tag = $derived(field ? 'span' : 'h3');
const easy = $derived(easyResults(workout, results));
</script>

{#if onlyEasy(workout)}
<div class="titled"><p class="hint">{DA.onlyEasy}</p><EasyHelp /></div>
{:else}
<div class="titled">
  <svelte:element this={tag} class={['label', { field }]}>{DA.sessionRpe}</svelte:element>
  <RpeHelp of="session" easy={!!easy.length} />
  {#if easy.length}<span class="hint">{DA.without(easy.map((x) => x.module.role))}</span>{/if}
</div>
<RpeCells label={DA.sessionRpe} value={draft.sessionRpe} onchange={(v) => (draft.sessionRpe = v)} />
{#each easy as { module, result } (result.moduleIndex)}
  {const head = $derived(moduleHead(module))}
  <svelte:element this={tag} class={['label', { field }]}><Parts text={head} /></svelte:element>
  <RpeCells label={DA.rpeOf(head)} easy value={draft.easyRpe[result.moduleIndex]} onchange={(v) => (draft.easyRpe[result.moduleIndex] = v)} />
{/each}
{#if easy.length}<p class="hint">{DA.easyOpen}</p>{/if}
{/if}

<style>
  .field {
    font-size: 16px;
    font-weight: 400;
    color: inherit;
  }
</style>
