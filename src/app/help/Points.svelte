<script lang="ts">
import Icon from '../ui/Icon.svelte';
import type { IconName } from '../ui/icons';

// Stichworte mit je einem kurzen Satz, für die Erklärungen (E-269).
interface Props {
  items: readonly (readonly [name: string, text: string])[];
  /** Je Stichwort ein Symbol davor. */
  icons?: readonly IconName[];
}
let { items, icons = [] }: Props = $props();
</script>

<dl>
  {#each items as [name, text], i (name)}
    {const icon = $derived(icons[i])}
    <div class={{ icon }}>
      {#if icon}<span aria-hidden="true"><Icon name={icon} /></span>{/if}
      <dt>{name}</dt>
      <dd>{text}</dd>
    </div>
  {/each}
</dl>

<style>
  dl {
    display: flex;
    flex-direction: column;
    gap: 16px;
    margin: 0;
  }
  .icon {
    display: grid;
    grid-template-columns: 40px 1fr;
    column-gap: 12px;
  }
  span {
    grid-row: span 2;
    display: grid;
    place-items: center;
    width: 40px;
    height: 40px;
    border-radius: 999px;
    background: var(--chip);
  }
  dt {
    margin-bottom: 2px;
    font-weight: 750;
  }
  dd {
    margin: 0;
    font-size: 14px;
    color: var(--ink2);
  }
</style>
