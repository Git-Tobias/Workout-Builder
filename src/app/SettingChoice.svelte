<script lang="ts" generics="K extends keyof Settings">
import type { Settings } from '../core/settings';
import { EX } from '../i18n/de';
import { settings } from './settings.svelte';
import Segmented from './ui/Segmented.svelte';

// Eine Einstellung: Name, Umschalter darunter, bei Bedarf ein Satz zur gewählten Option. Gilt sofort (E-199).
interface Props {
  name: K;
  label: string;
  options: readonly { value: Settings[K]; label: string }[];
  hint?: string | undefined;
  onpick?: ((v: Settings[K]) => void) | undefined;
}
let { name, label, options, hint, onpick }: Props = $props();
let error = $state('');

function pick(v: Settings[K]) {
  error = '';
  try {
    settings.set({ [name]: v });
  } catch (e) {
    error = `${EX.saveError} ${String(e)}`;
  }
  onpick?.(v);
}
</script>

<div class="setting">
  <b>{label}</b>
  <Segmented {label} {options} value={settings.data[name]} onchange={pick} />
  {#if hint}<p>{hint}</p>{/if}
  {#if error}<p class="error" role="alert">{error}</p>{/if}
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
  p:not(.error) {
    margin: 0;
    font-size: 13px;
    color: var(--ink2);
  }
</style>
