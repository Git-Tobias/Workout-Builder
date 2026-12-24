<script lang="ts" module>
export interface WeekBar {
  /** Kalenderwoche. */
  readonly week: number;
  /** Gehört zum gewählten Zeitraum und steht kräftig da. */
  readonly inSpan: boolean;
  /** Teile des Balkens von unten nach oben. */
  readonly values: readonly number[];
}
/** So viele Wochen zeigt das Diagramm mindestens, damit ein Verlauf zu sehen ist. */
export const MIN_WEEKS = 8;
</script>

<script lang="ts">
import { PROG } from '../i18n/de';

// Ein Balken je Woche mit Wert und Wochennummer (E-203), für Muster und für Minuten und Belastung.
let { bars }: { bars: readonly WeekBar[] } = $props();

const HEIGHT = 84;
const n = $derived(bars.length);
const sums = $derived(bars.map((b) => b.values.reduce((a, v) => a + v, 0)));
const labels = $derived(sums.map((s) => (s ? PROG.value(s) : '')));
const max = $derived(Math.max(0, ...sums));
/** Passen nicht alle Zahlen über ihre Spalten, bleibt die der höchsten Woche. */
const crowded = $derived(labels.some((l) => l.length > (n > MIN_WEEKS ? 3 : 5)));
const top = $derived(sums.lastIndexOf(max));
</script>

<ol class={{ many: n > MIN_WEEKS }} style:grid-template-columns="repeat({n}, 1fr)">
  {#each bars as b, i (i)}
    <li class={{ in: b.inSpan }}>
      <span class="sr">{PROG.weekValue(b.week, PROG.value(sums[i] ?? 0))}</span>
      <span class="value" aria-hidden="true">{crowded && i !== top ? '' : labels[i]}</span>
      <span class="stack" aria-hidden="true">
        {#each b.values as v, k (k)}{#if v}<i class={{ second: k === 1 }} style:height="{(v / max) * HEIGHT}px"></i>{/if}{/each}
      </span>
      <span class="week" aria-hidden="true">{b.week}</span>
    </li>
  {/each}
</ol>

<style>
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
    font-weight: 650;
    color: var(--ink2);
    white-space: nowrap;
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
  i.second {
    background: var(--acc-2);
  }
</style>
