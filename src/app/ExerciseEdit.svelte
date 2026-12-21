<script lang="ts">
import { newId } from '../adapters/ids';
import { ownKindsIn } from '../core/equipment/catalog';
import {
  blankExercise,
  editProblems,
  finish,
  freeSecondary,
  isChanged,
  resetToStandard,
  toggleTempo,
  withFocus,
  withStandard,
} from '../core/library/edit';
import {
  BODY_FOCUS,
  DEFAULT_SECONDARY_FACTOR,
  type Exercise,
  isOwnKind,
  type Kind,
  kindsOfMeasure,
  measureOfKind,
  PATTERNS,
  type Pattern,
  TEMPO_MEASURES,
} from '../core/library/exercise';
import { START_EXERCISES } from '../core/library/start-exercises';
import { focusOf } from '../core/library/tags';
import type { TempoKind } from '../core/timer/model';
import { EDIT_PROBLEM, EQ, EX, FOCUS_LABEL, kindLabel, LIB, MEASURE_LABEL, PATTERN_LABEL, TEMPO_KIND_LABEL } from '../i18n/de';
import { equipment } from './equipment.svelte';
import { EQUIPMENT_GROUPS, withoutStandardNames } from './gear-kinds';
import { library } from './library.svelte';
import { router } from './router.svelte';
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

function setPrimary(v: string) {
  if (!draft) return;
  const { primary: _, ...rest } = draft;
  const p = v ? (v as Pattern) : undefined;
  // Wird ein Nebenmuster zum Hauptmuster, fällt es als Nebenmuster weg.
  draft = { ...rest, ...(p ? { primary: p } : {}), secondary: draft.secondary.filter((s) => s.pattern !== p) };
}

function toggle(k: TempoKind) {
  if (draft) update({ tempi: toggleTempo(draft.tempi, k) });
}

// Equipment aus Standard-Equipment und eigenem Equipment aller Orte (E-165); ein gespeichertes eigenes bleibt wählbar.
// Eigene Namen wie Standard-Equipment stehen nur als Standard da (E-166).
const ownOnly = $derived([
  ...new Set([
    ...withoutStandardNames(ownKindsIn(equipment.data.locations)),
    ...[draft?.equipment, draft?.second].filter((k) => k !== undefined).filter(isOwnKind),
  ]),
]);
const kindGroups = $derived([
  ...EQUIPMENT_GROUPS.map((g) => ({ label: EQ.fitsGroup[g.id], items: g.items as readonly Kind[] })),
  ...(ownOnly.length ? [{ label: EQ.fitsGroup.own, items: ownOnly }] : []),
]);

function setEquipment(v: string) {
  if (!draft) return;
  const { equipment: _, second: __, ownWeights: ___, ...rest } = draft;
  // Ohne Gerät kein weiteres Equipment; das weitere ist nie das Gerät selbst.
  const keep = v && draft.second && draft.second !== v ? { second: draft.second } : {};
  draft = v ? { ...rest, equipment: v as Kind, ...keep } : { ...rest, equipmentCount: 1 };
}

function setSecond(v: string) {
  if (!draft) return;
  const { second: _, ...rest } = draft;
  draft = v ? { ...rest, second: v as Kind } : rest;
}

function addSecondary() {
  if (!draft) return;
  const p = freeSecondary(draft, PATTERNS)[0];
  if (p) update({ secondary: [...draft.secondary, { pattern: p, factor: DEFAULT_SECONDARY_FACTOR }] });
}

function setSecondary(i: number, patch: Partial<{ pattern: Pattern; factor: number }>) {
  if (!draft) return;
  update({ secondary: draft.secondary.map((s, k) => (k === i ? { ...s, ...patch } : s)) });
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

    <section class="card">
      <label class="row">
        <span>{EX.primary}</span>
        <select value={draft.primary ?? ''} onchange={(e) => setPrimary(e.currentTarget.value)}>
          <option value="">{EX.noPrimary}</option>
          {#each PATTERNS as p (p)}<option value={p}>{PATTERN_LABEL[p]}</option>{/each}
        </select>
      </label>
      {#each draft.secondary as s, i (i)}
        <div class="sec">
          <select aria-label="{EX.secondary} {i + 1}" value={s.pattern} onchange={(e) => setSecondary(i, { pattern: e.currentTarget.value as Pattern })}>
            {#each PATTERNS as p (p)}<option value={p} disabled={p === draft.primary}>{PATTERN_LABEL[p]}</option>{/each}
          </select>
          <Stepper label={EX.factor} value={s.factor} step={0.25} min={0.25} max={1} onchange={(v) => setSecondary(i, { factor: v })} />
          <button class="icon" aria-label="{EX.remove}: {PATTERN_LABEL[s.pattern]}" onclick={() => update({ secondary: draft?.secondary.filter((_, k) => k !== i) ?? [] })}>
            <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" /></svg>
          </button>
        </div>
      {/each}
      {#if freeSecondary(draft, PATTERNS).length}
        <button class="add" onclick={addSecondary}>+ {EX.addSecondary}</button>
      {/if}
      <div role="group" aria-label={LIB.focus}>
        <span class="sub">{LIB.focus}</span>
        <div class="chips">
          {#each BODY_FOCUS as f (f)}
            <button class="chip" aria-pressed={focusOf(draft) === f} onclick={() => draft && (draft = withFocus(draft, f))}>{FOCUS_LABEL[f]}</button>
          {/each}
        </div>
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
      <label class="row">
        <span>{EX.equipment}</span>
        <select value={draft.equipment ?? ''} onchange={(e) => setEquipment(e.currentTarget.value)}>
          <option value="">{EX.noEquipment}</option>
          {#each kindGroups as g (g.label)}
            <optgroup label={g.label}>{#each g.items as q (q)}<option value={q}>{kindLabel(q)}</option>{/each}</optgroup>
          {/each}
        </select>
      </label>
      {#if draft.equipment}
        {@const main = draft.equipment}
        <Stepper label={EX.count} value={draft.equipmentCount} step={1} min={1} max={4} onchange={(v) => update({ equipmentCount: v })} />
        <label class="row">
          <span>{EX.second}</span>
          <select value={draft.second ?? ''} onchange={(e) => setSecond(e.currentTarget.value)}>
            <option value="">{EX.noSecond}</option>
            {#each kindGroups as g (g.label)}
              <optgroup label={g.label}>
                {#each g.items.filter((q) => q !== main) as q (q)}<option value={q}>{kindLabel(q)}</option>{/each}
              </optgroup>
            {/each}
          </select>
        </label>
      {/if}
      <Switch label={EX.sides} hint={EX.sidesHint} checked={draft.unilateral} onchange={(v) => update({ unilateral: v })} />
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
  textarea,
  select {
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
  textarea:focus,
  select:focus {
    outline: 0;
    border-color: var(--acc-ink);
  }
  .row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    min-height: 48px;
    font-size: 16px;
  }
  .row select {
    max-width: 60%;
  }
  .sec {
    display: grid;
    grid-template-columns: 1fr auto 48px;
    align-items: center;
    gap: 8px;
  }
  .sec :global(.row) {
    gap: 8px;
  }
  .sec :global(.label) {
    display: none;
  }
  .icon {
    width: 48px;
    height: 48px;
    display: grid;
    place-items: center;
    color: var(--ink2);
  }
  .add {
    align-self: flex-start;
    min-height: 48px;
    font-size: 16px;
    font-weight: 750;
    color: var(--acc-ink);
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
