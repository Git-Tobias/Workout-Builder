<script lang="ts" module>
import type { Glyph } from './ui/GearIcon.svelte';

// Auswahl aus Equipment (Equipment auswählen, Bedingung anlegen; Entwurf E-154), mit `single` genau eins (E-173). Zeilen 56 px, Haken nicht nur über Farbe.
export interface PickItem {
  readonly id: string;
  readonly icon: Glyph;
  readonly name: string;
  /** Klein darunter, z. B. der deutsche Begriff. */
  readonly sub?: string | undefined;
}
</script>

<script lang="ts">
import GearIcon from './ui/GearIcon.svelte';

interface Props {
  items: readonly PickItem[];
  selected: ReadonlySet<string>;
  /** Genau eins wählbar: Punkt statt Haken; die `radiogroup` setzt der Aufrufer. */
  single?: boolean;
  ontoggle: (id: string) => void;
}
let { items, selected, single = false, ontoggle }: Props = $props();
</script>

<div class="list">
  {#each items as d (d.id)}
    {@const on = selected.has(d.id)}
    <button class="row" role={single ? 'radio' : 'checkbox'} aria-checked={on} aria-label={d.name} onclick={() => ontoggle(d.id)}>
      <span class="sym"><GearIcon icon={d.icon} /></span>
      <span class="txt"><span class="name">{d.name}</span>{#if d.sub}<span class="sub">{d.sub}</span>{/if}</span>
      <span class="box" class:on class:single aria-hidden="true">
        {#if on && !single}<svg width="16" height="16" viewBox="0 0 24 24"><path d="m5 12 5 5 9-10" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" /></svg>{/if}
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
  /* Auswahlpunkt wie in RadioList. */
  .box.single {
    width: 24px;
    height: 24px;
  }
  .box.single.on {
    border-width: 7px;
    background: none;
  }
</style>
