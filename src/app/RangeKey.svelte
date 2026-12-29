<script lang="ts">
import type { ByRange } from '../core/calendar/sets';
import { RANGES, type Range } from '../core/rules/ranges';
import { num, RANGE_LABEL } from '../i18n/de';

// Namen und Zahlen zum Balken der Bereiche (E-321). Ohne Satz steht 0 da, denn genau das sucht man.
let { sets, chosen }: { sets: ByRange; chosen?: Range | undefined } = $props();
/** So viele Ziffern passen bei 360 px in eine Zeile, sonst werden es zwei zu zwei. */
const DIGITS = 6;
const wide = $derived(RANGES.map((r) => sets[r]).join('').length > DIGITS);
</script>

<div class="fit">
  <ul class={{ wide }}>
    {#each RANGES as r (r)}
      <li class={{ on: chosen === r }}><i style:background="var(--range-{r})"></i>{RANGE_LABEL[r]} <b>{num(sets[r])}</b></li>
    {/each}
  </ul>
</div>

<style>
  .fit {
    container-type: inline-size;
  }
  ul {
    display: flex;
    justify-content: space-between;
    gap: 2px 6px;
    margin: 0;
    padding: 0;
    list-style: none;
    font-size: 12px;
    line-height: 16px;
    color: var(--ink2);
  }
  li {
    display: flex;
    align-items: center;
    gap: 4px;
    white-space: nowrap;
  }
  i {
    width: 10px;
    height: 10px;
    border-radius: 3px;
  }
  b {
    font-weight: 750;
    color: var(--ink);
  }
  .on {
    font-weight: 750;
    color: var(--ink);
  }
  .wide {
    display: grid;
    grid-template-columns: 1fr 1fr;
  }
  @container (max-width: 292px) {
    ul {
      display: grid;
      grid-template-columns: 1fr 1fr;
    }
  }
</style>
