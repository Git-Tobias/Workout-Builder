<script lang="ts">
import { CAL, FIT, TODAY } from '../i18n/de';
import DurationSheet from './DurationSheet.svelte';
import PlaceChip from './PlaceChip.svelte';
import { pauses } from './pauses.svelte';
import { neighboursOf } from './progress.svelte';
import { router } from './router.svelte';
import SuggestText from './SuggestText.svelte';
import { todayFit } from './suggest.svelte';
import { currentDay } from './today.svelte';
import Icon from './ui/Icon.svelte';

// „Was passt heute?“ (E-063, E-217): steht auf Heute, solange dort nichts geplant und nichts gemacht ist, danach auf Tipp (E-339).
interface Props {
  /** Gerade angetippt: Der Fokus geht von der Taste, die verschwindet, hierher. */
  focus: boolean;
}
let { focus }: Props = $props();
const today = $derived(currentDay.iso);
let timing = $state(false);
</script>

<section class="card fits">
  <h2 tabindex="-1" {@attach (el) => { if (focus) el.focus({ preventScroll: true }); }}>{FIT.title}</h2>
  {#each neighboursOf(today) as n (n.side)}<p class="sub">{CAL.neighbour(n, FIT.day)}</p>{/each}
  <div class="chips">
    <PlaceChip />
    <button class="chip" aria-pressed={todayFit.minutes > 0} aria-haspopup="dialog" onclick={() => (timing = true)}>
      {todayFit.minutes ? FIT.upTo(todayFit.minutes) : FIT.duration}
      <Icon name="down" size={16} />
    </button>
  </div>
  {#if todayFit.shown.length}
    <ul aria-label={FIT.title}>
      {#each todayFit.shown as s (s.item.workout.id)}
        <li>
          <button class="fit" onclick={() => router.go({ tab: 'start', view: 'briefing', id: s.item.workout.id })}>
            <SuggestText {s} day={today} />
            <Icon name="right" />
          </button>
        </li>
      {/each}
    </ul>
  {:else}
    <p class="sub">{FIT.none(pauses.active.length > 0)}</p>
  {/if}
  {#if todayFit.hasMore}<button class="more" onclick={() => todayFit.showMore()}>{FIT.more}</button>{/if}
  <div class="pair">
    <button class="pill outline" onclick={() => router.go({ tab: 'kalender', view: 'planen', date: today })}>{TODAY.planWeek}</button>
    <button class="pill outline" onclick={() => router.go({ tab: 'start', view: 'main' })}>{CAL.all}</button>
  </div>
</section>

{#if timing}
  <DurationSheet minutes={todayFit.minutes} onchoose={(n) => todayFit.limit(n)} onclose={() => (timing = false)} />
{/if}

<style>
  .fits {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  h2 {
    margin: 0;
    font-size: 22px;
    font-weight: 750;
  }
  .sub {
    margin: 0;
    font-size: 14px;
    color: var(--ink2);
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 16px 8px;
    padding: 8px 0;
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  li {
    border-bottom: 1px solid var(--line);
  }
  li:last-child {
    border-bottom: 0;
  }
  .fit {
    width: 100%;
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 12px 0;
    color: var(--ink2);
  }
  .fit > :global(svg) {
    flex: none;
  }
  .more {
    min-height: 48px;
    font-size: 16px;
    font-weight: 750;
    color: var(--acc-ink);
  }
  .pair {
    display: flex;
    gap: 10px;
  }
  .pair .pill {
    flex: 1;
  }
</style>
