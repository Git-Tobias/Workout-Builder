<script lang="ts">
import type { Workout } from '../core/timer/model';
import type { SourcedWorkout } from '../core/workout/find';
import { NAV } from '../i18n/de';
import ResumeCard from './ResumeCard.svelte';
import WorkoutList from './WorkoutList.svelte';
import { workouts as own } from './workouts.svelte';

interface Props {
  catalog: readonly SourcedWorkout[];
  resumable: Workout | undefined;
  onstart: (w: Workout) => void;
  onresume: () => void;
  ondiscard: () => void;
}
let { catalog, resumable, onstart, onresume, ondiscard }: Props = $props();
</script>

<main class="page">
  <h1 class="page-title">{NAV.start}</h1>
  <p class="page-sub">Eigene Workouts, Beispiele und Klassiker; vor dem Start kommt das Briefing.</p>
  {#if resumable}<ResumeCard workout={resumable} {onresume} {ondiscard} />{/if}
  <WorkoutList {catalog} own={own.list.filter((w) => w.status === 'saved')} {onstart} />
</main>
