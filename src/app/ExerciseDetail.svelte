<script lang="ts">
import { roundAt } from '../core/equipment/loads';
import { gearFor } from '../core/equipment/location';
import { isChanged } from '../core/library/edit';
import { START_EXERCISES } from '../core/library/start-exercises';
import {
  EQUIPMENT_LABEL,
  EX,
  GEAR,
  gearName,
  gearSummary,
  LIB,
  MEASURE_LABEL,
  num,
  PATTERN_LABEL,
  SIDE_FLOW_LABEL,
  TEMPO_UNIT,
} from '../i18n/de';
import { equipment } from './equipment.svelte';
import { library } from './library.svelte';
import { router } from './router.svelte';
import BackBar from './ui/BackBar.svelte';
import Switch from './ui/Switch.svelte';
import WeightsCard from './WeightsCard.svelte';

// Steckbrief ansehen (Doku 12, Entwurf BI-Steckbrief). Arbeitsgewichte, Verlauf und „In Workouts“ folgen in M2.3/M2.5.
interface Props {
  id: string;
}
let { id }: Props = $props();

const e = $derived(library.get(id));
const standard = $derived(START_EXERCISES.find((s) => s.id === id));
const changed = $derived(e ? isChanged(e, standard) : false);
// Gerät am aktiven Ort (Doku 14, Punkt 4 „Übung“): was es dort gibt und worauf die Arbeitsgewichte gerundet werden.
const place = $derived(equipment.active);
const gear = $derived(place && e?.equipment ? gearFor(place, e.equipment) : undefined);
const round = $derived.by(() => {
  if (!place || !e?.equipment) return undefined;
  const { equipment: eq, equipmentCount } = e;
  return (kg: number) => roundAt(place, eq, equipmentCount, kg);
});

const sub = $derived.by(() => {
  if (!e) return '';
  const parts = [e.equipment ? EQUIPMENT_LABEL[e.equipment] : LIB.bodyweight];
  parts.push(e.unilateral && e.sides ? `${EX.unilateral}, ${SIDE_FLOW_LABEL[e.sides]}` : EX.bilateral);
  if (e.source === 'own') parts.push(EX.own);
  else if (changed) parts.push(EX.changed);
  return parts.join(' · ');
});

let error = $state('');
async function toggleMine() {
  try {
    error = '';
    await library.toggleMine(id);
  } catch (err) {
    error = `${EX.saveError} ${String(err)}`;
  }
}
</script>

<main class="page">
  <BackBar
    backLabel={EX.back}
    onback={() => router.back({ tab: 'bibliothek', view: 'uebungen' })}
    action={e ? { label: EX.edit, onclick: () => router.go({ tab: 'bibliothek', view: 'bearbeiten', id }) } : undefined}
  />

  {#if library.status !== 'ready'}
    <p class="card note">…</p>
  {:else if !e}
    <div class="card note">
      <p>{EX.notFound}</p>
      <button class="pill outline" onclick={() => router.go({ tab: 'bibliothek', view: 'uebungen' })}>{EX.toList}</button>
    </div>
  {:else}
    <h1>{e.name}</h1>
    <p class="sub">{sub}</p>
    {#if e.primary || e.secondary.length}
      <ul class="pats" aria-label={EX.primary}>
        {#if e.primary}<li class="primary">{PATTERN_LABEL[e.primary]}</li>{/if}
        {#each e.secondary as s (s.pattern)}<li>{PATTERN_LABEL[s.pattern]} × {num(s.factor)}</li>{/each}
      </ul>
    {/if}

    <section class="card">
      <Switch label={EX.mine} checked={e.mine} onchange={toggleMine} />
      {#if error}<p class="error" role="alert">{error}</p>{/if}
    </section>

    {#if e.withWeights}<WeightsCard exercise={e} {round} />{/if}

    {#if e.equipment}
      <section class="card">
        <h2>{GEAR.atPlace}{#if place}<span class="place">{` · ${place.name}`}</span>{/if}</h2>
        {#if !place}
          <p class="muted">{GEAR.noActive}</p>
        {:else if gear}
          <p><b>{gearName(gear)}</b><br /><span class="muted">{gearSummary(gear)}</span></p>
        {:else}
          <p class="warn">{GEAR.missing(place.name)}</p>
        {/if}
      </section>
    {/if}

    {#if e.cue}
      <section class="card">
        <h2 class="small">{EX.cue}</h2>
        <p>{e.cue}</p>
      </section>
    {/if}

    <section class="card">
      <h2>{EX.details}</h2>
      <dl>
        <div><dt>{EX.measures}</dt><dd>{e.measures.map((m) => MEASURE_LABEL[m]).join(' · ')}</dd></div>
        <div>
          <dt>{EX.equipment}</dt>
          <dd>{e.equipment ? `${e.equipmentCount > 1 ? `${e.equipmentCount} × ` : ''}${EQUIPMENT_LABEL[e.equipment]}` : '–'}</dd>
        </div>
        <div><dt>{EX.withWeights}</dt><dd>{e.withWeights ? EX.yes : EX.no}</dd></div>
        {#if e.unilateral && e.sides}<div><dt>{EX.sideFlow}</dt><dd>{SIDE_FLOW_LABEL[e.sides]}</dd></div>{/if}
        {#if e.measures[0] && e.measures[0] !== 'seconds'}
          <div><dt>{EX.tempo}</dt><dd>{num(e.tempo)} {TEMPO_UNIT[e.measures[0]]}</dd></div>
        {/if}
        {#if e.aliases?.length}<div><dt>{EX.aliases}</dt><dd>{e.aliases.join(', ')}</dd></div>{/if}
      </dl>
    </section>
    <p class="more">{EX.more}</p>
  {/if}
</main>

<style>
  h1 {
    margin: 0;
    font-size: 30px;
    font-weight: 800;
    line-height: 1.1;
  }
  .sub {
    margin: -4px 0 0;
    font-size: 14px;
    color: var(--ink2);
  }
  .pats {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .pats li {
    min-height: 32px;
    display: flex;
    align-items: center;
    padding: 0 12px;
    border-radius: 999px;
    background: var(--chip);
    font-size: 14px;
    font-weight: 650;
  }
  .pats .primary {
    background: var(--acc);
    color: var(--on-acc);
  }
  h2 {
    margin: 0 0 4px;
    font-size: 18px;
    font-weight: 750;
  }
  h2.small {
    font-size: 13px;
    font-weight: 650;
    color: var(--ink2);
  }
  .card p {
    margin: 0;
    font-size: 16px;
    line-height: 1.4;
  }
  dl {
    margin: 0;
  }
  dl div {
    display: flex;
    justify-content: space-between;
    gap: 16px;
    min-height: 48px;
    align-items: center;
    border-bottom: 1px solid var(--line);
  }
  dl div:last-child {
    border-bottom: 0;
  }
  dt {
    font-size: 14px;
    color: var(--ink2);
  }
  dd {
    margin: 0;
    font-size: 16px;
    font-weight: 700;
    text-align: right;
  }
  .note {
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin: 0;
    font-size: 14px;
    color: var(--ink2);
  }
  .note p {
    margin: 0;
  }
  .place {
    font-weight: 500;
    color: var(--ink2);
  }
  .muted {
    font-size: 14px;
    color: var(--ink2);
  }
  .warn {
    padding: 10px 12px;
    border-radius: 14px;
    background: var(--warn-bg);
    color: var(--warn-fg);
  }
  .more {
    margin: 0;
    font-size: 13px;
    color: var(--ink2);
  }
  .error {
    color: var(--err);
    font-size: 14px;
  }
</style>
