<script lang="ts">
import { addDays, weekDays, weekStart } from '../core/calendar/dates';
import { CAL, dayOfMonth, PAUSE, shortMonth } from '../i18n/de';
import { currentDay } from './today.svelte';
import PrevNext from './ui/PrevNext.svelte';
import Sheet from './ui/Sheet.svelte';

// Letzter Tag einer Pause (E-286): fünf Wochen ab dieser, denn ein Kalendermonat zeigte am Monatsende nur Vergangenes.
interface Props {
  until?: string | undefined;
  onpick: (day: string) => void;
  onclose: () => void;
}
let { until, onpick, onclose }: Props = $props();

const WEEKS = 5;
const STEP = 28;
const today = $derived(currentDay.iso);
let page = $state(0);
const start = $derived(addDays(weekStart(today), page * STEP));
const days = $derived(Array.from({ length: WEEKS }, (_, i) => weekDays(addDays(start, 7 * i))).flat());
</script>

<Sheet title={PAUSE.dateTitle} {onclose}>
  <div class="head">
    <h3>{PAUSE.months(start, days.at(-1) ?? start)}</h3>
    <PrevNext prevLabel={PAUSE.earlier} nextLabel={PAUSE.later} first={page === 0} onprev={() => (page -= 1)} onnext={() => (page += 1)} />
  </div>
  <div class="grid">
    {#each { length: 7 }, i}<span class="wd" aria-hidden="true">{CAL.weekday(i)}</span>{/each}
    {#each days as d (d)}
      <button disabled={d < today} aria-pressed={d === until} aria-current={d === today ? 'date' : undefined} onclick={() => onpick(d)}>
        <span class="day">{dayOfMonth(d)}<small class={{ sr: !d.endsWith('-01') }}> {shortMonth(d)}</small></span>
      </button>
    {/each}
  </div>
</Sheet>

<style>
  .head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }
  h3 {
    margin: 0;
    font-size: 16px;
    font-weight: 750;
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
  }
  .wd {
    padding-bottom: 4px;
    text-align: center;
    font-size: 12px;
    font-weight: 700;
    color: var(--ink2);
  }
  button {
    height: 48px;
    padding: 0;
    display: grid;
    place-items: center;
    font-size: 16px;
    font-weight: 650;
  }
  .day {
    position: relative;
    width: 40px;
    height: 40px;
    display: grid;
    place-content: center;
    justify-items: center;
    border-radius: 50%;
    line-height: 1.1;
  }
  small {
    font-size: 12px;
    font-weight: 700;
    line-height: 1;
    color: var(--acc-ink);
  }
  [aria-current] .day {
    box-shadow: inset 0 0 0 2px var(--acc);
  }
  [aria-pressed='true'] .day {
    background: var(--acc);
    color: var(--on-acc);
  }
  [aria-pressed='true'] small {
    color: var(--on-acc);
  }
</style>
