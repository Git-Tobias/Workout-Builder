<script lang="ts">
import { num } from '../../i18n/de';

// Zähler −/+ (E-097: sichtbar 32 px, Tippfläche 48 px).
interface Props {
  label: string;
  value: number;
  step: number;
  min: number;
  max: number;
  unit?: string;
  /** Eigene Anzeige des Werts, z. B. „2:00“ bei einer Pace (E-159). */
  format?: (v: number) => string;
  onchange: (v: number) => void;
}
let { label, value, step, min, max, unit, format = num, onchange }: Props = $props();

const set = (v: number) => onchange(Math.min(max, Math.max(min, Math.round(v / step) * step)));
</script>

<div class="row" role="group" aria-label={label}>
  <span class="label">{label}{#if unit}<small>{unit}</small>{/if}</span>
  <span class="ctl">
    <button class="pm" aria-label="{label} weniger" disabled={value <= min} onclick={() => set(value - step)}>−</button>
    <output aria-live="polite">{format(value)}</output>
    <button class="pm" aria-label="{label} mehr" disabled={value >= max} onclick={() => set(value + step)}>+</button>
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
  .pm {
    position: relative;
    width: 32px;
    height: 32px;
    border-radius: 50%;
    background: var(--chip);
    font-size: 22px;
    font-weight: 700;
    line-height: 1;
  }
  .pm::after {
    content: "";
    position: absolute;
    inset: -8px;
  }
  .pm:disabled {
    opacity: 0.35;
  }
</style>
