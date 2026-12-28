<script lang="ts">
import { PAUSE } from '../i18n/de';
import { nameOf, pauses } from './pauses.svelte';
import SettingError from './SettingError.svelte';
import { currentDay } from './today.svelte';
import { undo } from './undo.svelte';

// Heute sagt Bescheid (E-286): was von selbst wieder aktiv ist, und fragt nach vier Wochen ohne Enddatum einmal nach.
const ended = $derived(pauses.news.ended);
const long = $derived(pauses.news.long[0]);
</script>

{#if ended.length}
  <section class="card" aria-label={PAUSE.title}>
    <p class="what">{PAUSE.ended(ended.map(nameOf))}</p>
    <button class="chip act" onclick={() => pauses.settle(ended)}>{PAUSE.ok}</button>
  </section>
{:else if long}
  <section class="card ask" aria-label={PAUSE.title}>
    <div>
      <p class="what">{PAUSE.ask(nameOf(long))}</p>
      <p>{PAUSE.asked(long, currentDay.iso)}</p>
    </div>
    <div class="pair">
      <button class="pill outline" onclick={() => undo.offer(PAUSE.undone(nameOf(long), pauses.over(long)), pauses.end(long))}>{PAUSE.activate}</button>
      <button class="pill outline" onclick={() => pauses.settle([long])}>{PAUSE.keep}</button>
    </div>
  </section>
{/if}
<SettingError name="pauses" />

<style>
  .card {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }
  .ask {
    flex-direction: column;
    align-items: stretch;
  }
  p {
    margin: 0;
    font-size: 14px;
    color: var(--ink2);
  }
  .what {
    font-size: 16px;
    font-weight: 750;
    color: var(--ink);
  }
  .pair {
    display: flex;
    gap: 10px;
  }
  .pair .pill {
    flex: 1;
  }
</style>
