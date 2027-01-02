<script lang="ts" generics="K extends 'theme' | 'timerColors' | 'sound' | 'calendarStart' | 'figure' | 'suggestMode'">
import type { Snippet } from 'svelte';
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
  mark?: Snippet<[Settings[K]]> | undefined;
}
let { name, label, options, hint, onpick, mark }: Props = $props();

function pick(v: Settings[K]) {
  settings.set(name, v);
  onpick?.(v);
}
</script>

<div class="setting">
  <b>{label}</b>
  <Segmented {label} {options} value={settings.data[name]} onchange={pick} {mark} />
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
</style>
