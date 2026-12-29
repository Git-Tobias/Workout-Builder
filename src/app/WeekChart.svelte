<script lang="ts" module>
export interface WeekBar {
  /** Montag der Woche. */
  readonly start: string;
  /** Gehört zum gewählten Zeitraum. */
  readonly inSpan: boolean;
  /** Teile des Balkens von unten nach oben: einer, oder je Bereich einer. */
  readonly parts: readonly number[];
  /** Noch offen: ein Rand über dem Gemachten (E-214). */
  readonly planned?: number;
  /** In der Zahl fehlt etwas: ein Punkt über dem Balken (B-325, B-327). */
  readonly mark?: boolean;
  /** Die Woche in Worten, für Vorleser und die Zeile unter dem Diagramm. */
  readonly facts: string;
}
/** So viele Wochen zeigt das Diagramm mindestens, damit ein Verlauf zu sehen ist. */
export const MIN_WEEKS = 8;
/** Ohne einen Balken steht statt des Diagramms ein Satz. */
export const hasBars = (bars: readonly WeekBar[]): boolean => bars.some((b) => b.planned || b.parts.some(Boolean));
</script>

<script lang="ts">
import { isoWeek } from '../core/calendar/dates';
import type { Average } from '../core/calendar/volume';
import { RANGES } from '../core/rules/ranges';
import { PROG } from '../i18n/de';
import { fitting } from './chart-labels';
import { radios } from './ui/radios';

// Ein Balken je Woche mit Zahl und Wochennummer (E-203, E-324). Die ganze Spalte wählt ihre Woche, ein zweiter Tipp hebt es auf.
interface Props {
  /** Name der Auswahl für Vorleser. */
  label: string;
  bars: readonly WeekBar[];
  /** `parts` sind die Sätze je Bereich. */
  ranges?: boolean;
  /** Eigener Schnitt als gestrichelte Linie. */
  average?: Average | undefined;
  /** Legende zum Punkt. */
  mark?: string;
  /** Montag der gewählten Woche. */
  chosen: string | undefined;
  onpick: (start: string | undefined) => void;
}
let { label, bars, ranges = false, average, mark = '', chosen, onpick }: Props = $props();

const HEIGHT = 88;
/** Höhe der Wochennummer samt Abstand unter den Balken. */
const BASE = 20;
const LINE = 15;
/** Der Punkt samt Abstand hebt die Zahl an. */
const MARK = 9;
/** So hoch muss der Rand sein, damit die Zahl des Gemachten darin Platz hat, direkt über ihrem Balken. */
const ROOM = 20;
const n = $derived(bars.length);
const many = $derived(n > MIN_WEEKS);
/** So viele Zeichen passen bei 360 px in eine Spalte. */
const digits = $derived(many ? 3 : 5);
const sums = $derived(bars.map((b) => b.parts.reduce((a, v) => a + v, 0)));
const totals = $derived(sums.map((s, i) => s + (bars[i]?.planned ?? 0)));
const max = $derived(Math.max(0, average?.value ?? 0, ...totals));
const px = (v: number) => (v / max) * HEIGHT;
/** Die Zahl nennt nur Gemachtes (P-16), ohne Gemachtes das Geplante. */
const texts = $derived(sums.map((s, i) => (s ? PROG.value(s) : totals[i] ? PROG.about(PROG.value(totals[i])) : '')));
/** Stünde die Zahl über dem Geplanten, läse sie sich wie die Summe. */
const inside = $derived(bars.map((b, i) => !!sums[i] && px(b.planned ?? 0) >= ROOM && (texts[i] ?? '').length <= digits));
const on = $derived(bars.findIndex((b) => b.start === chosen));
const shown = $derived(
  fitting(
    texts.map((text, i) => ({ text: inside[i] ? '' : text, height: px(totals[i] ?? 0) + (bars[i]?.mark ? MARK : 0) })),
    { digits, line: LINE },
    on,
  ),
);
const first = $derived(bars.findIndex((b) => b.inSpan));
</script>

