<script lang="ts">
import { todayIso } from '../adapters/clock';
import type { Exercise } from '../core/library/exercise';
import { parseDecimal, startWeights } from '../core/rules/nuzzo';
import { RANGES, type Range } from '../core/rules/ranges';
import { tempoFor } from '../core/rules/tempo';
import { EX, GEAR, kg, num, RANGE_LABEL, rangeReps, TEMPO_UNIT, W } from '../i18n/de';
import { library } from './library.svelte';
import InputSheet from './ui/InputSheet.svelte';
import Stepper from './ui/Stepper.svelte';

// Arbeitsgewichte direkt im Steckbrief einstellen (E-075), mit 1RM und einmaligen Startwerten (E-073).
interface Props {
  exercise: Exercise;
  /** Rundet auf ein am aktiven Ort vorhandenes Gewicht (M2.3b); fehlt ohne Ort oder Gerät. */
  round?: ((kg: number) => number | undefined) | undefined;
}
let { exercise: e, round }: Props = $props();

type Editing = { kind: 'range'; range: Range; text: string; tempo: number } | { kind: 'oneRm'; text: string };
let editing = $state<Editing | undefined>();
let error = $state('');

const unit = $derived(TEMPO_UNIT[e.measures[0] ?? 'reps']);
const proposal = $derived(e.oneRm && !e.weights ? startWeights(e.oneRm.kg) : undefined);

function open(range: Range) {
  const w = e.weights?.[range];
  editing = { kind: 'range', range, text: w === undefined ? '' : num(w), tempo: tempoFor(e.tempo, e.tempoByRange, range) };
}

function openOneRm() {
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

const check = (t: string) => (readKg(t) === undefined ? { ok: false as const, error: W.invalid } : { ok: true as const });

async function apply(text: string) {
  const v = readKg(text);
  if (!editing || v === undefined) return;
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
    {@const atPlace = w === undefined ? undefined : round?.(w)}
    <button class="row" onclick={() => open(r)} aria-label="{RANGE_LABEL[r]} {w === undefined ? W.empty : kg(w)}">
      <span class="name"><b>{RANGE_LABEL[r]}</b><small>{rangeReps(r)}</small></span>
      <span class="kg"
        >{w === undefined ? W.empty : kg(w)}{#if atPlace !== undefined && atPlace !== w}<small>{GEAR.rounded(kg(atPlace))}</small>{/if}</span
      >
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
  <InputSheet
    title={editing.kind === 'oneRm' ? W.oneRm : `${RANGE_LABEL[editing.range]} · ${rangeReps(editing.range)}`}
    label={editing.kind === 'oneRm' ? W.oneRm : W.weight}
    hint={editing.kind === 'oneRm' ? W.oneRmHint : W.weightHint}
    value={editing.text}
    numeric
    read={check}
    onsave={apply}
    onclose={() => (editing = undefined)}
  >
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
  </InputSheet>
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
    padding: 0;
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
    display: flex;
    flex-direction: column;
    align-items: flex-end;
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
  .error {
    margin: 0;
    color: var(--err);
    font-size: 14px;
  }
</style>
