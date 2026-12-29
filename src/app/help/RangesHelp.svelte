<script lang="ts">
import { RANGES } from '../../core/rules/ranges';
import { HELP, PROG, RANGE_LABEL, rangeReps } from '../../i18n/de';
import Help from '../ui/Help.svelte';
import Points from './Points.svelte';

// Was ein Satz mit Gewicht ist und wann er Heavy, Moderate, Light oder Volume heißt (E-269, Regeln E-321).
</script>

<Help title={PROG.sets} small>
  <p>{HELP.sets}</p>
  <ul>
    {#each RANGES as r (r)}
      <li><i style:background="var(--range-{r})"></i><b>{RANGE_LABEL[r]}</b><span>{rangeReps(r)}</span></li>
    {/each}
  </ul>
  <Points items={HELP.setsPoints} />
</Help>

<style>
  ul {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  li {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  i {
    width: 14px;
    height: 14px;
    border-radius: 4px;
  }
  b {
    flex: 1;
    font-weight: 750;
  }
  span {
    font-size: 14px;
    color: var(--ink2);
  }
</style>
