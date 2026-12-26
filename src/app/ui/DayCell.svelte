<script lang="ts">
import { weekdayIndex } from '../../core/calendar/dates';
import { CAL, dayOfMonth } from '../../i18n/de';

// Tag links in einer Zeile: Wochentag klein über dem Datum (Verlauf, übrige Tage der Woche, Umplanen).
interface Props {
  date: string;
  /** Heute im Kreis, wie in der Tagesleiste. */
  today?: boolean;
}
let { date, today = false }: Props = $props();
</script>

<span class="day"><small>{CAL.weekday(weekdayIndex(date))}</small><b class={{ today }}>{dayOfMonth(date)}</b>{#if today}<span class="sr">{CAL.isToday}</span>{/if}</span>

<style>
  .day {
    flex: none;
    width: 32px;
    display: flex;
    flex-direction: column;
    align-items: center;
  }
  small {
    font-size: 12px;
    font-weight: 700;
    color: var(--ink2);
  }
  b {
    font-size: 16px;
    font-weight: 800;
  }
  .today {
    width: 28px;
    line-height: 28px;
    border-radius: 50%;
    box-shadow: inset 0 0 0 2px var(--acc);
    text-align: center;
    color: var(--acc-ink);
  }
</style>
