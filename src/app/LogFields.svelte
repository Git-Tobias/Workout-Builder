<script lang="ts">
import type { Pattern } from '../core/library/exercise';
import type { ModuleResult } from '../core/timer/engine';
import type { Workout } from '../core/timer/model';
import { MAX_MINUTES } from '../core/workout/logged';
import type { ReviewDraft } from '../core/workout/review';
import { LOG } from '../i18n/de';
import PatternField from './PatternField.svelte';
import SessionRpe from './SessionRpe.svelte';
import Stepper from './ui/Stepper.svelte';

// Felder eines Trainings ohne Timer (E-215), beim Nachtragen und beim Bearbeiten: bei freiem Training Name und Muster, immer
// Minuten und Gesamt-RPE.
interface Props {
  /** Nur bei freiem Training. */
  free: boolean;
  name: string;
  patterns: readonly Pattern[];
  minutes: number | undefined;
  /** Gesamt-RPE und die von Warm-up und Cool-down (E-280). */
  workout: Workout;
  results: readonly ModuleResult[];
  draft: ReviewDraft;
  /** Geschätzte Dauer des Workouts. */
  hint?: string | undefined;
}
let {
  free,
  name = $bindable(),
  patterns = $bindable(),
  minutes = $bindable(),
  workout,
  results,
  draft = $bindable(),
  hint,
}: Props = $props();
</script>

<section class="card">
  {#if free}
    <label class="field">
      <span>{LOG.name}</span>
      <input class="box" bind:value={name} maxlength="80" autocomplete="off" placeholder={LOG.namePlaceholder} />
    </label>
    <PatternField value={patterns} bothDirections onchange={(p) => (patterns = p)} />
  {/if}
  <Stepper label={LOG.minutes} {...hint ? { unit: hint } : {}} value={minutes} step={5} min={1} max={MAX_MINUTES} onchange={(v) => (minutes = v)} />
  <SessionRpe field {workout} {results} bind:draft />
</section>

<style>
  .card {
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
</style>
