<script lang="ts">
import type { ByRange } from '../core/calendar/sets';
import { RANGES, type Range } from '../core/rules/ranges';

// Geteilter Balken der Bereiche (E-321): Breite = Sätze. Der gewählte Teil steht höher, die Farben bleiben. Nur Bild, die Zahlen
// stehen daneben.
interface Props {
  sets: ByRange;
  chosen?: Range | undefined;
  tall?: boolean;
}
let { sets, chosen, tall = false }: Props = $props();
</script>

<span class={['bar', { tall, some: chosen }]} aria-hidden="true">
  {#each RANGES as r (r)}{#if sets[r]}<i class={{ on: chosen === r }} style:flex-grow={sets[r]} style:background="var(--range-{r})"></i>{/if}{/each}
</span>

<style>
  .bar {
    display: flex;
    align-items: center;
    gap: 2px;
    height: 14px;
  }
  .tall {
    height: 20px;
  }
  /* Ohne Satz bleibt eine dünne Linie stehen. */
  .bar:not(:has(i)) {
    height: 2px;
    background: var(--line2);
  }
  i {
    flex: 1 1 0;
    min-width: 4px;
    height: 100%;
    border-radius: 4px;
    transition: height 0.18s ease;
  }
  .some i:not(.on) {
    height: 6px;
  }
  @media (prefers-reduced-motion: reduce) {
    i {
      transition: none;
    }
  }
</style>
