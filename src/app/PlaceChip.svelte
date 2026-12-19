<script lang="ts">
import { EX, LIB, PLACES, placeSummary } from '../i18n/de';
import { equipment } from './equipment.svelte';
import Sheet from './ui/Sheet.svelte';

// Ort-Chip in Workouts und Übungen (E-151): zeigt nur, was am gewählten Ort machbar ist. Die Wahl bleibt gespeichert
// und ändert nicht den aktiven Ort. Ohne Orte gibt es keinen Chip.
let open = $state(false);
let error = $state('');
const current = $derived(equipment.filterPlace);

async function choose(id: string | undefined) {
  error = '';
  try {
    await equipment.setFilter(id);
    open = false;
  } catch (e) {
    error = `${EX.saveError} ${String(e)}`;
  }
}
</script>

{#if equipment.data.places.length}
  <button class="chip" aria-pressed={!!current} aria-haspopup="dialog" onclick={() => (open = true)}>
    <span class="name">{current?.name ?? LIB.place}</span>
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"
      ><path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" /></svg
    >
  </button>
{/if}

{#if open}
  <Sheet title={LIB.placeTitle} onclose={() => (open = false)}>
    <div class="list" role="radiogroup" aria-label={LIB.placeTitle}>
      <button class="row" role="radio" aria-checked={!current} onclick={() => choose(undefined)}>
        <span class="dot" aria-hidden="true"></span>
        <span class="text"><b>{LIB.placeAll}</b><small>{LIB.placeAllSub}</small></span>
      </button>
      {#each equipment.data.places as p (p.id)}
        <button class="row" role="radio" aria-checked={current?.id === p.id} onclick={() => choose(p.id)}>
          <span class="dot" aria-hidden="true"></span>
          <span class="text">
            <b>{p.name}{#if p.id === equipment.data.activeId}<span class="badge">{PLACES.active}</span>{/if}</b>
            <small>{placeSummary(p.gear, p.rules.length)}</small>
          </span>
        </button>
      {/each}
    </div>
    {#if error}<p class="error" role="alert">{error}</p>{/if}
    <p class="hint">{LIB.placeHint}</p>
  </Sheet>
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
  .list {
    border: 1px solid var(--line);
    border-radius: 24px;
    padding: 0 16px;
  }
  .row {
    width: 100%;
    min-height: 56px;
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 8px 0;
    text-align: left;
    border-bottom: 1px solid var(--line);
  }
  .row:last-child {
    border-bottom: 0;
  }
  .dot {
    flex: none;
    width: 24px;
    height: 24px;
    border-radius: 50%;
    border: 2px solid var(--line2);
  }
  .row[aria-checked="true"] .dot {
    border: 7px solid var(--acc);
  }
  .text {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  b {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 16px;
    font-weight: 750;
  }
  small,
  .hint {
    margin: 0;
    font-size: 14px;
    color: var(--ink2);
  }
  .badge {
    padding: 2px 10px;
    border-radius: 999px;
    background: var(--acc-soft);
    color: var(--acc-ink);
    font-size: 13px;
    font-weight: 700;
  }
</style>
