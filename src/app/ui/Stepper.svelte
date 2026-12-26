<script lang="ts">
import Icon from './Icon.svelte';
import type { IconName } from './icons';
import NumberField from './NumberField.svelte';
import StepButton from './StepButton.svelte';

// Zähler −/+ (E-097: sichtbar 32 px, Tippfläche 48 px); die Zahl dazwischen lässt sich auch eintippen (E-184).
interface Props {
  label: string;
  /** Name für Vorleser, wenn die Beschriftung mehrmals dasteht („Gewicht Front Squat“). */
  name?: string;
  /** Fehlt, solange nichts eingetragen ist („–“). */
  value: number | undefined;
  /** `value` ist nur geschätzt; dieselbe Zahl eingetippt zählt dann auch (B-246). */
  guessed?: boolean;
  step: number;
  min: number;
  max: number;
  /** Feste Stufen statt `step`, aufsteigend: − und + springen zur nächsten (Gewichte am Ort). */
  stops?: readonly number[] | undefined;
  unit?: string;
  /** Symbol vor der Bezeichnung, z. B. das Muster (E-191). */
  icon?: IconName;
  /** Eigene Anzeige des Werts, z. B. „2:00“ bei einer Pace (E-159); dann nur mit − und +. */
  format?: (v: number) => string;
  onchange: (v: number) => void;
}
let { label, name = label, value, guessed = false, step, min, max, stops, unit, icon, format, onchange }: Props = $props();

// Zum nächsten vollen Schritt: 225 m wird mit + zu 230, nicht zu 240 (eingetippte Werte liegen auch dazwischen).
const EPS = 1e-6;
const at = $derived(value ?? 0);
const next = (by: -1 | 1): number => {
  if (stops?.length) return (by > 0 ? stops.find((x) => x > at + EPS) : [...stops].reverse().find((x) => x < at - EPS)) ?? at;
  const n = by > 0 ? Math.floor(at / step + EPS) + 1 : Math.ceil(at / step - EPS) - 1;
  return Math.min(max, Math.max(min, n * step));
};
</script>

<div class="row" role="group" aria-label={name}>
  {#if icon}<Icon name={icon} />{/if}
  <span class="label">{label}{#if unit}<small>{unit}</small>{/if}</span>
  <span class="ctl">
    <StepButton label={name} dir="less" disabled={next(-1) >= at} onclick={() => onchange(next(-1))} />
    {#if format}
      <output aria-live="polite">{format(at)}</output>
    {:else}
      <NumberField label={name} {value} {guessed} {min} {max} whole={Number.isInteger(step)} {onchange} />
    {/if}
    <StepButton label={name} dir="more" disabled={next(1) <= at} onclick={() => onchange(next(1))} />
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
