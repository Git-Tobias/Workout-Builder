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
  withFocus,
  withStandard,
} from '../core/library/edit';
import {
  BODY_FOCUS,
  type Exercise,
  isCountable,
  isEndurance,
  type Kind,
  kindsOfMeasure,
  measureOfKind,
  TEMPO_MEASURES,
} from '../core/library/exercise';
import { START_EXERCISES } from '../core/library/start-exercises';
import { focusOf } from '../core/library/tags';
import type { TempoKind } from '../core/timer/model';
import { EDIT_PROBLEM, EX, FOCUS_LABEL, kindLabel, LIB, MEASURE_LABEL, TEMPO_KIND_LABEL } from '../i18n/de';
import EquipmentSheet from './EquipmentSheet.svelte';
import { equipment } from './equipment.svelte';
import { library } from './library.svelte';
import PatternCard from './PatternCard.svelte';
import { router } from './router.svelte';
import GearIcon from './ui/GearIcon.svelte';
import PickField from './ui/PickField.svelte';
import RadioList from './ui/RadioList.svelte';
import Stepper from './ui/Stepper.svelte';
import Switch from './ui/Switch.svelte';

// Steckbrief bearbeiten oder neue Übung anlegen (M2.2, E-047: jeder Wert anpassbar).
interface Props {
  id: string;
}
let { id }: Props = $props();

const isNew = $derived(id === 'neu');
const original = $derived(isNew ? undefined : library.get(id));
const standard = $derived(START_EXERCISES.find((s) => s.id === id));

// Arbeitskopie: Änderungen landen erst mit „Speichern“ in der Bibliothek.
let draft = $state<Exercise | undefined>();
$effect.pre(() => {
  if (draft) return;
  if (isNew) draft = blankExercise(newId());
  else if (original) draft = structuredClone($state.snapshot(original)) as Exercise;
});

let tried = $state(false);
let confirm = $state<'reset' | 'delete' | undefined>();
let error = $state('');
const problems = $derived(draft ? editProblems(draft, library.exercises) : []);
const aliasText = $derived(draft?.aliases?.join(', ') ?? '');

function update(patch: Partial<Exercise>) {
  if (draft) draft = { ...draft, ...patch } as Exercise;
}

function toggle(k: TempoKind) {
  if (draft) update({ tempi: toggleTempo(draft.tempi, k) });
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
  // Ohne Gerät kein weiteres Equipment; das weitere ist nie das Gerät selbst.
  const keep = v && draft.second && draft.second !== v ? { second: draft.second } : {};
  draft = v ? { ...rest, equipment: v, ...keep } : { ...rest, equipmentCount: 1 };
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
  if (!draft || problems.length) return;
  try {
    const clean = finish(draft);
    await library.save(clean);
    done(clean.id);
  } catch (err) {
    error = `${EX.saveError} ${String(err)}`;
  }
}

async function reset() {
  if (!draft || !standard) return;
  draft = resetToStandard(draft, standard);
  confirm = undefined;
}

async function remove() {
  try {
    await library.remove(id);
    // Steckbrief und Formular gibt es nicht mehr; zurück zur Liste, ohne tote Seiten in der Geschichte.
    router.replace({ tab: 'bibliothek', view: 'uebungen' });
  } catch (err) {
    error = `${EX.saveError} ${String(err)}`;
  }
}

function cancel() {
  router.back(isNew ? { tab: 'bibliothek', view: 'uebungen' } : { tab: 'bibliothek', view: 'uebung', id });
}
</script>

