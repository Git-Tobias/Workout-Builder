<script lang="ts">
import { onDestroy } from 'svelte';
import { now } from '../adapters/clock';
import { setAppBusy } from '../adapters/pwa';
import { clearSession, loadSession } from '../adapters/session-store';
import { splitSides, withHoldPrep } from '../core/timer/dose';
import { buildPlan, DEFAULT_PREP_MS, replay } from '../core/timer/engine';
import type { Workout } from '../core/timer/model';
import { SAMPLE_WORKOUTS } from '../core/timer/samples';
import { NAV, SOON } from '../i18n/de';
import BottomNav from './BottomNav.svelte';
import ExerciseDetail from './ExerciseDetail.svelte';
import ExerciseEdit from './ExerciseEdit.svelte';
import LibraryPage from './LibraryPage.svelte';
import { library } from './library.svelte';
import { router } from './router.svelte';
import SoonPage from './SoonPage.svelte';
import StartPage from './StartPage.svelte';
import { SETTINGS } from './settings';
import Timer from './Timer.svelte';
import TodayPage from './TodayPage.svelte';
import { TimerController } from './timer-controller.svelte';

library.init();
const route = $derived(router.route);

const saved = loadSession();
// Standards aus den Einstellungen gelten überall, wo das Workout nichts Eigenes vorgibt.
// „Nacheinander“ wird zu zwei Zeilen Links/Rechts (E-128).
const workouts = SAMPLE_WORKOUTS.map((w) => splitSides(withHoldPrep(w, SETTINGS.holdPrepSec)));
const savedWorkout = saved && workouts.find((w) => w.id === saved.workoutId);
// Nur anbieten, was es noch gibt und was noch läuft.
const canResume = !!savedWorkout && replay(savedWorkout, buildPlan(savedWorkout, saved.prepMs), saved.events, now()).status !== 'done';
if (saved && !canResume) clearSession();

let resumable = $state(canResume ? savedWorkout : undefined);
let ctl: TimerController | undefined = $state();
// Updates nur einspielen, wenn kein Workout offen oder fortsetzbar ist.
$effect(() => setAppBusy(!!ctl || !!resumable));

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
  {#if route.tab === 'heute'}
    <TodayPage {resumable} onresume={resume} ondiscard={discard} />
  {:else if route.tab === 'bibliothek' && route.view === 'uebung'}
    <ExerciseDetail id={route.id} />
  {:else if route.tab === 'bibliothek' && route.view === 'bearbeiten'}
    {#key route.id}<ExerciseEdit id={route.id} />{/key}
  {:else if route.tab === 'bibliothek' && (route.view === 'uebungen' || route.view === 'workouts')}
    <LibraryPage view={route.view} {workouts} onstart={start} />
  {:else if route.tab === 'start'}
    <StartPage {workouts} {resumable} onstart={start} onresume={resume} ondiscard={discard} />
  {:else if route.tab === 'kalender'}
    <SoonPage title={NAV.calendar} text={SOON.calendar} />
  {:else}
    <SoonPage title={NAV.profile} text={SOON.profile} />
  {/if}
  <!-- Beim Bearbeiten keine Leiste: ein Tipp daneben würde Ungespeichertes verwerfen. -->
  {#if !(route.tab === 'bibliothek' && route.view === 'bearbeiten')}<BottomNav />{/if}
{/if}
