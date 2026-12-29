<script lang="ts">
import { CAL, DA, HELP, num, PROG } from '../../i18n/de';
import Help from '../ui/Help.svelte';
import LoadBar from '../ui/LoadBar.svelte';
import Sum from './Sum.svelte';

// Woraus die Belastung entsteht und wie man sie liest (E-269, Regeln E-208 und E-214).
interface Props {
  /** Den Balken aus „Belastung der Woche“ erklären. Im Fortschritt steht die Legende schon am Diagramm, neben kleiner Schrift. */
  bar?: boolean;
}
let { bar = false }: Props = $props();
const MINUTES = 20;
const RPE = 8;
</script>

<Help title={PROG.load} small={!bar}>
  <p>{HELP.load}</p>
  <Sum signs={['×', '=']} parts={[[num(MINUTES), CAL.minutes], [num(RPE), DA.sessionRpe], [num(MINUTES * RPE), PROG.load]]} />
  <p>{HELP.loadEasy}</p>
  {#if bar}
    <div class="bar" aria-hidden="true">
      <LoadBar done={250} planned={110} average={300} scale={400} />
      <p class="key"><span><i class="done"></i>{CAL.done}</span><span><i class="planned"></i>{CAL.planned}</span><span><i class="line"></i>{HELP.average}</span></p>
    </div>
  {/if}
  <p>{HELP.loadAverage}</p>
</Help>

<style>
  .bar {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .key {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 16px;
    font-size: 13px;
    color: var(--ink2);
  }
  .key span {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }
  .key i {
    width: 14px;
    height: 8px;
    border-radius: 4px;
  }
  .done {
    background: var(--acc);
  }
  .planned {
    border: 1.5px solid var(--acc-ink);
  }
  .key .line {
    width: 2px;
    height: 14px;
    background: var(--ink);
  }
</style>
