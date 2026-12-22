<script lang="ts">
import { weekdayIndex } from '../../core/calendar/dates';
import { CAL, dayOfMonth } from '../../i18n/de';

// Tag links in einer Zeile: Wochentag klein über dem Datum (Verlauf, übrige Tage der Woche).
let { date }: { date: string } = $props();
</script>

<span class="day"><small>{CAL.weekday(weekdayIndex(date))}</small><b>{dayOfMonth(date)}</b></span>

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
</style>
