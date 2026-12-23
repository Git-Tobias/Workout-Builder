<script lang="ts">
import { MAX_SEC } from '../core/settings';
import SettingError from './SettingError.svelte';
import { settings } from './settings.svelte';
import Stepper from './ui/Stepper.svelte';

// Eine Einstellung in Sekunden: Name mit Erklärung, rechts der Zähler (E-200).
interface Props {
  name: keyof typeof MAX_SEC;
  label: string;
  unit: string;
  step: number;
}
let { name, label, unit, step }: Props = $props();
</script>

<div class="setting">
  <Stepper {label} {unit} {step} min={0} max={MAX_SEC[name]} value={settings.data[name]} onchange={(v) => settings.set(name, v)} />
  <SettingError {name} />
</div>

<style>
  /* Name und Erklärung wie in den Zeilen darüber (ui/LinkRow). */
  .setting :global(.label) {
    font-weight: 750;
  }
  .setting :global(.label small) {
    font-size: 13px;
    font-weight: 400;
  }
</style>
