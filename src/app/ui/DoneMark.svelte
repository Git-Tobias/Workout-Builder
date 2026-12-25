<script lang="ts">
import Icon from './Icon.svelte';

// Der grüne Haken (E-179): das eine Zeichen für „erledigt“ in der ganzen App. Grün gibt es nur hier.
interface Props {
  /** 16 = nur das ✓ ohne Kreis, neben einem Namen. */
  size?: 16 | 24 | 40;
}
let { size = 40 }: Props = $props();
</script>

<span class={["done", { round: size > 16 }]} style:width="{size}px" style:height="{size}px" aria-hidden="true"><Icon name="check" size={size === 40 ? 20 : 16} /></span>

<style>
  .done {
    flex-shrink: 0;
    display: grid;
    place-items: center;
    color: var(--done-ink);
  }
  .round {
    border-radius: 50%;
    background: var(--done-soft);
  }
</style>
