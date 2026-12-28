<script lang="ts">
import type { Level } from '../../core/calendar/body';
import type { Region } from '../../core/library/region';
import type { Drawing } from './drawing';

// Figur von vorn und hinten (E-291). Die Umrisse stammen unverändert aus react-native-body-highlighter (MIT, public/figur-lizenz.txt);
// nur die Farbe je Region kommt von uns. Vorlesern sagt die Auswahl daneben dasselbe.
interface Props {
  drawing: Drawing;
  levels: Readonly<Record<Region, Level>>;
  /** Umrandet: gewählt oder mit der Tastatur erreicht. */
  marked?: Region | undefined;
  onpick?: (r: Region) => void;
}
let { drawing, levels, marked, onpick }: Props = $props();

/** Schmale Regionen wie die Unterarme trifft kein Finger genau: Es gilt die nächste im Umkreis, zusammen 48 px (E-097). */
const REACH = [0, 6, 12, 18, 24];
const AROUND = 12;

function pick(e: MouseEvent) {
  for (const r of REACH) {
    for (let i = 0; i < (r ? AROUND : 1); i++) {
      const a = (2 * Math.PI * i) / AROUND;
      const at = document.elementFromPoint(e.clientX + r * Math.cos(a), e.clientY + r * Math.sin(a));
      const region = at instanceof SVGElement ? (at.dataset.region as Region | undefined) : undefined;
      if (region) return onpick?.(region);
    }
  }
}
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class={['figure', { tap: onpick }]} aria-hidden="true" onclick={onpick && pick}>
  {#each [drawing.front, drawing.back] as side (side)}
    <svg viewBox={side.box}>
      <path class="rest" d={side.rest} />
      <path class="hair" d={side.hair} />
      {#each Object.entries(side.regions) as [region, d] (region)}
        <path class={['l' + levels[region as Region]]} data-region={region} {d} />
      {/each}
      {#if marked && side.regions[marked]}<path class="mark" d={side.regions[marked]} />{/if}
    </svg>
  {/each}
</div>

<style>
  .figure {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 4px;
  }
  .tap {
    cursor: pointer;
  }
  svg {
    display: block;
    width: 100%;
  }
  .rest {
    fill: var(--chip);
  }
  .hair {
    fill: var(--line);
  }
  .l0 {
    fill: var(--line2);
  }
  .l1 {
    fill: var(--level-1);
  }
  .l2 {
    fill: var(--level-2);
  }
  .l3 {
    fill: var(--level-3);
  }
  .mark {
    fill: none;
    stroke: var(--ink);
    stroke-width: 1.5;
    stroke-linejoin: round;
    vector-effect: non-scaling-stroke;
    pointer-events: none;
  }
</style>
