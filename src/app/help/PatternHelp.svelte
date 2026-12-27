<script lang="ts">
import type { Pattern } from '../../core/library/exercise';
import { EX, HELP, PATTERN_EXAMPLES, PATTERN_LABEL } from '../../i18n/de';
import Help from '../ui/Help.svelte';
import Icon from '../ui/Icon.svelte';
import Points from './Points.svelte';

// H oder V, und wann ein weiteres Muster zählt (E-269, Regeln E-204 und E-268, Doku 13).
const DIRECTED = ['pushH', 'pushV', 'pullH', 'pullV'] as const satisfies readonly Pattern[];
</script>

<Help title={EX.patterns} small>
  <p>{HELP.direction}</p>
  <ul>
    {#each DIRECTED as p (p)}
      <li><Icon name={p} size={28} /><b>{PATTERN_LABEL[p]}</b><span>{HELP.toward[p]}</span><small>{PATTERN_EXAMPLES[p].join(', ')}</small></li>
    {/each}
  </ul>
  <Points items={HELP.patternPoints} />
</Help>

<style>
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
  }
  li {
    display: flex;
    flex-direction: column;
    padding: 12px;
    border-radius: var(--r-inner);
    background: var(--bg);
  }
  b {
    margin-top: 6px;
    font-weight: 750;
  }
  span {
    font-size: 14px;
  }
  small {
    font-size: 13px;
    color: var(--ink2);
  }
</style>
