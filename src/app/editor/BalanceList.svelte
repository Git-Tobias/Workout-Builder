<script lang="ts">
import { RANGES } from '../../core/rules/ranges';
import type { PatternTotal, plannedSets } from '../../core/workout/balance';
import { amountLabel, DA, ED, FAMILY_LABEL, PROG } from '../../i18n/de';
import Icon from '../ui/Icon.svelte';
import Parts from '../ui/Parts.svelte';

// Menge je Muster und Sätze mit Gewicht je Bereich (Doku 15 „Bilanz im Editor“, E-250, E-322). Text statt Farbe, damit es ohne
// Farbe lesbar bleibt.
interface Props {
  totals: readonly PatternTotal[];
  sets: ReturnType<typeof plannedSets> | undefined;
  /** Hat das Workout ein Warm-up oder Cool-down, das hier fehlt (E-277)? */
  easy: boolean;
  /** Hat es sonst nichts und zählt deshalb gar nicht (E-338)? */
  alone: boolean;
}
let { totals, sets, easy, alone }: Props = $props();
/** „3 Sätze Heavy · 2 Sätze Moderate“, wie in der Figur; ohne Satz mit Gewicht leer. */
const ranges = (t: PatternTotal) =>
  RANGES.flatMap((r) => {
    const n = sets?.get(t.family)?.[r];
    return n ? [PROG.setsIn(n, r)] : [];
  }).join(' · ');
</script>

{#if alone}
  <p class="note">{DA.onlyEasy}</p>
{:else if totals.length}
  <ul class="balance">
    {#each totals as t (t.family)}
      <li>
        <span class="fam"><Icon name={t.family} />{FAMILY_LABEL[t.family]}</span>
        <b>{amountLabel(t.amount)}</b>
        {#if sets?.has(t.family)}<small><Parts text={ranges(t)} /></small>{/if}
      </li>
    {/each}
  </ul>
{:else}
  <p class="note">{ED.balanceEmpty}</p>
{/if}
{#if easy && !alone}<p class="note">{ED.balanceEasy}</p>{/if}

<style>
  .balance {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  li {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 2px 12px;
    padding: 10px 0;
    border-top: 1px solid var(--line);
  }
  li:first-child {
    border-top: 0;
  }
  .fam {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 16px;
    font-weight: 750;
  }
  b {
    font-size: 16px;
    font-weight: 750;
  }
  small {
    grid-column: 1 / -1;
  }
</style>
