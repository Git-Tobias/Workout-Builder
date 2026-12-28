<script lang="ts">
import Icon from './Icon.svelte';
import type { IconName } from './icons';
import Parts from './Parts.svelte';
import { radios } from './radios';

// Wahl aus wenigen Zeilen mit Punkt (Ort-Chip, Gewichtsart …); im Blatt über ChoiceSheet oder direkt auf der Seite.
export interface Choice {
  id: string;
  name: string;
  sub?: string;
  /** Symbol vor dem Namen, z. B. das Muster (E-191). */
  icon?: IconName;
  warn?: boolean;
}
interface Props {
  label: string;
  choices: Choice[];
  value: string;
  onchoose: (id: string) => void;
}
let { label, choices, value, onchoose }: Props = $props();
</script>

<div class="list" role="radiogroup" aria-label={label} {@attach radios}>
  {#each choices as c (c.id)}
    <button class="row" role="radio" aria-checked={c.id === value} onclick={() => onchoose(c.id)}>
      <span class="dot" aria-hidden="true"></span>
      {#if c.icon}<Icon name={c.icon} size={24} />{/if}
      <span class="text"><b>{c.name}</b>{#if c.sub}<small class={{ warn: c.warn }}><Parts text={c.sub} /></small>{/if}</span>
    </button>
  {/each}
</div>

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
  small {
    margin: 0;
    font-size: 14px;
    color: var(--ink2);
  }
  small.warn {
    color: var(--warn-fg);
  }
</style>