<div class={['chart', { many }]} style:--n={n}>
  {#if first > 0}<span class="span" style:--first={first} aria-hidden="true"></span>{/if}
  {#if average}<span class="average" style:bottom="{BASE + px(average.value)}px" aria-hidden="true"></span>{/if}
  <div class={['weeks', { some: on >= 0, part: first > 0 }]} role="radiogroup" aria-label={label} {@attach radios}>
    {#each bars as b, i (b.start)}
      {const week = $derived(isoWeek(b.start).week)}
      <button class={{ in: b.inSpan }} role="radio" aria-checked={i === on} aria-label={PROG.weekSays(week, b.facts)} onclick={() => onpick(i === on ? undefined : b.start)}>
        <span class="value">{shown[i] ? texts[i] : ''}</span>
        <span class="stack">
          {#each b.parts as v, k (k)}{#if v}<i style:height="{px(v)}px" style:background={ranges ? `var(--range-${RANGES[k]})` : undefined}></i>{/if}{/each}
          {#if b.planned}<i class="planned" style:height="{px(b.planned)}px">{#if inside[i]}<span class="value">{texts[i]}</span>{/if}</i>{/if}
          {#if b.mark}<em></em>{/if}
        </span>
        <span class="week">{week}</span>
      </button>
    {/each}
  </div>
</div>
{#if average}<p class="key"><i class="dash" aria-hidden="true"></i>{PROG.average(average)}</p>{/if}
{#if mark && bars.some((b) => b.mark)}<p class="key"><em aria-hidden="true"></em>{mark}</p>{/if}

<style>
  .chart {
    --gap: 6px;
    position: relative;
    margin: 4px 0 6px;
  }
  .many {
    --gap: 4px;
  }
  /* Der Zeitraum liegt auf einer Fläche, die Wochen davor daneben. */
  .span {
    position: absolute;
    inset: -4px -3px -5px calc(var(--first) * (100% + var(--gap)) / var(--n) - 3px);
    border-radius: 10px;
    background: var(--chart-span, var(--bg));
  }
  .average {
    position: absolute;
    left: 0;
    right: 0;
    border-top: 2px dashed var(--ink);
    pointer-events: none;
  }
  .weeks {
    position: relative;
    display: grid;
    grid-template-columns: repeat(var(--n), minmax(0, 1fr));
    gap: var(--gap);
  }
  button {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: flex-end;
    gap: 4px;
    padding: 0;
    font-size: 12px;
    line-height: 15px;
    font-weight: 650;
    color: var(--ink2);
    white-space: nowrap;
  }
  .in {
    font-weight: 800;
    color: var(--ink);
  }
  /* Bei zwölf Wochen gehören alle zum Zeitraum, und dreistellige Zahlen brauchen jeden Pixel. */
  .many .in {
    font-weight: 650;
  }
  .part .in {
    --chart-bg: var(--chart-span, var(--bg));
  }
  /* Die Linie des Schnitts läuft hinter den Zahlen. */
  .value {
    position: relative;
    min-height: 15px;
    padding: 0 2px;
    background: var(--chart-bg, var(--surf));
  }
  .value:empty {
    background: none;
  }
  .stack {
    width: 100%;
    max-width: 28px;
    display: flex;
    flex-direction: column-reverse;
    gap: 2px;
    border-bottom: 1px solid var(--line2);
  }
  .stack i {
    flex: none;
    min-height: 2px;
    background: var(--acc-ink);
  }
  .stack i:not(:has(~ i)) {
    border-radius: 4px 4px 0 0;
  }
  .stack .planned {
    --rim: var(--acc-ink);
    min-height: 4px;
    display: grid;
    place-content: end center;
    font-style: normal;
    background: none;
    box-shadow: inset 0 0 0 2px var(--rim);
  }
  .planned .value {
    padding: 0;
    margin-bottom: 3px;
  }
  em {
    flex: none;
    align-self: center;
    width: 6px;
    height: 6px;
    margin-bottom: 1px;
    border-radius: 50%;
    background: var(--ink2);
  }
  /* Blass werden nur die Balken, nie eine Zahl (P-38). */
  .some [aria-checked="false"] .stack > :not(.planned) {
    opacity: 0.4;
  }
  .some [aria-checked="false"] .planned {
    --rim: color-mix(in srgb, var(--acc-ink) 40%, transparent);
  }
  [aria-checked="true"] .week {
    margin: 0 -2px;
    padding: 0 5px;
    border-radius: 99px;
    background: var(--ink);
    color: var(--surf);
  }
  .key {
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 10px 0 0;
    font-size: 13px;
    color: var(--ink2);
  }
  .key + .key {
    margin-top: 4px;
  }
  .dash {
    width: 20px;
    border-top: 2px dashed var(--ink);
  }
  .key em {
    margin: 0;
  }
</style>
