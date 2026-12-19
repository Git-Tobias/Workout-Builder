<script lang="ts">
import Sheet from './Sheet.svelte';

// Blatt mit einer Wahl aus wenigen Zeilen (Ort-Chip, Ort des Workouts, Equipment je Ort). Antippen wählt; das
// Schließen entscheidet der Aufrufer, damit ein Fehler im Blatt stehen bleibt (B-044).
export interface Choice {
  id: string;
  name: string;
  sub?: string;
  warn?: boolean;
}
interface Props {
  title: string;
  choices: Choice[];
  value: string;
  onchoose: (id: string) => void;
  onclose: () => void;
  hint?: string;
  error?: string;
}
let { title, choices, value, onchoose, onclose, hint, error }: Props = $props();
</script>

<Sheet {title} {onclose}>
  <div class="list" role="radiogroup" aria-label={title}>
    {#each choices as c (c.id)}
      <button class="row" role="radio" aria-checked={c.id === value} onclick={() => onchoose(c.id)}>
        <span class="dot" aria-hidden="true"></span>
        <span class="text"><b>{c.name}</b>{#if c.sub}<small class:warn={c.warn}>{c.sub}</small>{/if}</span>
      </button>
    {/each}
  </div>
  {#if error}<p class="error" role="alert">{error}</p>{/if}
  {#if hint}<p class="hint">{hint}</p>{/if}
</Sheet>

<style>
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
    font-size: 16px;
    font-weight: 750;
  }
  small,
  .hint {
    margin: 0;
    font-size: 14px;
    color: var(--ink2);
  }
  small.warn {
    color: var(--warn-fg);
  }
</style>
