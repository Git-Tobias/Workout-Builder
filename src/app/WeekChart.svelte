<script lang="ts" module>
export interface WeekBar {
  /** Kalenderwoche. */
  readonly week: number;
  /** Gehört zum gewählten Zeitraum und steht kräftig da. */
  readonly inSpan: boolean;
  /** Teile des Balkens von unten nach oben. */
  readonly values: readonly number[];
  /** Noch offen, geschätzt: ein Rand über dem Gemachten (E-214). */
  readonly planned?: number;
}
/** So viele Wochen zeigt das Diagramm mindestens, damit ein Verlauf zu sehen ist. */
export const MIN_WEEKS = 8;
</script>

<script lang="ts">
import { PROG } from '../i18n/de';

// Ein Balken je Woche mit Wert und Wochennummer (E-203), für Muster und für Minuten und Belastung.
interface Props {
  bars: readonly WeekBar[];
  /** Eigener Schnitt als gestrichelte Linie. */
  average?: number | undefined;
}
let { bars, average = 0 }: Props = $props();

const HEIGHT = 84;
/** Höhe der Wochennummer samt Abstand unter den Balken. */
const BASE = 20;
/** So hoch muss der Rand sein, damit die Zahl des Gemachten darin Platz hat, direkt über ihrem Balken. */
const ROOM = 20;
const n = $derived(bars.length);
const sums = $derived(bars.map((b) => b.values.reduce((a, v) => a + v, 0)));
const planned = $derived(bars.map((b) => b.planned ?? 0));
const totals = $derived(sums.map((s, i) => s + (planned[i] ?? 0)));
/** Die Zahl nennt nur Gemachtes (P-16), ohne Gemachtes das Geplante. */
const labels = $derived(sums.map((s, i) => (s ? PROG.value(s) : planned[i] ? PROG.about(PROG.value(planned[i])) : '')));
const max = $derived(Math.max(0, average, ...totals));
/** Passen nicht alle Zahlen über ihre Spalten, bleibt die der höchsten Woche. */
const crowded = $derived(labels.some((l) => l.length > (n > MIN_WEEKS ? 3 : 5)));
/** Stünde die Zahl über dem Geplanten, läse sie sich wie die Summe. */
const inside = $derived(planned.map((v, i) => !!sums[i] && (v / max) * HEIGHT >= ROOM));
const top = $derived(totals.lastIndexOf(Math.max(...totals)));
</script>

<div class="chart">
{#if average}<span class="average" style:bottom="{BASE + (average / max) * HEIGHT}px" aria-hidden="true"></span>{/if}
<ol class={{ many: n > MIN_WEEKS }} style:grid-template-columns="repeat({n}, 1fr)">
  {#each bars as b, i (i)}
    <li class={{ in: b.inSpan }}>
      <span class="sr">{PROG.weekValue(b.week, PROG.value(sums[i] ?? 0), planned[i] ? PROG.value(planned[i]) : '')}</span>
      <span class="value" aria-hidden="true">{(crowded && i !== top) || inside[i] ? '' : labels[i]}</span>
      <span class="stack" aria-hidden="true">
        {#each b.values as v, k (k)}{#if v}<i class={{ second: k === 1 }} style:height="{(v / max) * HEIGHT}px"></i>{/if}{/each}
        {#if b.planned}<i class="planned" style:height="{(b.planned / max) * HEIGHT}px">{#if inside[i]}<span class="value">{labels[i]}</span>{/if}</i>{/if}
      </span>
      <span class="week" aria-hidden="true">{b.week}</span>
    </li>
  {/each}
</ol>
</div>

<style>
  .chart {
    position: relative;
  }
  .average {
    position: absolute;
    left: 0;
    right: 0;
    border-top: 2px dashed var(--ink);
    pointer-events: none;
  }
  ol {
    list-style: none;
    display: grid;
    align-items: end;
    gap: 6px;
    margin: 6px 0 0;
    padding: 0;
  }
  .many {
    gap: 4px;
  }
  li {
    min-width: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    font-size: 12px;
    line-height: 15px;
    font-weight: 650;
    color: var(--ink2);
    white-space: nowrap;
  }
  /* Die Linie des Schnitts läuft hinter den Zahlen. */
  .value {
    position: relative;
    padding: 0 2px;
    background: var(--chart-bg, var(--surf));
  }
  .planned .value {
    padding: 0;
    margin-bottom: 3px;
  }
  .in {
    font-weight: 800;
    color: var(--ink);
  }
  /* H unten, V darüber. */
  .stack {
    width: 100%;
    max-width: 28px;
    display: flex;
    flex-direction: column-reverse;
    gap: 2px;
    border-bottom: 1px solid var(--line2);
  }
  i {
    flex: none;
    min-height: 2px;
    background: var(--acc);
  }
  i:last-child {
    border-radius: 4px 4px 0 0;
  }
  .planned {
    display: grid;
    place-content: end center;
    font-style: normal;
    min-height: 4px;
    background: none;
    box-shadow: inset 0 0 0 2px var(--acc);
  }
  i.second {
    background: var(--acc-2);
  }
</style>
