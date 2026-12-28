<script lang="ts">
import { RANGES } from '../../core/rules/ranges';
import type { PatternTotal } from '../../core/workout/balance';
import { amountLabel, ED, FAMILY_LABEL, num, RANGE_LABEL } from '../../i18n/de';
import Icon from '../ui/Icon.svelte';

// Menge je Muster, Wdh auch je Bereich (Doku 15 „Bilanz im Editor“, E-125, E-250). Text statt Farbe, damit es ohne Farbe lesbar bleibt.
interface Props {
  totals: readonly PatternTotal[];
  /** Hat das Workout ein Warm-up oder Cool-down, das hier fehlt (E-277)? */
  easy: boolean;
}
let { totals, easy }: Props = $props();
</script>

{#if totals.length}
  <ul class="balance">
    {#each totals as t (t.family)}
      <li>
        <span class="fam"><Icon name={t.family} />{FAMILY_LABEL[t.family]}</span>
        <b>{amountLabel(t.amount)}</b>
        {#if t.amount.reps}
          <small>{RANGES.flatMap((r) => (t.byRange[r] ? [`${RANGE_LABEL[r]} ${num(t.byRange[r] ?? 0)}`] : [])).join(' · ')}</small>
        {/if}
      </li>
    {/each}
  </ul>
{:else}
  <p class="note">{ED.balanceEmpty}</p>
{/if}
{#if easy}<p class="note">{ED.balanceEasy}</p>{/if}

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
    font-weight: 800;
  }
  small {
    grid-column: 1 / -1;
    font-size: 13px;
    color: var(--ink2);
  }
  .note {
    margin: 0;
    font-size: 14px;
    color: var(--ink2);
  }
</style>
