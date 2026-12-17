<script lang="ts">
import { todayIso } from '../adapters/clock';
import type { Exercise } from '../core/library/exercise';
import { parseDecimal, startWeights } from '../core/rules/nuzzo';
import { RANGES, type Range } from '../core/rules/ranges';
import { tempoFor } from '../core/rules/tempo';
import { EX, kg, num, RANGE_LABEL, rangeReps, TEMPO_UNIT, W } from '../i18n/de';
import { library } from './library.svelte';
import Sheet from './ui/Sheet.svelte';
import Stepper from './ui/Stepper.svelte';

// Arbeitsgewichte direkt im Steckbrief einstellen (E-075), mit 1RM und einmaligen Startwerten (E-073).
interface Props {
  exercise: Exercise;
}
let { exercise: e }: Props = $props();

type Editing = { kind: 'range'; range: Range; text: string; tempo: number } | { kind: 'oneRm'; text: string };
let editing = $state<Editing | undefined>();
let invalid = $state(false);
let error = $state('');

const unit = $derived(TEMPO_UNIT[e.measures[0] ?? 'reps']);
const proposal = $derived(e.oneRm && !e.weights ? startWeights(e.oneRm.kg) : undefined);

function open(range: Range) {
  invalid = false;
  const w = e.weights?.[range];
  editing = { kind: 'range', range, text: w === undefined ? '' : num(w), tempo: tempoFor(e.tempo, e.tempoByRange, range) };
}

function openOneRm() {
  invalid = false;
  editing = { kind: 'oneRm', text: e.oneRm ? num(e.oneRm.kg) : '' };
}

async function store(next: Exercise) {
  try {
    error = '';
    await library.save(next);
    editing = undefined;
  } catch (err) {
    error = `${EX.saveError} ${String(err)}`;
  }
}

/** Leeres Feld entfernt den Wert; sonst muss es eine Zahl > 0 sein. */
function readKg(text: string): number | null | undefined {
  if (!text.trim()) return null;
  const v = parseDecimal(text);
  return v !== undefined && v > 0 && v <= 500 ? v : undefined;
}

async function apply() {
  if (!editing) return;
  const v = readKg(editing.text);
  if (v === undefined) {
    invalid = true;
    return;
  }
  if (editing.kind === 'oneRm') {
    const { oneRm: _, ...rest } = e;
    // Das Datum ändert sich nur mit dem Wert; bloßes Bestätigen lässt es stehen.
    const date = v === e.oneRm?.kg ? e.oneRm.date : todayIso();
    await store(v === null ? rest : { ...rest, oneRm: { kg: v, date } });
    return;
  }
  const { range, tempo } = editing;
  const weights = { ...e.weights };
  if (v === null) delete weights[range];
  else weights[range] = v;
  // Nur ein abweichendes Tempo wird gemerkt; sonst folgt der Bereich weiter dem Standard der Übung.
  const tempos = { ...e.tempoByRange };
  if (tempo === tempoFor(e.tempo, undefined, range)) delete tempos[range];
  else tempos[range] = tempo;
  const { weights: _w, tempoByRange: _t, ...rest } = e;
  await store({
    ...rest,
    ...(Object.keys(weights).length ? { weights } : {}),
    ...(Object.keys(tempos).length ? { tempoByRange: tempos } : {}),
  });
}

async function takeProposal() {
  if (proposal) await store({ ...e, weights: proposal });
}
</script>

