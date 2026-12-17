<script lang="ts">
import type { Workout } from '../core/timer/model';
import { NAV } from '../i18n/de';
import ResumeCard from './ResumeCard.svelte';
import WorkoutList from './WorkoutList.svelte';
import { workouts as own } from './workouts.svelte';

interface Props {
  workouts: readonly Workout[];
  resumable: Workout | undefined;
  onstart: (w: Workout) => void;
  onresume: () => void;
  ondiscard: () => void;
}
let { workouts, resumable, onstart, onresume, ondiscard }: Props = $props();
</script>

<main class="page">
  <h1 class="page-title">{NAV.start}</h1>
  <p class="page-sub">Eigene Workouts und Beispiele; vor dem Start kommt das Briefing.</p>
  {#if resumable}<ResumeCard workout={resumable} {onresume} {ondiscard} />{/if}
  <WorkoutList {workouts} own={own.list.filter((w) => w.status === 'saved')} {onstart} />
</main>
