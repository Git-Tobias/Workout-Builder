<script lang="ts">
import type { Transition } from '../../core/timer/model';
import { ED } from '../../i18n/de';
import Segmented from '../ui/Segmented.svelte';
import Sheet from '../ui/Sheet.svelte';
import Stepper from '../ui/Stepper.svelte';

// Übergang zwischen zwei Modulen, geöffnet dort, wo er wirkt (E-100, E-185).
interface Props {
  transition: Transition;
  onchange: (t: Transition) => void;
  onclose: () => void;
}
let { transition: t, onchange, onclose }: Props = $props();

const setKind = (kind: Transition['kind']) => onchange(kind === 'direct' ? { kind } : { kind, sec: t.kind === 'direct' ? 60 : t.sec });
</script>

<Sheet title={ED.transition} {onclose}>
  <Segmented
    label={ED.transition}
    options={(['direct', 'rest', 'countdown'] as const).map((k) => ({ value: k, label: ED.transitionKinds[k] }))}
    value={t.kind}
    onchange={setKind}
  />
  {#if t.kind !== 'direct'}
    <Stepper label={ED.transitionSec} value={t.sec} step={5} min={5} max={600} onchange={(sec) => onchange({ ...t, sec })} />
  {/if}
  <button class="pill solid" onclick={onclose}>{ED.done}</button>
</Sheet>
