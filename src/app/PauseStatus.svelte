<script lang="ts">
import type { Exercise } from '../core/library/exercise';
import { PATTERN_LABEL, PAUSE } from '../i18n/de';
import PauseOverview from './PauseOverview.svelte';
import { nameOf, pauses } from './pauses.svelte';
import SettingError from './SettingError.svelte';
import { currentDay } from './today.svelte';
import Icon from './ui/Icon.svelte';
import { undo } from './undo.svelte';

// Karte unter den Tags im Steckbrief, solange die Übung pausiert ist (E-286): selbst oder über eines ihrer Muster.
interface Props {
  exercise: Exercise;
  /** Dauer der eigenen Pause ändern. */
  onedit: () => void;
}
let { exercise, onedit }: Props = $props();

const p = $derived(pauses.of(exercise));
let overview = $state(false);
</script>

{#if p}
  <section class="card" aria-label={PAUSE.title}>
    <button class="main" onclick={() => (p.kind === 'pattern' ? (overview = true) : onedit())}>
      <span class="lead"><Icon name="pause" size={20} /></span>
      <span class="text"><b>{p.kind === 'pattern' ? PAUSE.isPaused(PATTERN_LABEL[p.id]) : PAUSE.title}</b> <small>{PAUSE.spanLong(p, currentDay.iso)}</small></span>
      {#if p.kind === 'pattern'}<Icon name="right" />{/if}
    </button>
    {#if p.kind === 'exercise'}
      <button class="chip act" onclick={() => undo.offer(PAUSE.undone(nameOf(p), pauses.over(p)), pauses.end(p))}>{PAUSE.activate}</button>
    {/if}
  </section>
{/if}
<SettingError name="pauses" />
{#if overview}<PauseOverview onclose={() => (overview = false)} />{/if}

<style>
  .card {
    display: flex;
    align-items: center;
    gap: 12px;
    padding-block: 4px;
  }
  .main {
    flex: 1;
    min-width: 0;
    min-height: 64px;
    padding: 8px 0;
    display: flex;
    align-items: center;
    gap: 12px;
    text-align: left;
  }
  .main > :global(svg) {
    flex: none;
    color: var(--ink2);
  }
  .lead {
    flex: none;
    width: 40px;
    height: 40px;
    display: grid;
    place-items: center;
    border-radius: 50%;
    background: var(--acc-soft);
    color: var(--acc-ink);
  }
  .text {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  b {
    font-size: 16px;
    font-weight: 750;
  }
  small {
    font-size: 13px;
    color: var(--ink2);
  }
</style>
