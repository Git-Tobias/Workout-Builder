<script lang="ts">
import { hasHowTo } from '../core/library/exercise';
import { equipTagOf, focusOf } from '../core/library/tags';
import { CATEGORY_LABEL, EQUIP_TAG_LABEL, EX, FOCUS_LABEL, PATTERN_LABEL } from '../i18n/de';
import DetailsCard from './DetailsCard.svelte';
import ExerciseHistory from './ExerciseHistory.svelte';
import ExerciseWorkouts from './ExerciseWorkouts.svelte';
import HowToSheet from './HowToSheet.svelte';
import LoadCard from './LoadCard.svelte';
import { library } from './library.svelte';
import MarkButton from './MarkButton.svelte';
import PastCard from './PastCard.svelte';
import PauseSheet from './PauseSheet.svelte';
import PauseStatus from './PauseStatus.svelte';
import PlaceGear from './PlaceGear.svelte';
import { pauses } from './pauses.svelte';
import { router } from './router.svelte';
import BackBar from './ui/BackBar.svelte';
import Icon from './ui/Icon.svelte';
import LinkRow from './ui/LinkRow.svelte';

// Steckbrief ansehen (Doku 12, Entwurf BI-Steckbrief). Welches Equipment die Übung je Ort nutzt, wählt die Automatik; die Karte zeigt es nur an (E-168).
interface Props {
  id: string;
}
let { id }: Props = $props();

const e = $derived(library.get(id));
const target = $derived({ kind: 'exercise', id } as const);
let pausing = $state(false);
let showing = $state(false);
/** Plank: Muster Core und Body Focus Core sind dasselbe Wort, einmal reicht (E-174). */
const focusLabels = $derived.by(() => {
  if (!e) return [];
  const patterns = e.patterns.map((p) => PATTERN_LABEL[p]);
  return focusOf(e)
    .map((f) => FOCUS_LABEL[f])
    .filter((label) => !patterns.includes(label));
});
</script>

<main class="page broad">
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
    <div class="head">
      <h1>{e.name}</h1>
      <MarkButton exercise={e} />
    </div>
    <!-- Muster gefüllt, übrige Tags nur mit Rand: das Wichtigste zuerst (E-169, E-204). Kategorien darunter, kleiner (E-306). -->
    <ul class="tags" aria-label={EX.tags}>
      {#each e.patterns as p (p)}<li class="pattern"><Icon name={p} />{PATTERN_LABEL[p]}</li>{/each}
      {#each focusLabels as label (label)}<li>{label}</li>{/each}
      <li>{EQUIP_TAG_LABEL[equipTagOf(e)]}</li>
    </ul>
    {#if e.source === 'own' || e.categories?.length}
      <ul class="labels" aria-label={EX.labels}>
        {#if e.source === 'own'}<li class="own">{EX.own}</li>{/if}
        {#each e.categories ?? [] as c (c)}<li>{CATEGORY_LABEL[c]}</li>{/each}
      </ul>
    {/if}

    <div class="cols">
      <div>
        <PauseStatus exercise={e} onedit={() => (pausing = true)} />
        {#if hasHowTo(e)}
          <section class="card list">
            <LinkRow title={EX.howTo} sub={EX.howToSub(e)} onclick={() => (showing = true)}>
              {#snippet lead()}<Icon name={e.video ? 'play' : 'text'} />{/snippet}
            </LinkRow>
          </section>
        {/if}
        <LoadCard exercise={e} />
        <PastCard exercise={e} />
        <PlaceGear exercise={e} />

      </div>
      <div>
        <DetailsCard exercise={e} onpause={pauses.find(target) ? undefined : () => (pausing = true)} />
        <ExerciseWorkouts exerciseId={e.id} />
        <ExerciseHistory exerciseId={e.id} />
      </div>
    </div>
  {/if}
</main>

{#if showing && e}<HowToSheet exercise={e} onclose={() => (showing = false)} />{/if}
{#if pausing && e}<PauseSheet {target} onclose={() => (pausing = false)} />{/if}

<style>
  .head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 8px;
  }
  /* Tippfläche ragt über Zeile und Rand hinaus: Das Zeichen steht auf Höhe der ersten Zeile und bündig mit den Karten. */
  .head > :global(.mark) {
    margin: -8px -10px -8px 0;
  }
  h1 {
    min-width: 0;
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
  .tags .pattern {
    border-color: var(--acc);
    background: var(--acc);
    color: var(--on-acc);
  }
  .labels {
    list-style: none;
    margin: -2px 0 0;
    padding: 0;
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .labels li {
    padding: 4px 8px;
    border-radius: 8px;
    background: var(--chip);
    font-size: 13px;
    font-weight: 700;
    color: var(--ink2);
  }
  .labels .own {
    background: var(--acc-soft);
    color: var(--acc-ink);
  }
  .note {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .note p {
    margin: 0;
  }
</style>