<section class="card">
  <div class="head">
    <h2>{W.title}</h2>
    <span>{W.columns}</span>
  </div>
  {#each RANGES as r (r)}
    {@const w = e.weights?.[r]}
    <button class="row" onclick={() => open(r)} aria-label="{RANGE_LABEL[r]} {w === undefined ? W.empty : kg(w)}">
      <span class="name"><b>{RANGE_LABEL[r]}</b><small>{rangeReps(r)}</small></span>
      <span class="kg">{w === undefined ? W.empty : kg(w)}</span>
      <span class="tempo">{num(tempoFor(e.tempo, e.tempoByRange, r))}<small>{W.perTen}</small></span>
    </button>
  {/each}

  {#if proposal}
    <div class="proposal">
      <p><b>{W.startTitle}</b><br />{RANGES.map((r) => num(proposal[r])).join(' · ')} kg</p>
      <small>{W.startHint}</small>
      <button class="pill solid" onclick={takeProposal}>{W.apply}</button>
    </div>
  {/if}

  <button class="row onerm" onclick={openOneRm}>
    <span class="name"><b>{W.oneRm}</b><small>{e.oneRm ? e.oneRm.date.split('-').reverse().join('.') : W.oneRmNone}</small></span>
    <span class="kg">{e.oneRm ? kg(e.oneRm.kg) : W.empty}</span>
  </button>
  {#if error}<p class="error" role="alert">{error}</p>{/if}
</section>

{#if editing}
  <Sheet title={editing.kind === 'oneRm' ? W.oneRm : `${RANGE_LABEL[editing.range]} · ${rangeReps(editing.range)}`} onclose={() => (editing = undefined)}>
    <label class="field">
      <span>{editing.kind === 'oneRm' ? W.oneRm : W.weight} <small>{editing.kind === 'oneRm' ? W.oneRmHint : W.weightHint}</small></span>
      <input
        inputmode="decimal"
        autocomplete="off"
        value={editing.text}
        oninput={(ev) => {
          if (editing) editing = { ...editing, text: ev.currentTarget.value };
          invalid = false;
        }}
        aria-invalid={invalid}
      />
    </label>
    {#if invalid}<p class="error" role="alert">{W.invalid}</p>{/if}
    {#if editing.kind === 'range'}
      <Stepper
        label={W.tempo}
        {unit}
        value={editing.tempo}
        step={0.5}
        min={0.5}
        max={60}
        onchange={(v) => {
          if (editing?.kind === 'range') editing = { ...editing, tempo: v };
        }}
      />
    {/if}
    <div class="pair">
      <button class="pill outline" onclick={() => (editing = undefined)}>{W.cancel}</button>
      <button class="pill solid" onclick={apply}>{W.apply}</button>
    </div>
  </Sheet>
{/if}

<style>
  .card {
    display: flex;
    flex-direction: column;
  }
  .head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    margin-bottom: 4px;
  }
  h2 {
    margin: 0;
    font-size: 18px;
    font-weight: 750;
  }
  .head span {
    font-size: 13px;
    color: var(--ink2);
  }
  .row {
    display: grid;
    grid-template-columns: 1fr auto 72px;
    align-items: center;
    gap: 12px;
    min-height: 56px;
    border-bottom: 1px solid var(--line);
    text-align: left;
  }
  .row.onerm {
    grid-template-columns: 1fr auto;
    border-bottom: 0;
  }
  .name {
    display: flex;
    flex-direction: column;
  }
  .name b {
    font-size: 16px;
    font-weight: 750;
  }
  small {
    font-size: 12px;
    color: var(--ink2);
    font-weight: 500;
  }
  .kg {
    font-size: 16px;
    font-weight: 750;
  }
  .tempo {
    text-align: right;
    font-size: 14px;
    font-weight: 700;
  }
  .proposal {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin: 12px 0 4px;
    padding: 12px 14px;
    border-radius: 16px;
    background: var(--acc-soft);
    color: var(--acc-ink);
  }
  .proposal p {
    margin: 0;
    font-size: 14px;
  }
  .field {
    display: flex;
    flex-direction: column;
    gap: 6px;
    font-size: 14px;
    color: var(--ink2);
  }
  input {
    font: inherit;
    font-size: 22px;
    font-weight: 750;
    color: var(--ink);
    background: var(--bg);
    border: 1.5px solid var(--line2);
    border-radius: 14px;
    min-height: 56px;
    padding: 8px 14px;
  }
  input:focus {
    outline: 0;
    border-color: var(--acc-ink);
  }
  input[aria-invalid="true"] {
    border-color: var(--err);
  }
  .pair {
    display: flex;
    gap: 10px;
  }
  .pair .pill {
    flex: 1;
  }
  .error {
    margin: 0;
    color: var(--err);
    font-size: 14px;
  }
</style>
