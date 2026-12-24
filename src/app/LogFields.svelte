<script lang="ts">
import type { Pattern } from '../core/library/exercise';
import { MAX_MINUTES } from '../core/workout/logged';
import { DA, LOG } from '../i18n/de';
import PatternField from './PatternField.svelte';
import RpeCells from './ui/RpeCells.svelte';
import Stepper from './ui/Stepper.svelte';

// Felder eines Trainings ohne Timer (E-215), beim Nachtragen und beim Bearbeiten: bei freiem Training Name und Muster, immer
// Minuten und Gesamt-RPE.
interface Props {
  /** Nur bei freiem Training. */
  free: boolean;
  name: string;
  patterns: readonly Pattern[];
  minutes: number | undefined;
  rpe: number | undefined;
  /** Geschätzte Dauer des Workouts. */
  hint?: string | undefined;
}
let { free, name = $bindable(), patterns = $bindable(), minutes = $bindable(), rpe = $bindable(), hint }: Props = $props();
</script>

<section class="card">
  {#if free}
    <label class="field">
      <span>{LOG.name}</span>
      <input bind:value={name} maxlength="80" autocomplete="off" placeholder={LOG.namePlaceholder} />
    </label>
    <PatternField value={patterns} onchange={(p) => (patterns = p)} />
  {/if}
  <Stepper label={LOG.minutes} {...hint ? { unit: hint } : {}} value={minutes} step={5} min={1} max={MAX_MINUTES} onchange={(v) => (minutes = v)} />
  <div class="rpe">
    <span class="label">{DA.sessionRpe}</span>
    <RpeCells label={DA.sessionRpe} value={rpe} onchange={(v) => (rpe = v)} />
  </div>
</section>

<style>
  .card,
  .rpe {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .field {
    display: flex;
    flex-direction: column;
    gap: 6px;
    font-size: 14px;
    color: var(--ink2);
  }
  input {
    font: inherit;
    font-size: 16px;
    color: var(--ink);
    background: var(--bg);
    border: 1.5px solid var(--line2);
    border-radius: var(--r-inner);
    min-height: 48px;
    padding: 10px 14px;
  }
  input:focus {
    outline: 0;
    border-color: var(--acc-ink);
  }
  .label {
    font-size: 16px;
  }
</style>
