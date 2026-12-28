<script lang="ts">
import { TARGET_RPES } from '../../core/timer/model';
import { EASY_RPES, RPES } from '../../core/workout/review';
import { DA, GOAL, HELP } from '../../i18n/de';
import Help from '../ui/Help.svelte';

// Was 6 bis 10 heißt (E-269): als Ziel einer Übung (E-211) oder für das ganze Workout. Dieselben Wörter wie im Editor.
interface Props {
  /** Ziel in Wdh, Ziel in Zeit, Metern oder Kalorien, oder das ganze Workout. */
  of: 'reps' | 'effort' | 'session';
  /** Mit eigener RPE für Warm-up und Cool-down (E-280): eine Leiter für beide Reihen. */
  easy?: boolean;
}
let { of, easy = false }: Props = $props();
const steps = $derived(of !== 'session' ? TARGET_RPES : easy ? [...new Set([...EASY_RPES, ...RPES])] : RPES);
</script>

<Help title={of === 'session' ? DA.sessionRpe : GOAL.title} small>
  <p>{easy ? HELP.rpeEasy : HELP.rpe[of]}</p>
  <ul>
    {#each steps as n (n)}
      <li><b class="step">{n === steps[0] && of === 'session' ? `≤${n}` : n}</b><b>{GOAL.word[n]}</b><span>{of === 'reps' ? HELP.left(10 - n) : HELP.talk[n]}</span></li>
    {/each}
  </ul>
  {#if of !== 'effort'}<p class="more">{easy ? HELP.rpeEasyMore : HELP.rpeMore[of]}</p>{/if}
</Help>

<style>
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  li {
    display: grid;
    grid-template-columns: 44px 1fr auto;
    align-items: center;
    gap: 12px;
    min-height: 48px;
    border-bottom: 1px solid var(--line);
  }
  li:last-child {
    border-bottom: 0;
  }
  b {
    font-weight: 750;
  }
  b::first-letter {
    text-transform: uppercase;
  }
  .step {
    display: grid;
    place-items: center;
    height: 36px;
    border-radius: 999px;
    background: var(--chip);
    font-weight: 800;
  }
  span,
  .more {
    font-size: 14px;
    color: var(--ink2);
  }
</style>
