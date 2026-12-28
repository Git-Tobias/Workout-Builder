<script lang="ts">
import { HELP, kg, NEXT, W } from '../../i18n/de';
import Help from '../ui/Help.svelte';
import Points from './Points.svelte';
import Sum from './Sum.svelte';

// Woher die Vorschläge kommen und wo sie gelten (E-269, Regeln E-288).
</script>

<Help title={NEXT.title}>
  <p>{HELP.next}</p>
  <Sum signs={['→']} parts={[[W.reps(12), kg(24)], [W.reps(8), kg(28)]]} />
  <Points items={HELP.nextPoints} />
</Help>
