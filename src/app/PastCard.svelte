<script lang="ts">
import type { Exercise } from '../core/library/exercise';
import { type PastValue, type RecordKey, trendsOf, withoutPast } from '../core/library/past';
import { EX, failure, kg, PAST, W } from '../i18n/de';
import { library } from './library.svelte';
import { currentDay } from './today.svelte';
import ConfirmSheet from './ui/ConfirmSheet.svelte';
import Icon from './ui/Icon.svelte';
import ListCard from './ui/ListCard.svelte';
import Segmented from './ui/Segmented.svelte';

// Karte „1RM im Verlauf“ im Steckbrief (E-290): Linie und Liste aller Werte. Hat die Übung auch Max-Wdh, schaltet man oben um.
let { exercise: e }: { exercise: Exercise } = $props();

const nameOf = (key: RecordKey) => (key === 'maxReps' ? W.maxReps : W.oneRm);
const trends = $derived(trendsOf(e));
let chosen = $state<RecordKey | undefined>();
const trend = $derived(trends.find((t) => t.key === chosen) ?? trends[0]);
const values = $derived(trend?.values ?? []);
const format = $derived(trend?.key === 'maxReps' ? W.reps : kg);
const day = (iso: string) => PAST.day(iso, currentDay.iso);
const change = (from: number, to: number) => (from === to ? '' : PAST.by(format(Math.abs(to - from)), to > from));

const first = $derived(values[0]);
const now = $derived(values.at(-1));
const hint = $derived.by(() => {
  const by = first && now && change(first.value, now.value);
  return by ? PAST.since(by, day(first.date)) : '';
});
const rows = $derived(values.map((v, i) => ({ ...v, by: change(values[i - 1]?.value ?? v.value, v.value) })).reverse());

const H = 96;
/** Platz für den Punkt am Rand. */
const PAD = 6;
let width = $state(0);
/** Ein Wert gilt, bis der nächste kommt: Stufen statt Schrägen, rechts ist heute. */
const line = $derived.by(() => {
  const from = Date.parse(first?.date ?? currentDay.iso);
  const span = Math.max(1, Date.parse(currentDay.iso) - from);
  const all = values.map((v) => v.value);
  const [min, max] = [Math.min(...all), Math.max(...all)];
  const points = values.map((v) => ({
    date: v.date,
    x: PAD + Math.min(1, (Date.parse(v.date) - from) / span) * (width - 2 * PAD),
    y: max === min ? H / 2 : H - PAD - ((v.value - min) / (max - min)) * (H - 2 * PAD),
  }));
  return { points, path: `${points.map((p, i) => (i ? `H${p.x}V${p.y}` : `M${p.x} ${p.y}`)).join('')}H${width - PAD}` };
});

let asking = $state<PastValue | undefined>();
let error = $state('');

async function remove(key: RecordKey, date: string) {
  try {
    error = '';
    await library.update(e.id, (x) => withoutPast(x, key, date));
    asking = undefined;
  } catch (err) {
    error = failure(EX.saveError, err);
  }
}
</script>

{#snippet top()}
  {#if trends.length > 1}
    <div class="switch">
      <Segmented label={PAST.choose} options={trends.map((t) => ({ value: t.key, label: nameOf(t.key) }))} value={trend?.key} onchange={(key) => (chosen = key)} />
    </div>
  {/if}
  <!-- Nur Bild: Dieselben Werte stehen darunter als Liste. -->
  <div class="chart" aria-hidden="true">
    <div bind:clientWidth={width}>
      {#if width}
        <svg {width} height={H}>
          <path d={line.path} />
          {#each line.points as p (p.date)}<circle cx={p.x} cy={p.y} r="5" />{/each}
        </svg>
      {/if}
    </div>
    <div class="axis"><span>{PAST.month(first?.date ?? currentDay.iso, currentDay.iso)}</span><span>{PAST.today}</span></div>
  </div>
{/snippet}

{#if trend}
  <ListCard title={PAST.title(nameOf(trend.key))} {hint} items={rows} id={(r) => r.date} {top}>
    {#snippet row(r)}
      <div class="row">
        <span class="day">{day(r.date)}</span>
        {#if r.by}<small>{r.by}</small>{/if}
        <b>{format(r.value)}</b>
        <!-- Den aktuellen Wert ändert seine Zeile in „Last und Tempo“. -->
        {#if r.date === now?.date}<span class="room"></span>{:else}<button aria-label={PAST.remove(format(r.value), day(r.date))} onclick={() => (asking = r)}><Icon name="close" size={16} /></button>{/if}
      </div>
    {/snippet}
  </ListCard>
{/if}

{#if asking && trend}
  {const gone = $derived(asking)}
  {const key = $derived(trend.key)}
  <ConfirmSheet
    title={PAST.removeTitle}
    text={PAST.removeAsk(format(gone.value), day(gone.date))}
    confirmLabel={PAST.removeIt}
    onconfirm={() => remove(key, gone.date)}
    onclose={() => {
      asking = undefined;
      error = '';
    }}
    error={error || undefined}
  />
{/if}

<style>
  .switch {
    margin-top: 12px;
  }
  .chart {
    margin-top: 12px;
  }
  svg {
    display: block;
  }
  path {
    fill: none;
    stroke: var(--acc-ink);
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  circle {
    fill: var(--acc-ink);
    stroke: var(--surf);
    stroke-width: 2;
  }
  .axis {
    display: flex;
    justify-content: space-between;
    margin-top: 4px;
    font-size: 12px;
    color: var(--ink2);
  }
  .row {
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 48px;
    border-top: 1px solid var(--line);
    font-size: 14px;
  }
  .day {
    flex: 1;
  }
  small {
    font-size: 13px;
    color: var(--ink2);
  }
  b {
    min-width: 64px;
    text-align: right;
    font-weight: 800;
  }
  button,
  .room {
    flex: none;
    width: 48px;
    margin-right: -16px;
  }
  button {
    height: 48px;
    padding: 0;
    display: grid;
    place-items: center;
    color: var(--ink2);
  }
</style>
