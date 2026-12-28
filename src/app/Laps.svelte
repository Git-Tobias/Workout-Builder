<script lang="ts">
import { formatClock } from '../core/timer/format';
import type { Laps } from '../core/workout/laps';
import { LAP } from '../i18n/de';
import Parts from './ui/Parts.svelte';

// Rundenzeiten eines Moduls (E-289) in „Danach“ und auf der Ergebnis-Seite: ein Balken je Runde, höher = länger, darunter ein Satz.
let { laps, pacing }: Laps = $props();

/** Innenbreite der Karte bei 360 px, danach richtet sich, welche Zahlen nebeneinander passen. */
const WIDTH = 284;
const HEIGHT = 64;
/** Mehr Balken wären Striche. */
const MAX_BARS = 100;

const n = $derived(laps.length);
const time = (ms: number | undefined) => formatClock(ms ?? 0, false);
const max = $derived(Math.max(...laps.map((l) => l.ms)));
const marked = $derived([pacing?.fastest, pacing?.slowest].filter((i) => i !== undefined));
const cell = $derived(WIDTH / n);
/** Stellen, an denen eine Beschriftung dieser Breite steht: alle, sonst schnellste und langsamste, liegen sie zu dicht, nur die langsamste. */
function shownAt(width: number): (i: number) => boolean {
  if (cell >= width) return () => true;
  const [a = 0, b = 0] = marked;
  return marked.length && Math.abs(a - b) * cell < width ? (i) => i === b : (i) => marked.includes(i);
}
const valueAt = $derived(shownAt(36));
const nameAt = $derived(shownAt(16));
/** Passt nicht jede Zeit über ihren Balken und gibt es keine schnellste, stehen alle in einer Zeile. */
const listed = $derived(cell < 36 && !marked.length);
</script>

<div class="laps">
  {#if n <= MAX_BARS}
    <ol style:grid-template-columns="repeat({n}, minmax(0, 1fr))" style:gap="{n > 30 ? 1 : n > 12 ? 3 : 6}px">
      {#each laps as l, i (i)}
        <li>
          <span class="sr">{LAP.spoken(l.step ?? i + 1, time(l.ms), l.step !== undefined)}</span>
          <span class="value" aria-hidden="true">{valueAt(i) && !listed ? time(l.ms) : ''}</span>
          <span class={['bar', { marked: !marked.length || marked.includes(i) }]} aria-hidden="true" style:height="{(l.ms / max) * HEIGHT}px"></span>
          <span class="name" aria-hidden="true">{nameAt(i) ? (l.step ?? i + 1) : ''}</span>
        </li>
      {/each}
    </ol>
    {#if listed}<p class="hint" aria-hidden="true"><Parts text={laps.map((l) => time(l.ms)).join(' · ')} /></p>{/if}
  {/if}
  {#if pacing}
    <p class="say">{LAP.trend(pacing)}</p>
    {#if marked.length}
      <p class="hint"><Parts text={LAP.range(time(laps[pacing.fastest ?? 0]?.ms), time(laps[pacing.slowest ?? 0]?.ms))} /></p>
    {/if}
  {/if}
</div>

<style>
  .laps {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  ol {
    list-style: none;
    display: grid;
    align-items: end;
    margin: 0;
    padding: 0;
  }
  li {
    min-width: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    font-size: 13px;
    line-height: 16px;
    white-space: nowrap;
  }
  .value {
    font-weight: 800;
  }
  .bar {
    width: 100%;
    max-width: 44px;
    border-radius: 4px 4px 0 0;
    background: light-dark(var(--acc-2), var(--acc));
  }
  /* Schnellste und langsamste; auf dunklem Grund ist das hellere Blau das kräftige. */
  .marked {
    background: var(--acc-ink);
  }
  .name {
    min-height: 16px;
    font-size: 12px;
    color: var(--ink2);
  }
  .say {
    margin: 4px 0 0;
    font-size: 14px;
    font-weight: 750;
  }
  .hint {
    margin: 0;
    font-size: 13px;
    line-height: 1.4;
    color: var(--ink2);
  }
</style>
