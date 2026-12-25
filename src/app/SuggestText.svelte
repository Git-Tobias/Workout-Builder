<script lang="ts">
import type { Suggestion } from '../core/calendar/suggest';
import { CAL, ED, FAMILY_LABEL, FIT, PROG } from '../i18n/de';
import { expectedLoadOf } from './progress.svelte';
import { currentDay } from './today.svelte';
import Icon from './ui/Icon.svelte';

// Ein Vorschlag als Text: Name, Dauer und Belastung, darunter der Grund (E-217). Auf Heute und in Planen gleich.
let { s, day }: { s: Suggestion; day: string } = $props();
const today = $derived(day === currentDay.iso);
</script>

<span class="text">
  <b>{s.item.workout.name || ED.untitled}</b>
  <small>{CAL.withLoad(ED.estimate(s.item.sec), expectedLoadOf(s.item.workout))}</small>
  <span class="why">
    {#if s.open.length}<span class="open"><Icon name="check" size={16} />{FIT.open(s.open.map((f) => FAMILY_LABEL[f]))}</span>{/if}
    {#each s.reps as r (r.family)}<span class="open"><Icon name="check" size={16} />{FIT.reps(FAMILY_LABEL[r.family], r.missing)}</span>{/each}
    {#each s.near as n (n.side + n.family)}<span>{FIT.near(FAMILY_LABEL[n.family], n.side, today)}</span>{/each}
    {#if s.jump}<span>{s.jump === 'minutes' ? FIT.longer : FIT.jump(FAMILY_LABEL[s.jump])}</span>{/if}
    {#if s.last}<span>{PROG.last(s.last, currentDay.iso)}</span>
    {:else if !s.open.length && !s.reps.length && !s.near.length && !s.jump}<span>{FIT.never}</span>{/if}
  </span>
</span>

<style>
  .text {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 3px;
    text-align: left;
    color: var(--ink);
  }
  b {
    font-size: 16px;
    font-weight: 750;
    overflow-wrap: anywhere;
  }
  small,
  .why {
    font-size: 13px;
    color: var(--ink2);
  }
  .why {
    display: flex;
    flex-wrap: wrap;
    gap: 2px 10px;
  }
  .open {
    display: inline-flex;
    align-items: flex-start;
    gap: 3px;
    font-weight: 700;
    color: var(--ink);
  }
  .open :global(svg) {
    flex: none;
  }
</style>
