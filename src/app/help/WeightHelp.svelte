<script lang="ts">
import { startWeights } from '../../core/rules/nuzzo';
import { RANGES } from '../../core/rules/ranges';
import { BWT, EXTRA_LABEL, HELP, kg, LT, num, PROFILE, RANGE_LABEL, W } from '../../i18n/de';
import Help from '../ui/Help.svelte';
import Points from './Points.svelte';
import Sum from './Sum.svelte';

// Arbeitsgewichte, 1RM und Last mit Körpergewicht (E-269): nur, was die Karte bei dieser Übung zeigt.
interface Props {
  /** Körpergewichtsübung mit Zusatz. */
  body: boolean;
  /** Es gibt eine Tabelle mit Bereichen. */
  table: boolean;
  /** Die Übung zählt Wdh, hat also Wdh-Bereiche und ein 1RM. */
  reps: boolean;
}
let { body, table, reps }: Props = $props();
const ONE_RM = 100;
const BODY = 80;
const EXTRA = 10;
const example = startWeights(ONE_RM);
const points = $derived<[string, string][]>([
  ...(body ? [[BWT.title, HELP.extra] as [string, string]] : []),
  ...(body && table ? [[BWT.share, HELP.share] as [string, string]] : []),
  ...(table && reps ? [[W.oneRm, HELP.oneRm] as [string, string]] : []),
]);
</script>

<Help title={LT.loadTitle}>
  {#if table}<p>{reps ? HELP.ranges : HELP.rangesFree}</p>{/if}
  {#if body}<Sum signs={['+', '=']} parts={[[kg(BODY), PROFILE.bodyweight], [kg(EXTRA), EXTRA_LABEL.dipBelt], [kg(BODY + EXTRA), LT.load]]} />{/if}
  {#if points.length}<Points items={points} />{/if}
  {#if table && reps && !body}
    <div class="example">
      <p>{HELP.oneRmExample(kg(ONE_RM))}</p>
      <Sum parts={RANGES.map((r) => [num(example[r] ?? 0), RANGE_LABEL[r]])} />
    </div>
  {/if}
</Help>

<style>
  .example {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .example > p {
    font-size: 14px;
    color: var(--ink2);
  }
</style>
