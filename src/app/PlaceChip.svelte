<script lang="ts">
import { EX, failure, LIB, placeSummary } from '../i18n/de';
import { equipment } from './equipment.svelte';
import ChoiceSheet from './ui/ChoiceSheet.svelte';
import Icon from './ui/Icon.svelte';

// Ort-Chip auf Heute (E-217), derselbe Ort wie im Blatt „Filter“ der Bibliothek (E-151, E-244): nur, was dort machbar ist.
// Standard „Alle Orte“; die Wahl bleibt gespeichert. Ohne Orte gibt es keinen Chip.
let open = $state(false);
let error = $state('');
const current = $derived(equipment.filterPlace);
const choices = $derived([
  { id: '', name: LIB.placeAll, sub: LIB.placeAllSub },
  ...equipment.data.locations.map((l) => ({ id: l.id, name: l.name, sub: placeSummary(l) })),
]);

async function choose(id: string) {
  error = '';
  try {
    await equipment.setFilter(id || undefined);
    open = false;
  } catch (e) {
    error = failure(EX.saveError, e);
  }
}
</script>

{#if equipment.data.locations.length}
  <button class="chip" aria-pressed={!!current} aria-haspopup="dialog" onclick={() => (open = true)}>
    <span class="name">{current?.name ?? LIB.place}</span>
    <Icon name="down" size={16} />
  </button>
{/if}

{#if open}
  <ChoiceSheet title={LIB.placeTitle} {choices} value={current?.id ?? ''} onchoose={choose} onclose={() => (open = false)} {error} />
{/if}

<style>
  /* Im waagerecht scrollenden Chip-Band nie schrumpfen; lange Namen kürzen mit „…“ (P-12). */
  .chip {
    flex: none;
  }
  .name {
    max-width: 180px;
    overflow: hidden;
    text-overflow: ellipsis;
  }
</style>
