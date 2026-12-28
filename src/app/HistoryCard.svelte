<script lang="ts" generics="T extends { readonly entry: HistoryEntry }">
import type { Snippet } from 'svelte';
import type { HistoryEntry } from '../core/workout/history';
import { HL, WL } from '../i18n/de';
import { currentDay } from './today.svelte';
import ListCard from './ui/ListCard.svelte';

// Karte „Verlauf“ (E-180, E-181): wie oft, wann zuletzt und die letzten Male; für ein Workout und für eine Übung.
interface Props {
  /** Neueste zuerst. */
  times: readonly T[];
  current?: string | undefined;
  row: Snippet<[T]>;
  /** Was seit dem letzten Mal anders ist (E-297). */
  news?: string;
}
let { times, current, row, news = '' }: Props = $props();
const hint = $derived(times[0] ? WL.usageLong({ count: times.length, last: times[0].entry.date }, currentDay.iso) : '');
</script>

<ListCard title={HL.title} {hint} {news} items={times} id={(t) => t.entry.id} {current} {row} />
