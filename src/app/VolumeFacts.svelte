<script lang="ts">
import { isEmpty, type Volume } from '../core/calendar/volume';
import { CAL, num, PROG } from '../i18n/de';
import Facts, { type Fact } from './ui/Facts.svelte';

// Einheiten, Minuten und Belastung (E-208): gemacht gegen das Ziel, Geplantes immer getrennt darunter (P-16).
let { volume }: { volume: Volume } = $props();

const fact = (label: string, done: number, goal: number | undefined, note: string, free: number): Fact => ({
  label,
  value: num(done),
  goal: goal ? num(goal) : undefined,
  reached: !!goal && done >= goal,
  note,
  gap: free ? PROG.free(free) : '',
});
const items = $derived.by((): Fact[] => {
  const { done, free, planned, goal, load, unrated } = volume;
  return [
    fact(CAL.units(goal.units ?? done.units), done.units, goal.units, planned.units ? CAL.plusPlanned(planned.units) : '', free.units),
    fact(CAL.minutes, done.minutes, goal.minutes, planned.minutes ? CAL.aboutPlanned(planned.minutes) : '', free.minutes),
    // Hat kein Workout eine Gesamt-RPE, ist die Belastung unbekannt, nicht 0.
    {
      label: PROG.load,
      value: unrated && !load ? '–' : num(load),
      note: planned.load ? CAL.aboutPlanned(planned.load) : '',
      gap: unrated ? PROG.unrated(unrated) : '',
    },
  ];
});
</script>

{#if !isEmpty(volume)}<Facts {items} />{/if}
