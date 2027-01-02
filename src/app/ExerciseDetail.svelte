<script lang="ts">
import { hasHowTo } from '../core/library/exercise';
import { sameName } from '../core/library/match';
import { focusOf } from '../core/library/tags';
import { CATEGORY_LABEL, EX, exerciseEquipLabel, FOCUS_LABEL, LIB, PATTERN_LABEL } from '../i18n/de';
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
import Parts from './ui/Parts.svelte';

// Steckbrief ansehen (Doku 12, Entwurf BI-Steckbrief). Welches Equipment die Übung je Ort nutzt, wählt die Automatik; die Karte zeigt es nur an (E-168).
interface Props {
  id: string;
}
let { id }: Props = $props();

const e = $derived(library.get(id));
const target = $derived({ kind: 'exercise', id } as const);
let pausing = $state(false);
let showing = $state(false);
/** Unter dem Muster: Equipment, Body Focus, Kategorien (E-307). Was der Name oder ein Muster schon sagt, fehlt (Rower, Plank: E-174). */
const facts = $derived.by(() => {
  if (!e) return '';
  const patterns = e.patterns.map((p) => PATTERN_LABEL[p]);
  const equip = exerciseEquipLabel(e);
  const focus = focusOf(e).map((f) => FOCUS_LABEL[f]);
  return [
    ...(sameName(equip, e.name) ? [] : [equip]),
    ...focus.filter((label) => !patterns.includes(label)),
    ...(e.categories ?? []).map((c) => CATEGORY_LABEL[c]),
  ].join(' · ');
});
</script>

<main class="page broad">
  <BackBar
    backLabel={EX.back}
    title={e?.name ?? ''}
    sub={e?.patterns.map((p) => PATTERN_LABEL[p]).join(' · ')}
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
    <!-- Muster mit Figur, der Rest als eine Zeile Text: Hier ist nichts antippbar (E-307). -->
    <div class="facts">
      {#if e.patterns.length}
        <ul aria-label={EX.patterns}>{#each e.patterns as p (p)}<li><Icon name={p} />{PATTERN_LABEL[p]}</li>{/each}</ul>
      {/if}
      {#if facts || e.source === 'own'}
        <p>{#if facts}<Parts text={facts} />{/if}{#if e.source === 'own'}{facts ? '\u00a0· ' : ''}<b>{LIB.own}</b>{/if}</p>
      {/if}
    </div>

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
  .facts {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin-top: -2px;
  }
  .facts ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-wrap: wrap;
    gap: 4px 16px;
    font-size: 16px;
    font-weight: 700;
    color: var(--acc-ink);
  }
  .facts li {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .facts p {
    margin: 0;
    font-size: 14px;
    line-height: 1.4;
    color: var(--ink2);
  }
  .facts b {
    font-weight: 700;
    color: var(--ink);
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
