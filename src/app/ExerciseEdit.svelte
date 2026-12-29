<script lang="ts">
import { newId } from '../adapters/ids';
import { iconOf } from '../core/equipment/catalog';
import {
  blankExercise,
  editProblems,
  finish,
  isChanged,
  resetToStandard,
  toggleTempo,
  withCategories,
  withFocus,
  withStandard,
} from '../core/library/edit';
import {
  BODY_FOCUS,
  type BodyFocus,
  EXERCISE_CATEGORIES,
  type Exercise,
  isCountable,
  isEndurance,
  type Kind,
  kindsOfMeasure,
  MAX_DESCRIPTION,
  measureOfKind,
  TEMPO_MEASURES,
} from '../core/library/exercise';
import { START_EXERCISES } from '../core/library/start-exercises';
import { focusOf, toggled, toggleFocus } from '../core/library/tags';
import { videoFrom, videoLink } from '../core/library/video';
import { sameContent } from '../core/same';
import type { TempoKind } from '../core/timer/model';
import { CATEGORY_LABEL, EDIT_PROBLEM, EX, FOCUS_LABEL, HELP, kindLabel, LIB, MEASURE_LABEL, TEMPO_KIND_LABEL } from '../i18n/de';
import EquipmentSheet from './EquipmentSheet.svelte';
import { equipment } from './equipment.svelte';
import TermsHelp from './help/TermsHelp.svelte';
import { library } from './library.svelte';
import PatternCard from './PatternCard.svelte';
import { router, shows } from './router.svelte';
import { Saving } from './saving.svelte';
import ConfirmSheet from './ui/ConfirmSheet.svelte';
import EditBar from './ui/EditBar.svelte';
import Icon from './ui/Icon.svelte';
import PickField from './ui/PickField.svelte';
import RadioList from './ui/RadioList.svelte';
import Stepper from './ui/Stepper.svelte';
import Switch from './ui/Switch.svelte';
import YouTube from './ui/YouTube.svelte';

// Steckbrief bearbeiten oder neue Übung anlegen (E-047: jeder Wert anpassbar).
interface Props {
  id: string;
}
let { id }: Props = $props();

const isNew = $derived(id === 'neu');
const original = $derived(isNew ? undefined : library.get(id));
const standard = $derived(START_EXERCISES.find((s) => s.id === id));

// Arbeitskopie: Änderungen landen erst mit „Speichern“ in der Bibliothek.
let draft = $state<Exercise | undefined>();
/** Der Stand beim Öffnen, für „Gibt es Ungespeichertes?“. */
let opened = $state.raw<Exercise | undefined>();
$effect.pre(() => {
  if (draft) return;
  opened = isNew ? blankExercise(newId()) : original;
  if (opened) draft = structuredClone($state.snapshot(opened)) as Exercise;
});

let tried = $state(false);
let confirm = $state<'reset' | 'delete' | undefined>();
const saving = new Saving();
const problems = $derived(draft ? editProblems(draft, library.exercises) : []);
const focus = $derived(draft ? focusOf(draft) : []);
const aliasText = $derived(draft?.aliases?.join(', ') ?? '');

function update(patch: Partial<Exercise>) {
  if (draft) draft = { ...draft, ...patch } as Exercise;
}

function toggle(k: TempoKind) {
  if (draft) update({ tempi: toggleTempo(draft.tempi, k) });
}

/** Eingefügter Link, wie er dasteht; gespeichert wird nur das Video daraus (E-305). */
let typed = $state<string | undefined>();
const link = $derived(typed ?? (draft?.video ? videoLink(draft.video) : ''));
const badLink = $derived(!!link.trim() && !draft?.video);
function setLink(text: string) {
  if (!draft) return;
  typed = text;
  const { video: _, ...rest } = draft;
  const video = videoFrom(text);
  draft = video ? { ...rest, video } : rest;
}

function setFocus(list: readonly BodyFocus[]) {
  if (draft) draft = withFocus(draft, list);
}

/** Offenes Blatt „Equipment“ bzw. „Weiteres Equipment“ (E-173). */
let picking = $state<'equipment' | 'second' | undefined>();
const NONE = {
  equipment: { icon: 'body', name: EX.noEquipment },
  second: { icon: 'none', name: EX.noSecond },
} as const;

function setEquipment(v: Kind | undefined) {
  if (!draft) return;
  const { equipment: _, second: __, ownWeights: ___, ...rest } = draft;
  // Das weitere ist nie das Gerät selbst.
  const keep = draft.second && draft.second !== v ? { second: draft.second } : {};
  draft = v ? { ...rest, equipment: v, ...keep } : { ...rest, equipmentCount: 1, ...keep };
}

function setSecond(v: Kind | undefined) {
  if (!draft) return;
  const { second: _, ...rest } = draft;
  draft = v ? { ...rest, second: v } : rest;
}

function done(savedId: string) {
  if (isNew) router.replace({ tab: 'bibliothek', view: 'uebung', id: savedId });
  else router.back({ tab: 'bibliothek', view: 'uebung', id: savedId });
}

