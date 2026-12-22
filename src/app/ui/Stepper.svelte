<script lang="ts">
import Icon from './Icon.svelte';
import type { IconName } from './icons';
import NumberField from './NumberField.svelte';
import StepButton from './StepButton.svelte';

// Zähler −/+ (E-097: sichtbar 32 px, Tippfläche 48 px); die Zahl dazwischen lässt sich auch eintippen (E-184).
interface Props {
  label: string;
  value: number;
  step: number;
  min: number;
  max: number;
  unit?: string;
  /** Symbol vor der Bezeichnung, z. B. das Muster (E-191). */
  icon?: IconName;
  /** Eigene Anzeige des Werts, z. B. „2:00“ bei einer Pace (E-159); dann nur mit − und +. */
  format?: (v: number) => string;
  onchange: (v: number) => void;
}
let { label, value, step, min, max, unit, icon, format, onchange }: Props = $props();

// Zum nächsten vollen Schritt: 225 m wird mit + zu 230, nicht zu 240 (eingetippte Werte liegen auch dazwischen).
const EPS = 1e-6;
const go = (by: -1 | 1) => {
  const next = by > 0 ? Math.floor(value / step + EPS) + 1 : Math.ceil(value / step - EPS) - 1;
  onchange(Math.min(max, Math.max(min, next * step)));
};
</script>

<div class="row" role="group" aria-label={label}>
  {#if icon}<Icon name={icon} />{/if}
  <span class="label">{label}{#if unit}<small>{unit}</small>{/if}</span>
  <span class="ctl">
    <StepButton {label} dir="less" disabled={value <= min} onclick={() => go(-1)} />
    {#if format}
      <output aria-live="polite">{format(value)}</output>
    {:else}
      <NumberField {label} {value} {min} {max} whole={Number.isInteger(step)} {onchange} />
    {/if}
    <StepButton {label} dir="more" disabled={value >= max} onclick={() => go(1)} />
  </span>
</div>

<style>
  .row {
    min-height: 48px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    font-size: 16px;
  }
  .ctl {
    margin-left: auto;
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .label {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  output {
    min-width: 48px;
    text-align: center;
    font-size: 18px;
    font-weight: 750;
  }
  small {
    font-size: 12px;
    font-weight: 600;
    color: var(--ink2);
  }
</style>
