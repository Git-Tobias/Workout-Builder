<script lang="ts" generics="K extends 'theme' | 'sound' | 'calendarStart' | 'figure' | 'suggestMode'">
import type { Settings } from '../core/settings';
import SettingError from './SettingError.svelte';
import { settings } from './settings.svelte';
import Segmented from './ui/Segmented.svelte';

// Eine Einstellung mit wenigen Möglichkeiten: Name, Umschalter darunter, bei Bedarf ein Satz zur gewählten (E-199).
interface Props {
  name: K;
  label: string;
  options: readonly { value: Settings[K]; label: string }[];
  hint?: string | undefined;
  onpick?: ((v: Settings[K]) => void) | undefined;
}
let { name, label, options, hint, onpick }: Props = $props();

function pick(v: Settings[K]) {
  settings.set(name, v);
  onpick?.(v);
}
</script>

<div class="setting">
  <b>{label}</b>
  <Segmented {label} {options} value={settings.data[name]} onchange={pick} />
  {#if hint}<p class="hint">{hint}</p>{/if}
  <SettingError {name} />
</div>

<style>
  .setting {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  b {
    font-size: 16px;
    font-weight: 750;
  }
  .hint {
    margin: 0;
    font-size: 13px;
    color: var(--ink2);
  }
</style>
