<script lang="ts">
import SettingError from './SettingError.svelte';
import { settings } from './settings.svelte';
import Switch from './ui/Switch.svelte';

// Eine Einstellung mit An und Aus: Name mit Erklärung, rechts der Schalter (E-201).
interface Props {
  name: 'finalPush' | 'vibration';
  label: string;
  hint: string;
  onpick?: (on: boolean) => void;
}
let { name, label, hint, onpick }: Props = $props();

function pick(on: boolean) {
  settings.set(name, on);
  onpick?.(on);
}
</script>

<div class="setting">
  <Switch {label} {hint} checked={settings.data[name]} onchange={pick} />
  <SettingError {name} />
</div>

<style>
  /* Name wie in den Zeilen darüber und darunter. */
  .setting :global(.label) {
    font-weight: 750;
  }
</style>
