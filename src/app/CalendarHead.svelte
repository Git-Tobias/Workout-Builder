<script lang="ts">
import type { Snippet } from 'svelte';
import { CAL } from '../i18n/de';
import CalendarTabs from './CalendarTabs.svelte';
import PrevNext from './ui/PrevNext.svelte';

// Kopf der vier Kalender-Seiten: Titel, Zeitraum, „Zu heute“, Pfeile und Umschalter. Die Zeile unter dem Titel ist immer gleich
// hoch, auch ohne Pfeile: So bleibt der Umschalter beim Wechseln unter dem Finger (B-303).
interface Props {
  view: 'woche' | 'monat' | 'fortschritt' | 'verlauf';
  /** Tag in der Adresse; bleibt beim Umschalten erhalten. */
  date: string;
  title: string;
  /** Zeitraum, auch in zwei Zeilen. */
  children?: Snippet;
  /** Fehlt, wenn heute schon zu sehen ist. */
  ontoday?: (() => void) | undefined;
  /** Blättern; der Verlauf zeigt alles auf einer Seite. */
  arrows?: { prevLabel: string; nextLabel: string; onprev: () => void; onnext: () => void };
}
let { view, date, title, children, ontoday, arrows }: Props = $props();
</script>

<div>
  <h1 class="page-title">{title}</h1>
  <div class="period">
    <p class="page-sub">{@render children?.()}</p>
    {#if ontoday}<button class="chip act" onclick={ontoday}>{CAL.toToday}</button>{/if}
    {#if arrows}<PrevNext {...arrows} />{/if}
  </div>
</div>

<CalendarTabs {view} {date} />

<style>
  .period {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    min-height: 40px;
  }
  p {
    flex: 1;
    min-width: 0;
  }
</style>
