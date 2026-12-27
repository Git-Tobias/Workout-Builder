<script lang="ts">
import type { Workout } from '../core/timer/model';
import { NAV } from '../i18n/de';
import NewWorkoutButton from './NewWorkoutButton.svelte';
import ResumeCard from './ResumeCard.svelte';
import type { Resumable } from './resumable';
import WorkoutList from './WorkoutList.svelte';
import { workouts as own } from './workouts.svelte';

interface Props {
  resumable: Resumable | undefined;
  onstart: (w: Workout) => void;
  onresume: () => void;
  ondiscard: () => void;
}
let { resumable, onstart, onresume, ondiscard }: Props = $props();
</script>

<main class="page">
  <div class="title-row">
    <h1 class="page-title">{NAV.start}</h1>
    <NewWorkoutButton />
  </div>
  {#if resumable}<ResumeCard {...resumable} {onresume} {ondiscard} />{/if}
  <WorkoutList page="start" own={own.list} {onstart} />
</main>
