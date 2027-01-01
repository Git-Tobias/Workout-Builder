<script lang="ts">
import { HELP } from '../../i18n/de';
import Help from '../ui/Help.svelte';
import Icon from '../ui/Icon.svelte';
import Points from './Points.svelte';

// Was Warm-up und Cool-down zählen, neben anderen Modulen und allein (E-277, E-280, E-338, E-339).
</script>

{#snippet mark(yes: boolean)}
  <td class={{ yes }}>{#if yes}<Icon name="check" size={20} />{:else}<span aria-hidden="true">–</span>{/if}<span class="sr">{yes ? HELP.counts : HELP.countsNot}</span></td>
{/snippet}

<Help title={HELP.easy} small>
  <p>{HELP.easyWhy}</p>
  <table>
    <thead>
      <tr><td></td><th scope="col">{HELP.easyIn}</th><th scope="col">{HELP.easyAlone}</th></tr>
    </thead>
    <tbody>
      {#each HELP.easyRows as r (r.name)}
        <tr><th scope="row">{r.name}</th>{@render mark(r.within)}{@render mark(r.alone)}</tr>
      {/each}
    </tbody>
  </table>
  <Points items={HELP.easyPoints} />
</Help>

<style>
  table {
    width: 100%;
    border-collapse: collapse;
  }
  tr {
    border-bottom: 1px solid var(--line);
  }
  tbody tr:last-child {
    border-bottom: 0;
  }
  td,
  thead th {
    width: 84px;
    text-align: center;
  }
  thead th {
    padding-bottom: 8px;
    font-size: 13px;
    font-weight: 700;
    color: var(--ink2);
  }
  td:first-child {
    width: auto;
  }
  tbody th {
    height: 44px;
    text-align: left;
    font-weight: 650;
  }
  tbody td {
    color: var(--ink2);
  }
  .yes {
    color: var(--ink);
  }
  .yes :global(svg) {
    display: inline-block;
    vertical-align: middle;
  }
</style>
