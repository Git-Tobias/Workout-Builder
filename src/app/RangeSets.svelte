<script lang="ts">
import { type ByRange, sumOf } from '../core/calendar/sets';
import { RANGES, type Range } from '../core/rules/ranges';
import { num, PROG, RANGE_LABEL } from '../i18n/de';
import RangesHelp from './help/RangesHelp.svelte';
import RangeBar from './RangeBar.svelte';
import Icon from './ui/Icon.svelte';

// „Sätze mit Gewicht“ über der Figur (E-321): Summe, geteilter Balken und je Bereich eine Taste.
interface Props {
  sets: ByRange;
  /** Workouts, deren Sätze fehlen. */
  missing: number;
  chosen: Range | undefined;
  onpick: (r: Range) => void;
}
let { sets, missing, chosen, onpick }: Props = $props();
</script>

<div class="sets">
  <div class="top">
    <div class="titled"><h3>{PROG.sets}</h3><RangesHelp /></div>
    <b>{num(sumOf(sets))}</b>
  </div>
  <RangeBar {sets} {chosen} tall />
  <div class="pick" role="group" aria-label={PROG.pickRange}>
    {#each RANGES as r (r)}
      <button aria-pressed={chosen === r} onclick={() => onpick(r)}>
        <strong>{#if chosen !== r}<i style:background="var(--range-{r})"></i>{/if}{num(sets[r])}</strong>
        <span>{RANGE_LABEL[r]}</span>
        {#if chosen === r}<em><Icon name="close" size={16} /></em>{/if}
      </button>
    {/each}
  </div>
  {#if missing}<p>{PROG.missingSets(missing)}</p>{/if}
</div>

<style>
  .sets {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .top {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 12px;
  }
  .top b {
    font-size: 16px;
    font-weight: 750;
  }
  p {
    margin: 0;
    font-size: 12px;
    color: var(--ink2);
  }
  .pick {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 6px;
  }
  button {
    position: relative;
    min-height: 52px;
    padding: 6px 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    border-radius: var(--r-inner);
    background: var(--chip);
    color: var(--ink);
  }
  strong {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 16px;
    line-height: 18px;
    font-weight: 800;
  }
  i {
    width: 10px;
    height: 10px;
    border-radius: 3px;
  }
  span {
    font-size: 13px;
    font-weight: 650;
    color: var(--ink2);
  }
  em {
    position: absolute;
    top: 3px;
    right: 3px;
    display: grid;
    scale: 0.75;
  }
  [aria-pressed="true"],
  [aria-pressed="true"] span {
    background: var(--acc);
    color: var(--on-acc);
  }
</style>
