<script lang="ts">
import { isChanged } from '../core/library/edit';
import { START_EXERCISES } from '../core/library/start-exercises';
import { EQUIPMENT_LABEL, EX, LIB, MEASURE_LABEL, num, PATTERN_LABEL, SIDE_FLOW_LABEL, TEMPO_UNIT } from '../i18n/de';
import { library } from './library.svelte';
import { router } from './router.svelte';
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
  <header class="bar">
    <button class="icon" aria-label={EX.back} onclick={() => router.back({ tab: 'bibliothek', view: 'uebungen' })}>
      <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"
        ><path d="m15 5-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" /></svg
      >
    </button>
    {#if e}<button class="link" onclick={() => router.go({ tab: 'bibliothek', view: 'bearbeiten', id })}>{EX.edit}</button>{/if}
  </header>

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

    {#if e.withWeights}<WeightsCard exercise={e} />{/if}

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
  .bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-height: 48px;
    margin: -12px -8px 0;
  }
  .icon {
    width: 48px;
    height: 48px;
    display: grid;
    place-items: center;
    border-radius: 50%;
  }
  .link {
    min-height: 48px;
    padding: 0 8px;
    font-size: 16px;
    font-weight: 750;
    color: var(--acc-ink);
  }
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
