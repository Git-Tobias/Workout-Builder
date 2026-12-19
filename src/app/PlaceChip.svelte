<script lang="ts">
import { EX, LIB, placeSummary } from '../i18n/de';
import { equipment } from './equipment.svelte';
import ChoiceSheet from './ui/ChoiceSheet.svelte';

// Ort-Chip in Workouts und Übungen (E-151, E-154): zeigt nur, was am gewählten Ort machbar ist. Standard „Alle Orte“;
// die Wahl bleibt gespeichert. Ohne Orte gibt es keinen Chip.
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
    error = `${EX.saveError} ${String(e)}`;
  }
}
</script>

{#if equipment.data.locations.length}
  <button class="chip" aria-pressed={!!current} aria-haspopup="dialog" onclick={() => (open = true)}>
    <span class="name">{current?.name ?? LIB.place}</span>
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"
      ><path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" /></svg
    >
  </button>
{/if}

{#if open}
  <ChoiceSheet title={LIB.placeTitle} {choices} value={current?.id ?? ''} onchoose={choose} onclose={() => (open = false)} {error} />
{/if}

<style>
  /* Im waagerecht scrollenden Chip-Band nie schrumpfen; lange Namen kürzen mit „…“ (P-12). */
  .chip {
    flex: none;
    display: inline-flex;
    align-items: center;
    gap: 4px;
  }
  .name {
    max-width: 180px;
    overflow: hidden;
    text-overflow: ellipsis;
  }
</style>
