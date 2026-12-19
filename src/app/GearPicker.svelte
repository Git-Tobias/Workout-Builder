<script lang="ts">
import type { Icon } from '../core/equipment/location';
import GearIcon from './ui/GearIcon.svelte';

// Mehrfachauswahl aus Equipment (Equipment auswählen, Bedingung anlegen; Entwurf E-154). Zeilen 56 px, Haken nicht nur über Farbe.
export interface PickItem {
  readonly id: string;
  readonly icon: Icon;
  readonly name: string;
  /** Klein darunter, z. B. der deutsche Begriff. */
  readonly sub?: string | undefined;
}
interface Props {
  items: readonly PickItem[];
  selected: ReadonlySet<string>;
  ontoggle: (id: string) => void;
}
let { items, selected, ontoggle }: Props = $props();
</script>

<div class="list">
  {#each items as d (d.id)}
    {@const on = selected.has(d.id)}
    <button class="row" role="checkbox" aria-checked={on} aria-label={d.name} onclick={() => ontoggle(d.id)}>
      <span class="sym"><GearIcon icon={d.icon} /></span>
      <span class="txt"><span class="name">{d.name}</span>{#if d.sub}<span class="sub">{d.sub}</span>{/if}</span>
      <span class="box" class:on aria-hidden="true">
        {#if on}<svg width="16" height="16" viewBox="0 0 24 24"><path d="m5 12 5 5 9-10" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" /></svg>{/if}
      </span>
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
  .sym {
    flex: none;
    width: 40px;
    height: 40px;
    display: grid;
    place-items: center;
    border-radius: 50%;
    background: var(--acc-soft);
    color: var(--acc-ink);
  }
  .txt {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .sub {
    font-size: 14px;
    color: var(--ink2);
  }
  .name {
    font-size: 16px;
    font-weight: 700;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .box {
    flex: none;
    width: 28px;
    height: 28px;
    display: grid;
    place-items: center;
    border-radius: 50%;
    border: 2px solid var(--line2);
  }
  .box.on {
    background: var(--acc);
    border-color: var(--acc);
    color: var(--on-acc);
  }
</style>
