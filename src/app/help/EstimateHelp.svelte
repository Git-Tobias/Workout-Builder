<script lang="ts">
import { REST_SHARE } from '../../core/workout/balance';
import { CAL, HELP, min, PROG, percent, REST } from '../../i18n/de';
import { library } from '../library.svelte';
import Help from '../ui/Help.svelte';
import Points from './Points.svelte';
import Sum from './Sum.svelte';

// Woher „≈ 20 min“ kommt und wo man es ändert (E-269, Regeln E-099 und E-266).
interface Props {
  /** Nur die Bilanz zeigt auch Sätze (E-322). */
  sets?: boolean;
}
let { sets = false }: Props = $props();
const TOTAL = 600;
const rest = TOTAL * REST_SHARE;
</script>

<Help title={HELP.estimateTitle} small>
  <p>{HELP.estimate}</p>
  <Sum signs={['+', '=']} parts={[[min(TOTAL - rest), HELP.work], [min(rest), HELP.breath], [`≈ ${min(TOTAL)}`, CAL.minutes]]} />
  <Points items={[[HELP.tempo, HELP.tempoText], [REST.title, HELP.restText(percent(library.restPercent))], [HELP.amrap, HELP.amrapText], ...(sets ? [[PROG.sets, HELP.plannedSets] as const] : [])]} />
</Help>
