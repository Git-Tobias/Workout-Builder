<script lang="ts">
import type { ComponentProps } from 'svelte';
import CalendarTabs from './CalendarTabs.svelte';
import Period from './ui/Period.svelte';

// Kopf der vier Kalender-Seiten: Titel, Zeitraum, „Zu heute“, Pfeile und Umschalter. Die Zeile unter dem Titel ist immer gleich
// hoch, auch ohne Pfeile: So bleibt der Umschalter beim Wechseln unter dem Finger (B-303).
interface Props extends ComponentProps<typeof Period> {
  view: 'woche' | 'monat' | 'fortschritt' | 'verlauf';
  /** Tag in der Adresse; bleibt beim Umschalten erhalten. */
  date: string;
  title: string;
}
let { view, date, title, ...period }: Props = $props();
</script>

<div>
  <h1 class="page-title">{title}</h1>
  <Period {...period} />
</div>

<CalendarTabs {view} {date} />
