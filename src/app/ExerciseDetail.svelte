<script lang="ts">
import { isChanged } from '../core/library/edit';
import { measuresOf } from '../core/library/exercise';
import { START_EXERCISES } from '../core/library/start-exercises';
import { equipTagOf, focusOf } from '../core/library/tags';
import { EQUIP_TAG_LABEL, EX, exerciseEquipLabel, FOCUS_LABEL, LIB, MEASURE_LABEL, num, PATTERN_LABEL } from '../i18n/de';
import LoadCard from './LoadCard.svelte';
import { library } from './library.svelte';
import PlaceGear from './PlaceGear.svelte';
import { router } from './router.svelte';
import BackBar from './ui/BackBar.svelte';

// Steckbrief ansehen (Doku 12, Entwurf BI-Steckbrief). Welches Equipment die Übung je Ort nutzt, wählt die Automatik; die Karte zeigt es nur an (E-168).
interface Props {
  id: string;
}
let { id }: Props = $props();

const e = $derived(library.get(id));
const standard = $derived(START_EXERCISES.find((s) => s.id === id));
const changed = $derived(e ? isChanged(e, standard) : false);

const sub = $derived.by(() => {
  if (!e) return '';
  const parts = [exerciseEquipLabel(e)];
  parts.push(e.unilateral ? EX.unilateral : EX.bilateral);
  if (e.source === 'own') parts.push(EX.own);
  else if (changed) parts.push(EX.changed);
  return parts.join(' · ');
});

const focus = $derived(e && focusOf(e));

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
    <div class="title">
      <h1>{e.name}</h1>
      <button class="mark" aria-label={LIB.mine} aria-pressed={e.mine} onclick={toggleMine}>
        <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"
          ><path d="M7 4h10a1 1 0 0 1 1 1v15l-6-4.5L6 20V5a1 1 0 0 1 1-1Z" fill={e.mine ? 'currentColor' : 'none'} stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" /></svg
        >
      </button>
    </div>
    {#if error}<p class="error" role="alert">{error}</p>{/if}
    <p class="sub">{sub}</p>
    <!-- Hauptmuster gefüllt, Nebenmuster getönt, übrige Tags nur mit Rand: das Wichtigste zuerst (E-169). -->
    <ul class="tags" aria-label={EX.tags}>
      {#if e.primary}<li class="primary">{PATTERN_LABEL[e.primary]}</li>{/if}
      {#each e.secondary as s (s.pattern)}<li class="secondary">{PATTERN_LABEL[s.pattern]} × {num(s.factor)}</li>{/each}
      {#if focus}<li>{FOCUS_LABEL[focus]}</li>{/if}
      <li>{EQUIP_TAG_LABEL[equipTagOf(e)]}</li>
    </ul>

    <LoadCard exercise={e} />
    <PlaceGear exercise={e} />

    {#if e.cue}
      <section class="card">
        <h2 class="small">{EX.cue}</h2>
        <p>{e.cue}</p>
      </section>
    {/if}

    <section class="card">
      <h2>{EX.details}</h2>
      <dl>
        <div>
          <dt>{EX.units}</dt>
          <dd>{measuresOf(e).map((m) => MEASURE_LABEL[m]).join(' · ')}</dd>
        </div>
        <div>
          <dt>{EX.equipment}</dt>
          <dd>{e.equipment ? exerciseEquipLabel(e) : '–'}</dd>
        </div>
        {#if e.aliases?.length}<div><dt>{EX.aliases}</dt><dd>{e.aliases.join(', ')}</dd></div>{/if}
      </dl>
    </section>
  {/if}
</main>

<style>
  .title {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 8px;
  }
  /* Tippfläche 48 px, optisch auf einer Linie mit „Bearbeiten“ (E-097). */
  .mark {
    flex: none;
    width: 48px;
    height: 48px;
    margin: -8px -12px -8px 0;
    display: grid;
    place-items: center;
    border-radius: 50%;
    color: var(--ink2);
  }
  .mark[aria-pressed="true"] {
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
  .tags {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .tags li {
    min-height: 32px;
    display: flex;
    align-items: center;
    padding: 0 12px;
    border-radius: 999px;
    border: 1.5px solid var(--line2);
    font-size: 14px;
    font-weight: 650;
    color: var(--ink2);
  }
  .tags .primary {
    border-color: var(--acc);
    background: var(--acc);
    color: var(--on-acc);
  }
  .tags .secondary {
    border-color: var(--acc-soft);
    background: var(--acc-soft);
    color: var(--acc-ink);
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
</style>
