<script lang="ts">
import { equipTagOf, focusOf } from '../core/library/tags';
import { EQUIP_TAG_LABEL, EX, FOCUS_LABEL, num, PATTERN_LABEL } from '../i18n/de';
import DetailsCard from './DetailsCard.svelte';
import ExerciseHistory from './ExerciseHistory.svelte';
import ExerciseWorkouts from './ExerciseWorkouts.svelte';
import LoadCard from './LoadCard.svelte';
import { library } from './library.svelte';
import PlaceGear from './PlaceGear.svelte';
import { router } from './router.svelte';
import BackBar from './ui/BackBar.svelte';
import Icon from './ui/Icon.svelte';

// Steckbrief ansehen (Doku 12, Entwurf BI-Steckbrief). Welches Equipment die Übung je Ort nutzt, wählt die Automatik; die Karte zeigt es nur an (E-168).
interface Props {
  id: string;
}
let { id }: Props = $props();

const e = $derived(library.get(id));
/** Plank: Muster Core und Body Focus Core sind dasselbe Wort, einmal reicht (E-174); der Hauptfokus weicht nur dem Hauptmuster. */
const focusLabels = $derived.by(() => {
  if (!e) return [];
  const patterns = [...(e.primary ? [e.primary] : []), ...e.secondary.map((s) => s.pattern)].map((p) => PATTERN_LABEL[p]);
  return focusOf(e)
    .map((f) => FOCUS_LABEL[f])
    .filter((label, i) => !(i === 0 ? patterns.slice(0, 1) : patterns).includes(label));
});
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
    {#if e.source === 'own'}<p class="sub">{EX.own}</p>{/if}
    <!-- Hauptmuster gefüllt, Nebenmuster getönt, übrige Tags nur mit Rand: das Wichtigste zuerst (E-169). -->
    <ul class="tags" aria-label={EX.tags}>
      {#if e.primary}<li class="primary"><Icon name={e.primary} />{PATTERN_LABEL[e.primary]}</li>{/if}
      {#each e.secondary as s (s.pattern)}<li class="secondary"><Icon name={s.pattern} />{PATTERN_LABEL[s.pattern]} × {num(s.factor)}</li>{/each}
      {#each focusLabels as label (label)}<li>{label}</li>{/each}
      <li>{EQUIP_TAG_LABEL[equipTagOf(e)]}</li>
    </ul>

    <LoadCard exercise={e} />
    <PlaceGear exercise={e} />

    {#if e.cue}
      <section class="card">
        <h2>{EX.cue}</h2>
        <p>{e.cue}</p>
      </section>
    {/if}

    <DetailsCard exercise={e} />
    <ExerciseWorkouts exerciseId={e.id} />
    <ExerciseHistory exerciseId={e.id} />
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
    gap: 6px;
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
    font-size: 13px;
    font-weight: 650;
    color: var(--ink2);
  }
  .card p {
    margin: 0;
    font-size: 16px;
    line-height: 1.4;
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
