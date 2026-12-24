<script lang="ts">
import { DA } from '../../i18n/de';
import Icon from './Icon.svelte';

// Vergebene Sterne nur zum Lesen, dieselbe Form wie in der Auswahl (ui/Stars). Leer als Umriss, damit es nicht an der Farbe hängt.
interface Props {
  value: number;
  big?: boolean;
}
let { value, big = false }: Props = $props();
</script>

<span class={['stars', { big }]} role="img" aria-label={DA.starsOf(value)}>
  {#each [1, 2, 3, 4, 5] as n (n)}
    <span class={{ on: n <= value }}><Icon name="star" size={big ? 20 : 16} filled={n <= value} /></span>
  {/each}
</span>

<style>
  .stars {
    display: inline-flex;
    gap: 2px;
    color: var(--ink2);
  }
  .big {
    gap: 4px;
  }
  .stars > span {
    display: grid;
  }
  .on {
    color: var(--acc-ink);
  }
</style>