{#snippet gear(label: string, kind: Kind | undefined, open: 'equipment' | 'second')}
  <PickField {label} hideLabel={open === 'equipment'} value={kind ? kindLabel(kind) : NONE[open].name} onclick={() => (picking = open)}>
    {#snippet lead()}<GearIcon icon={kind ? iconOf(equipment.data.locations, kind) : NONE[open].icon} />{/snippet}
  </PickField>
{/snippet}

<main class="page edit">
  <header class="bar">
    <button class="link plain" onclick={cancel}>{EX.cancel}</button>
    <h1>{isNew ? EX.newTitle : EX.editTitle}</h1>
    <button class="link" onclick={save}>{EX.save}</button>
  </header>

  {#if !draft}
    <p class="card note">{library.status === 'ready' ? EX.notFound : '…'}</p>
  {:else}
    <section class="card">
      <label class="field">
        <span>{EX.name}</span>
        <input value={draft.name} oninput={(e) => update({ name: e.currentTarget.value })} maxlength="80" autocomplete="off" />
      </label>
      <label class="field">
        <span>{EX.aliases} <small>{EX.aliasesHint}</small></span>
        <input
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
          <button class="chip" aria-pressed={focusOf(draft) === f} onclick={() => draft && (draft = withFocus(draft, f))}>{FOCUS_LABEL[f]}</button>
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
      {#if draft.equipment}
        {#if isCountable(draft)}
          <Stepper label={EX.count} value={draft.equipmentCount} step={1} min={1} max={4} onchange={(v) => update({ equipmentCount: v })} />
        {/if}
        {@render gear(EX.second, draft.second, 'second')}
      {/if}
      {#if !isEndurance(draft)}
        <Switch label={EX.sides} hint={EX.sidesHint} checked={draft.unilateral} onchange={(v) => update({ unilateral: v })} />
      {/if}
    </section>

    <section class="card">
      <label class="field">
        <span>{EX.cue} <small>{EX.cueHint}</small></span>
        <textarea rows="2" maxlength="140" value={draft.cue ?? ''} oninput={(e) => update({ cue: e.currentTarget.value })}></textarea>
      </label>
    </section>

    {#if tried && problems.length}
      <ul class="problems" role="alert">
        {#each problems as p (p)}<li>{EDIT_PROBLEM[p]}</li>{/each}
      </ul>
    {/if}
    {#if error}<p class="problems" role="alert">{error}</p>{/if}

    {#if standard && isChanged(draft, standard)}
      {#if confirm === 'reset'}
        <div class="confirm">
          <p>{EX.resetConfirm}</p>
          <div class="pair">
            <button class="pill outline" onclick={() => (confirm = undefined)}>{EX.cancel}</button>
            <button class="pill solid" onclick={reset}>{EX.yes}</button>
          </div>
        </div>
      {:else}
        <button class="pill outline" onclick={() => (confirm = 'reset')}>{EX.reset}</button>
      {/if}
    {/if}
    {#if !isNew && original?.source === 'own'}
      {#if confirm === 'delete'}
        <div class="confirm">
          <p>{EX.deleteConfirm}</p>
          <div class="pair">
            <button class="pill outline" onclick={() => (confirm = undefined)}>{EX.cancel}</button>
            <button class="pill danger" onclick={remove}>{EX.yes}</button>
          </div>
        </div>
      {:else}
        <button class="pill outline danger" onclick={() => (confirm = 'delete')}>{EX.delete}</button>
      {/if}
    {/if}
    <button class="pill solid" onclick={save}>{isNew ? EX.add : EX.save}</button>
  {/if}
</main>

{#if draft && picking}
  {@const main = picking === 'equipment'}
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
  .bar {
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    align-items: center;
    min-height: 48px;
    margin: -12px -8px 0;
  }
  h1 {
    margin: 0;
    font-size: 16px;
    font-weight: 750;
    text-align: center;
  }
  .link {
    min-height: 48px;
    padding: 0 8px;
    font-size: 16px;
    font-weight: 750;
    color: var(--acc-ink);
    justify-self: end;
  }
  .link.plain {
    justify-self: start;
    color: var(--ink2);
    font-weight: 650;
  }
  .card {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .field {
    display: flex;
    flex-direction: column;
    gap: 6px;
    font-size: 14px;
    color: var(--ink2);
  }
  small {
    font-size: 12px;
  }
  .sub {
    margin: 0;
    font-size: 13px;
    color: var(--ink2);
  }
  input,
  textarea {
    font: inherit;
    font-size: 16px;
    color: var(--ink);
    background: var(--bg);
    border: 1.5px solid var(--line2);
    border-radius: 14px;
    min-height: 48px;
    padding: 10px 14px;
  }
  textarea {
    resize: vertical;
  }
  input:focus,
  textarea:focus {
    outline: 0;
    border-color: var(--acc-ink);
  }
  h2 {
    margin: 0;
    font-size: 18px;
    font-weight: 750;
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
  .problems {
    margin: 0;
    padding: 12px 16px 12px 32px;
    border-radius: 16px;
    background: var(--warn-bg);
    color: var(--warn-fg);
    font-size: 14px;
  }
  p.problems {
    padding-left: 16px;
  }
  .confirm {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .confirm p {
    margin: 0;
    font-size: 14px;
  }
  .pair {
    display: flex;
    gap: 10px;
  }
  .pair .pill {
    flex: 1;
  }
  .confirm .danger {
    background: var(--err);
    color: var(--bg);
  }
  .note {
    margin: 0;
    color: var(--ink2);
  }
</style>
