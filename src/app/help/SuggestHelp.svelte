<script lang="ts">
import { HELP } from '../../i18n/de';
import Help from '../ui/Help.svelte';
import type { IconName } from '../ui/icons';
import Points from './Points.svelte';

// Die Regeln der Vorschläge in Kürze (E-218, E-269), in der Reihenfolge von `HELP.suggestRules`.
const ICONS: readonly IconName[] = ['squat', 'pause', 'stopwatch', 'arrowUp', 'swap', 'star'];
</script>

<Help title={HELP.suggestHow}>
  <p>{HELP.suggestIntro}</p>
  <Points items={HELP.suggestRules} icons={ICONS} />
</Help>