async function save() {
  tried = true;
  if (!draft || problems.length || badLink) return;
  const clean = finish(draft);
  await saving.once(async () => {
    await library.save(clean);
    done(clean.id);
  });
}

function reset() {
  if (!draft || !standard) return;
  draft = resetToStandard(draft, standard);
  typed = undefined;
  confirm = undefined;
}

const remove = () =>
  saving.once(async () => {
    await library.remove(id);
    // Steckbrief und Formular gibt es nicht mehr: zurück auf die Seite davor (P-13).
    router.back({ tab: 'bibliothek', view: 'uebungen' }, shows(id));
  });

function cancel() {
  router.back(isNew ? { tab: 'bibliothek', view: 'uebungen' } : { tab: 'bibliothek', view: 'uebung', id });
}
</script>

{#snippet gear(label: string, kind: Kind | undefined, open: 'equipment' | 'second')}
  <PickField {label} hideLabel={open === 'equipment'} value={kind ? kindLabel(kind) : NONE[open].name} onclick={() => (picking = open)}>
    {#snippet lead()}<Icon name={kind ? iconOf(equipment.data.locations, kind) : NONE[open].icon} size={24} />{/snippet}
  </PickField>
{/snippet}

<main class="page edit">
  <EditBar title={isNew ? EX.newTitle : EX.editTitle} changed={badLink || !sameContent(draft, opened)} busy={!draft} oncancel={cancel} onsave={save} />

  {#if !draft}
    <p class="card note">{library.status === 'ready' ? EX.notFound : '…'}</p>
  {:else}
    <section class="card">
      <label class="field">
        <span>{EX.name}</span>
        <input class="box" value={draft.name} oninput={(e) => update({ name: e.currentTarget.value })} maxlength="80" autocomplete="off" />
      </label>
      <label class="field">
        <span>{EX.aliases} <small>{EX.aliasesHint}</small></span>
        <input
          class="box"
          value={aliasText}
          onchange={(e) => update({ aliases: e.currentTarget.value.split(',') })}
          autocomplete="off"
        />
      </label>
    </section>

    <PatternCard exercise={draft} onchange={(e) => (draft = e)} />

    <section class="card">
      <h2>{LIB.focus}</h2>
      <div class="chips" role="group" aria-label={LIB.focus}>
        {#each BODY_FOCUS as f (f)}
          <button class="chip" aria-pressed={focus.includes(f)} onclick={() => setFocus(toggleFocus(focus, f))}>{FOCUS_LABEL[f]}</button>
        {/each}
      </div>
      {#if focus.length > 1}
        <span class="sub main">{EX.mainFocus}<small>{EX.mainFocusHint}</small></span>
        <RadioList
          label={EX.mainFocus}
          choices={BODY_FOCUS.filter((f) => focus.includes(f)).map((f) => ({ id: f, name: FOCUS_LABEL[f] }))}
          value={focus[0] ?? ''}
          onchoose={(f) => setFocus([f as BodyFocus, ...focus.filter((x) => x !== f)])}
        />
      {/if}
    </section>

    <section class="card">
      <div>
        <div class="titled">
          <h2>{LIB.category}</h2>
          <TermsHelp
            title={LIB.category}
            intro={HELP.exerciseCategories.intro}
            items={EXERCISE_CATEGORIES.map((c) => [CATEGORY_LABEL[c], HELP.exerciseCategories.of[c]] as const)}
          />
        </div>
        <p class="sub">{EX.categoryHint}</p>
      </div>
      <div class="chips" role="group" aria-label={LIB.category}>
        {#each EXERCISE_CATEGORIES as c (c)}
          <button
            class="chip"
            aria-pressed={!!draft.categories?.includes(c)}
            onclick={() => draft && (draft = withCategories(draft, toggled(draft.categories ?? [], c)))}
          >{CATEGORY_LABEL[c]}</button>
        {/each}
      </div>
    </section>

    <section class="card">
      <div>
        <h2>{EX.tempi}</h2>
        <p class="sub">{EX.tempiHint}</p>
      </div>
      <!-- Zusammengehörige Tempi stehen in einer Zeile, je Zeile höchstens eins (E-169). -->
      {#each TEMPO_MEASURES as m (m)}
        <div class="unit" role="group" aria-label={MEASURE_LABEL[m]}>
          <span class="sub">{MEASURE_LABEL[m]}</span>
          <div class="chips">
            {#each kindsOfMeasure(m) as k (k)}
              <button class="chip" aria-pressed={draft.tempi.includes(k)} onclick={() => toggle(k)}>{TEMPO_KIND_LABEL[k]}</button>
            {/each}
          </div>
        </div>
      {/each}
      {#if draft.tempi.length > 1}
        <span class="sub">{EX.preselected}</span>
        <RadioList
          label={EX.preselected}
          choices={draft.tempi.map((k) => ({ id: k, name: MEASURE_LABEL[measureOfKind(k)] }))}
          value={draft.tempi[0] ?? ''}
          onchoose={(k) => draft && update({ tempi: withStandard(draft.tempi, k as TempoKind) })}
        />
      {/if}
    </section>

    <section class="card">
      <h2>{EX.equipment}</h2>
      {@render gear(EX.equipment, draft.equipment, 'equipment')}
      {#if draft.equipment && isCountable(draft)}
        <Stepper label={EX.count} value={draft.equipmentCount} step={1} min={1} max={4} onchange={(v) => update({ equipmentCount: v })} />
      {/if}
      {@render gear(EX.second, draft.second, 'second')}
      {#if !isEndurance(draft)}
        <Switch label={EX.sides} hint={EX.sidesHint} checked={draft.unilateral} onchange={(v) => update({ unilateral: v })} />
      {/if}
    </section>

    <section class="card">
      <h2>{EX.howTo}</h2>
      <label class="field">
        <span>{EX.description}</span>
        <textarea
          class="box"
          rows="3"
          maxlength={MAX_DESCRIPTION}
          value={draft.description ?? ''}
          oninput={(e) => update({ description: e.currentTarget.value })}
        ></textarea>
      </label>
      <label class="field">
        <span>{EX.standard} <small>{EX.standardHint}</small></span>
        <textarea
          class="box"
          rows="4"
          maxlength={MAX_DESCRIPTION}
          value={draft.standard ?? ''}
          oninput={(e) => update({ standard: e.currentTarget.value })}
        ></textarea>
      </label>
      <label class="field">
        <span>{EX.video} <small>{EX.videoHint}</small></span>
        <input
          class="box"
          inputmode="url"
          autocomplete="off"
          value={link}
          aria-invalid={badLink}
          oninput={(e) => setLink(e.currentTarget.value)}
        />
      </label>
      {#if draft.video}
        {#key draft.video.id}<YouTube video={draft.video} name={draft.name} figure={draft.patterns[0] ?? 'body'} />{/key}
      {:else if badLink}
        <p class="error" role="alert">{EX.videoInvalid}</p>
      {:else if draft.name.trim()}
        <a
          class="chip act"
          href={`https://www.youtube.com/results?search_query=${encodeURIComponent(draft.name.trim())}`}
          target="_blank"
          rel="noopener">{EX.videoSearch}</a
        >
      {/if}
    </section>

    <section class="card">
      <label class="field">
        <span>{EX.cue} <small>{EX.cueHint}</small></span>
        <textarea class="box" rows="2" maxlength="140" value={draft.cue ?? ''} oninput={(e) => update({ cue: e.currentTarget.value })}></textarea>
      </label>
    </section>

    {#if tried && (problems.length || badLink)}
      <ul class="error problems" role="alert">
        {#each problems as p (p)}<li>{EDIT_PROBLEM[p]}</li>{/each}
        {#if badLink}<li>{EX.videoInvalid}</li>{/if}
      </ul>
    {/if}
    {#if saving.error && confirm !== 'delete'}<p class="error" role="alert">{saving.error}</p>{/if}

    {#if standard && isChanged(draft, standard)}
      <button class="pill outline" onclick={() => (confirm = 'reset')}>{EX.reset}</button>
    {/if}
    {#if !isNew && original?.source === 'own'}
      <button class="pill outline danger" onclick={() => ((saving.error = ''), (confirm = 'delete'))}>{EX.delete}</button>
    {/if}
    <button class="pill solid" onclick={save}>{isNew ? EX.add : EX.save}</button>
  {/if}
</main>

{#if confirm === 'reset'}
  <ConfirmSheet title={EX.reset} text={EX.resetConfirm} confirmLabel={EX.resetYes} onconfirm={reset} onclose={() => (confirm = undefined)} />
{:else if confirm === 'delete'}
  <ConfirmSheet title={EX.delete} text={EX.deleteConfirm} confirmLabel={EX.deleteYes} onconfirm={remove} onclose={() => (confirm = undefined)} error={saving.error} />
{/if}

{#if draft && picking}
  {const main = $derived(picking === 'equipment')}
  <EquipmentSheet
    title={main ? EX.equipment : EX.second}
    none={NONE[picking]}
    value={main ? draft.equipment : draft.second}
    saved={[draft.equipment, draft.second]}
    except={main ? undefined : draft.equipment}
    onchoose={main ? setEquipment : setSecond}
    onclose={() => (picking = undefined)}
  />
{/if}

<style>
  .edit {
    padding-bottom: calc(32px + env(safe-area-inset-bottom));
  }
  .card {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .main {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
  }
  .unit {
    display: grid;
    grid-template-columns: 72px 1fr;
    align-items: baseline;
    gap: 8px;
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 16px 8px;
    padding: 8px 0;
  }
  a.chip {
    align-self: flex-start;
    text-decoration: none;
  }
  .problems {
    list-style: none;
  }
  .note {
    margin: 0;
    color: var(--ink2);
  }
</style>
