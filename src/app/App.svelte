<script lang="ts">
import { onDestroy } from 'svelte';
import { now } from '../adapters/clock';
import { clearSession, loadSession } from '../adapters/session-store';
import { buildPlan, DEFAULT_PREP_MS, replay } from '../core/timer/engine';
import type { Workout } from '../core/timer/model';
import { SAMPLE_WORKOUTS } from '../core/timer/samples';
import Home from './Home.svelte';
import Timer from './Timer.svelte';
import { TimerController } from './timer-controller.svelte';

const saved = loadSession();
const savedWorkout = saved && SAMPLE_WORKOUTS.find((w) => w.id === saved.workoutId);
// Nur anbieten, was es noch gibt und was noch läuft.
const canResume = !!savedWorkout && replay(savedWorkout, buildPlan(savedWorkout, saved.prepMs), saved.events, now()).status !== 'done';
if (saved && !canResume) clearSession();

let resumable = $state(canResume ? savedWorkout : undefined);
let ctl: TimerController | undefined = $state();

function open(c: TimerController) {
  ctl?.destroy();
  ctl = c;
}

function start(w: Workout) {
  clearSession();
  resumable = undefined;
  const c = new TimerController(w, DEFAULT_PREP_MS);
  open(c);
  c.start();
}

function resume() {
  if (!saved || !savedWorkout || !canResume) return;
  resumable = undefined;
  open(new TimerController(savedWorkout, saved.prepMs, saved.events));
}

function discard() {
  clearSession();
  resumable = undefined;
}

function exit() {
  ctl?.destroy();
  ctl = undefined;
  clearSession();
}

onDestroy(() => ctl?.destroy());
</script>

{#if ctl}
  <Timer {ctl} onexit={exit} />
{:else}
  <Home workouts={SAMPLE_WORKOUTS} {resumable} onstart={start} onresume={resume} ondiscard={discard} />
{/if}
