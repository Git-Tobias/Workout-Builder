<script lang="ts" generics="T extends { readonly entry: HistoryEntry }">
import type { Snippet } from 'svelte';
import type { HistoryEntry } from '../core/workout/history';
import { HL, WL } from '../i18n/de';
import { currentDay } from './today.svelte';

// Karte „Verlauf“ (E-180, E-181): wie oft, wann zuletzt und die letzten Male; für ein Workout und für eine Übung.
interface Props {
  /** Neueste zuerst. */
  times: readonly T[];
  /** Dieses Mal ist immer zu sehen, auch wenn es weiter hinten steht. */
  current?: string | undefined;
  row: Snippet<[T]>;
}
let { times, current, row }: Props = $props();

const FIRST = 5;
let all = $state(false);
const shown = $derived(all || times.findIndex((t) => t.entry.id === current) >= FIRST ? times : times.slice(0, FIRST));
</script>

{#if times[0]}
  <section class="card">
    <h2>{HL.title}</h2>
    <p class="hint">{WL.usageLong({ count: times.length, last: times[0].entry.date }, currentDay.iso)}</p>
    <div>
      {#each shown as t (t.entry.id)}{@render row(t)}{/each}
    </div>
    {#if shown.length < times.length}<button class="all" onclick={() => (all = true)}>{HL.showAll(times.length)}</button>{/if}
  </section>
{/if}

<style>
  h2 {
    margin: 0;
    font-size: 18px;
    font-weight: 750;
  }
  .hint {
    margin: 2px 0 8px;
    font-size: 13px;
    color: var(--ink2);
  }
  .all {
    width: 100%;
    min-height: 48px;
    font-size: 14px;
    font-weight: 750;
    color: var(--acc-ink);
    border-top: 1px solid var(--line);
  }
</style>
