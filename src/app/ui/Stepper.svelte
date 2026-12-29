<script lang="ts">
import type { ComponentProps } from 'svelte';
import Counter from './Counter.svelte';
import Icon from './Icon.svelte';
import type { IconName } from './icons';

// Zeile mit Zähler −/+ (E-097: sichtbar 32 px, Tippfläche 48 px); alles zur Zahl selbst steht in ui/Counter.
interface Props extends Omit<ComponentProps<typeof Counter>, 'field'> {
  /** Name für Vorleser, wenn die Beschriftung mehrmals dasteht („Gewicht Front Squat“). */
  name?: string;
  unit?: string;
  /** Symbol vor der Bezeichnung, z. B. das Muster (E-191). */
  icon?: IconName;
}
let { label, name = label, unit, icon, ...counter }: Props = $props();
</script>

<div class="row" role="group" aria-label={name}>
  {#if icon}<Icon name={icon} />{/if}
  <span class="name">{label}{#if unit}<small>{unit}</small>{/if}</span>
  <Counter label={name} {...counter} />
</div>

<style>
  .row {
    min-height: 48px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    font-size: 16px;
  }
  .row > :global(.ctl) {
    margin-left: auto;
  }
  .name {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
</style>
