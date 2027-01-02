<script module lang="ts">
/** Letzte Suche und Filter auf Start, für den Weg zurück (B-176). */
let last = keep(NO_WORKOUT_FILTER);
</script>

<script lang="ts">
import type { Workout } from '../core/timer/model';
import { NO_WORKOUT_FILTER } from '../core/workout/find';
import { NAV, WL } from '../i18n/de';
import { keep, searchOf } from './library-filter.svelte';
import NewWorkoutButton from './NewWorkoutButton.svelte';
import ResumeCard from './ResumeCard.svelte';
import type { Resumable } from './resumable';
import { router } from './router.svelte';
import PageHead from './ui/PageHead.svelte';
import WorkoutList from './WorkoutList.svelte';
import { workouts as own } from './workouts.svelte';

interface Props {
  resumable: Resumable | undefined;
  onstart: (w: Workout) => void;
  onresume: () => void;
  ondiscard: () => void;
}
let { resumable, onstart, onresume, ondiscard }: Props = $props();

if (!router.returned) last = keep(NO_WORKOUT_FILTER);
const kept = last;
</script>

<main class="page broad">
  <PageHead title={NAV.start} search={searchOf(WL.search, kept)}>
    {#snippet actions()}<NewWorkoutButton />{/snippet}
  </PageHead>
  {#if resumable}<ResumeCard {...resumable} {onresume} {ondiscard} />{/if}
  <WorkoutList {kept} own={own.list} {onstart} />
</main>
