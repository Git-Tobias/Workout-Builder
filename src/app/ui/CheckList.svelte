<script lang="ts">
import Icon from './Icon.svelte';

// Liste mit Haken: mehrere wählbar (Als Zusatz, Sammlungen). Eine Wahl aus wenigen macht RadioList.
interface Item {
  readonly id: string;
  readonly name: string;
  readonly sub?: string | undefined;
  /** Gehört fest dazu und lässt sich nicht abwählen. */
  readonly fixed?: boolean;
}
interface Props {
  label: string;
  items: readonly Item[];
  selected: readonly string[];
  ontoggle: (id: string) => void;
}
let { label, items, selected, ontoggle }: Props = $props();
</script>

<div class="list" role="group" aria-label={label}>
  {#each items as x (x.id)}
    {const on = $derived(!!x.fixed || selected.includes(x.id))}
    <button class="row" aria-pressed={on} disabled={x.fixed} onclick={() => ontoggle(x.id)}>
      <span class="box" aria-hidden="true">{#if on}<Icon name="check" size={16} />{/if}</span>
      <span class="text"><b>{x.name}</b>{#if x.sub}<small>{x.sub}</small>{/if}</span>
    </button>
  {/each}
</div>

<style>
  /* Wie RadioList, mit Haken statt Punkt (Mehrfachauswahl). */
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
  .box {
    flex: none;
    width: 24px;
    height: 24px;
    display: grid;
    place-items: center;
    border-radius: 50%;
    border: 2px solid var(--line2);
  }
  .row[aria-pressed="true"] .box {
    border-color: var(--acc);
    background: var(--acc);
    color: var(--on-acc);
  }
  .text {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  b {
    overflow-wrap: anywhere;
    font-size: 16px;
    font-weight: 750;
  }
  small {
    font-size: 14px;
    color: var(--ink2);
  }
</style>
