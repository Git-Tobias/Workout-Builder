<script lang="ts">
import type { Workout } from '../core/timer/model';
import { BR, entriesLine, moduleHead, T } from '../i18n/de';
import DoneMark from './ui/DoneMark.svelte';
import Parts from './ui/Parts.svelte';
import Sheet from './ui/Sheet.svelte';

// Blatt „Ablauf“ im Timer (E-210): alle Module des Workouts, nur zum Ansehen.
interface Props {
  workout: Workout;
  /** Modul, das läuft oder als Nächstes kommt. */
  current: number;
  onclose: () => void;
}
let { workout, current, onclose }: Props = $props();
</script>

<Sheet title={BR.flow} {onclose}>
  <ol>
    {#each workout.modules as m, i (m.id)}
      <li class={{ now: i === current }} aria-current={i === current ? 'step' : undefined}>
        <span class="head">
          <span><Parts text={moduleHead(m)} /></span>
          {#if i < current}<span role="img" aria-label={T.moduleDone}><DoneMark size={24} /></span>{:else if i === current}<span>{T.moduleNow}</span>{/if}
        </span>
        {#if m.entries.length}
          <span class="what">{entriesLine(m)}</span>
        {:else if m.format.kind !== 'rest'}
          <span class="what">{BR.timerOnly}</span>
        {/if}
      </li>
    {/each}
  </ol>
  <button class="pill" onclick={onclose}>{T.close}</button>
</Sheet>

<style>
  ol {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  li {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 12px 14px;
    border-radius: var(--r-inner);
    background: var(--bg);
  }
  .now {
    background: var(--acc-soft);
  }
  .head {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    font-size: 16px;
    font-weight: 800;
  }
  .now .head {
    color: var(--acc-ink);
  }
  .what {
    font-size: 14px;
    line-height: 1.35;
    color: var(--ink2);
  }
  .now .what {
    color: var(--ink);
  }
</style>
