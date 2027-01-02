<script lang="ts">
import type { ComponentProps, Snippet } from 'svelte';
import CalendarTabs from './CalendarTabs.svelte';
import PageHead from './ui/PageHead.svelte';
import Period from './ui/Period.svelte';

// Kopf der vier Kalender-Seiten: Titel, Zeitraum, „Zu heute“, Pfeile und Umschalter. Die Zeile unter dem Titel ist immer gleich
// hoch, auch ohne Pfeile: So bleibt der Umschalter beim Wechseln unter dem Finger (B-303).
interface Props extends Omit<ComponentProps<typeof Period>, 'children'> {
  view: 'woche' | 'monat' | 'fortschritt' | 'verlauf';
  /** Tag in der Adresse; bleibt beim Umschalten erhalten. */
  date: string;
  title: string;
  search?: ComponentProps<typeof PageHead>['search'];
  /** Zeitraum; `where` = der Monat, der im Verlauf gerade oben steht. */
  children: Snippet<[where: string]>;
}
let { view, date, title, search, children: line, ...period }: Props = $props();
</script>

<PageHead {title} kind="period" {search}>
  {#snippet children(where)}<Period {...period}>{@render line(where)}</Period>{/snippet}
</PageHead>

<CalendarTabs {view} {date} />
