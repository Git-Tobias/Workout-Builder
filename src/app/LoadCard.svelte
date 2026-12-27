<script lang="ts">
import { todayIso } from '../adapters/clock';
import { EXTRA_TYPES, type ExtraType, extraKind } from '../core/equipment/extra';
import { readKg } from '../core/equipment/loads';
import {
  countsReps,
  type Exercise,
  extrasOf,
  hasRanges,
  isOld,
  isUnilateral,
  loadKindOf,
  MAX_REPS_LIMIT,
  maxRepsFrom,
  oneRmFrom,
  oneRmOf,
  type TempoMeasure,
  takesMaxReps,
  tempoMeasuresOf,
} from '../core/library/exercise';
import { parseDecimal, startWeights } from '../core/rules/nuzzo';
import { fromPace, paceStepper, paceUnitOf, toPace } from '../core/rules/pace';
import { RANGES, type Range } from '../core/rules/ranges';
import { tempoAt, withTempo } from '../core/rules/tempo';
import { bodyKg, loadOfExtra, startTotals, totalOf } from '../core/workout/body';
import { BWT, EX, EXTRA_LABEL, failure, kg, kgLabel, LT, MEASURE_LABEL, num, PACE, RANGE_LABEL, rangeReps, shortDate, W } from '../i18n/de';
import { equipment } from './equipment.svelte';
import WeightHelp from './help/WeightHelp.svelte';
import { library } from './library.svelte';
import { currentDay } from './today.svelte';
import InputSheet from './ui/InputSheet.svelte';
import Segmented from './ui/Segmented.svelte';
import Sheet from './ui/Sheet.svelte';
import Stepper from './ui/Stepper.svelte';

// Karte „Last und Tempo“ im Steckbrief (E-159): das Gerät entscheidet. Gewicht → Tabelle mit Arbeitsgewichten (E-075),
// Körpergewicht → Zusatz und mit Zusatz dieselbe Tabelle mit Gesamtlast (E-157, E-158), sonst ein Tempo je Messart.
// Ohne Ausnahme für einzelne Übungen (E-174).
interface Props {
  exercise: Exercise;
}
let { exercise: e }: Props = $props();

const kind = $derived(loadKindOf(e));
const extras = $derived(extrasOf(e));
const measures = $derived(tempoMeasuresOf(e));
const table = $derived(hasRanges(e));
/** Wdh-Bereiche und 1RM nur, wenn die Übung Wdh zählt (nicht bei Run, Farmer Carry, Plank; E-174). */
const reps = $derived(countsReps(e));
/** Leere Zeile: bei Körpergewicht ist BW der Standard (E-174). */
const empty = $derived(kind === 'weights' ? W.empty : LT.bw);
const bodyweight = $derived(equipment.bodyweight?.kg);
/** Bei Körpergewicht zählt das 1RM als Gesamtlast (E-175). */
const oneRm = $derived(oneRmOf(e));
const old = $derived(!!oneRm && isOld(oneRm.date, currentDay.iso));
/** Max-Wdh nur mit Körpergewicht (E-267). */
const maxReps = $derived(takesMaxReps(e) ? e.maxReps : undefined);
const oldMax = $derived(!!maxReps && isOld(maxReps.date, currentDay.iso));
/** Einmaliger Vorschlag aus dem 1RM (E-073, E-175), solange kein Bereich eine Last hat. */
const proposal = $derived.by((): Partial<Record<Range, number>> | undefined => {
  if (!oneRm || (kind === 'weights' ? e.weights : e.bwTotals)) return undefined;
  if (kind === 'weights') return startWeights(oneRm.kg);
  return bodyweight === undefined ? undefined : startTotals(e, oneRm.kg, bodyweight);
});

let error = $state('');

/** Jede Änderung rechnet mit dem gespeicherten Stand, damit schnelle Tipps sich nicht überschreiben (B-060). */
async function store(change: (x: Exercise) => Exercise): Promise<boolean> {
  try {
    error = '';
    await library.update(e.id, change);
    return true;
  } catch (err) {
    error = failure(EX.saveError, err);
    return false;
  }
}

function toggle(t: ExtraType) {
  void store((x) => {
    const now = x.extras ?? [];
    const list = EXTRA_TYPES.filter((y) => (y === t ? !now.includes(t) : now.includes(y)));
    const { extras: _, ...rest } = x;
    return list.length ? { ...rest, extras: list } : rest;
  });
}

function setPct(v: number) {
  void store((x) => {
    const { bodyPct: _, ...rest } = x;
    return v === 100 ? rest : { ...rest, bodyPct: v };
  });
}

/** Zusatz von heute zu einer Gesamtlast (E-158): Gesamtlast − Körpergewicht × Anteil. */
const extraToday = (total: number, bw: number) => Math.round((total - bodyKg(e, bw)) * 10) / 10;
const todayLabel = (total: number | undefined) =>
  kind === 'weights' || total === undefined || bodyweight === undefined ? undefined : kgLabel(loadOfExtra(extraToday(total, bodyweight)));
/** Vier Werte wie Heavy bis Volume; „BW − 10 kg“ bricht nicht in sich um. */
const proposalText = (p: Partial<Record<Range, number>>) =>
  kind === 'weights'
    ? `${RANGES.map((r) => num(p[r] ?? 0)).join(' · ')} kg`
    : RANGES.map((r) => (todayLabel(p[r]) ?? LT.bw).replaceAll(' ', '\u00a0')).join(' · ');
const lastOf = (r: Range) => (kind === 'weights' ? e.weights?.[r] : e.bwTotals?.[r]);

type Mode = 'bw' | 'added' | 'assist';
type Tempos = Partial<Record<TempoMeasure, number>>;
type Editing =
  | { kind: 'range'; range: Range; text: string; mode: Mode; kg: number; tempos: Tempos }
  | { kind: 'tempo'; tempos: Tempos }
  | { kind: 'oneRm'; text: string }
  | { kind: 'bwOneRm'; mode: Mode; kg: number }
  | { kind: 'maxReps'; text: string };
let editing = $state<Editing | undefined>();

const temposAt = (r?: Range): Tempos => Object.fromEntries(measures.map((m) => [m, tempoAt(e, m, r)]));

/** Eingabe relativ zum heutigen Körpergewicht; ohne Gesamtlast nur BW. */
function bodyInput(total: number | undefined): { mode: Mode; kg: number } {
  const v = total === undefined || bodyweight === undefined ? 0 : extraToday(total, bodyweight);
  return { mode: v === 0 ? 'bw' : v > 0 ? 'added' : 'assist', kg: v ? Math.abs(v) : 10 };
}

function openRange(r: Range) {
  const w = e.weights?.[r];
  editing = { kind: 'range', range: r, text: w === undefined ? '' : num(w), ...bodyInput(e.bwTotals?.[r]), tempos: temposAt(r) };
}

function openOneRm() {
  if (kind === 'weights') editing = { kind: 'oneRm', text: oneRm ? num(oneRm.kg) : '' };
  else editing = { kind: 'bwOneRm', ...bodyInput(oneRm?.kg) };
}

const modes = $derived.by(() => {
  const now = editing && 'mode' in editing ? editing.mode : undefined;
  const ok = (m: Mode) => m === 'bw' || m === now || extras.some((t) => extraKind(t) === m);
  return (['bw', 'added', 'assist'] as const).filter(ok).map((m) => ({ value: m, label: BWT.modes[m] }));
});
const signed = (ed: { mode: Mode; kg: number }) => (ed.mode === 'bw' ? 0 : ed.mode === 'added' ? ed.kg : -ed.kg);
/** Vorschau im Blatt: Gesamtlast aus heutigem Körpergewicht und gewähltem Zusatz. */
const preview = $derived(editing && 'mode' in editing && kind !== 'weights' ? totalOf(e, signed(editing), bodyweight) : undefined);

function setTempos(x: Exercise, tempos: Tempos, range?: Range): Exercise {
  let next = x;
  for (const m of measures) {
    const v = tempos[m];
    if (v !== undefined && v !== tempoAt(x, m, range)) next = withTempo(next, m, range, v);
  }
  return next;
}

/** Leeres Feld entfernt den Wert (null). */
const readValue = (text: string) => (text.trim() ? readKg(text) : null);
const check = (t: string) => (readValue(t) === undefined ? { ok: false as const, error: W.invalid } : { ok: true as const });

function putRange(x: Exercise, key: 'weights' | 'bwTotals', range: Range, v: number | null): Exercise {
  const all: Partial<Record<Range, number>> = { ...x[key] };
  if (v === null) delete all[range];
  else all[range] = v;
  const { [key]: _, ...rest } = x;
  return Object.keys(all).length ? { ...rest, [key]: all } : rest;
}

async function applyWeight(text: string) {
  const v = readValue(text);
  const ed = editing;
  if (!ed || v === undefined) return;
  if (ed.kind === 'oneRm') {
    const ok = await store((x) => {
      const { oneRm: before, ...rest } = x;
      return v === null ? rest : { ...rest, oneRm: oneRmFrom(before, v, todayIso()) };
    });
    if (ok) editing = undefined;
    return;
  }
  if (ed.kind !== 'range') return;
  if (await store((x) => setTempos(putRange(x, 'weights', ed.range, v), ed.tempos, ed.range))) editing = undefined;
}

async function applyBody() {
  const ed = editing;
  if (ed?.kind !== 'range') return;
  // Ohne Körpergewicht bleibt die Gesamtlast, wie sie ist; nur das Tempo ändert sich.
  const total = bodyweight === undefined ? undefined : preview;
  if (bodyweight !== undefined && total === undefined) {
    error = BWT.invalid;
    return;
  }
  // „Nur BW“ ist der Standard und trägt nichts ein, damit es bei anderem Körpergewicht so bleibt (B-089).
  const value = ed.mode === 'bw' ? null : total;
  // Erst das Tempo, dann die Last: Ein unberührtes Tempo bleibt Vorschlag und folgt der neuen Last (E-174).
  const ok = await store((x) => {
    const next = setTempos(x, ed.tempos, ed.range);
    return bodyweight === undefined || value === undefined ? next : putRange(next, 'bwTotals', ed.range, value);
  });
  if (ok) editing = undefined;
}

/** 1RM als Gesamtlast (E-175); null entfernt es. */
async function applyBodyOneRm(v: number | null) {
  const ok = await store((x) => {
    const { bwOneRm: before, ...rest } = x;
    return v === null ? rest : { ...rest, bwOneRm: oneRmFrom(before, v, todayIso()) };
  });
  if (ok) editing = undefined;
}

/** Ganze Zahl; leer entfernt den Wert (null). */
function readReps(text: string): number | null | undefined {
  if (!text.trim()) return null;
  const n = parseDecimal(text);
  return n !== undefined && Number.isInteger(n) && n >= 1 && n <= MAX_REPS_LIMIT ? n : undefined;
}
const checkReps = (t: string) => (readReps(t) === undefined ? { ok: false as const, error: W.maxRepsInvalid } : { ok: true as const });

async function applyMaxReps(text: string) {
  const n = readReps(text);
  if (n === undefined) return;
  const ok = await store((x) => {
    const { maxReps: before, ...rest } = x;
    return n === null ? rest : { ...rest, maxReps: maxRepsFrom(before, n, todayIso()) };
  });
  if (ok) editing = undefined;
}

async function applyTempo() {
  const ed = editing;
  if (ed?.kind !== 'tempo') return;
  if (await store((x) => setTempos(x, ed.tempos))) editing = undefined;
}

async function takeProposal() {
  const p = proposal;
  if (p) await store((x) => ({ ...x, [kind === 'weights' ? 'weights' : 'bwTotals']: p }));
}

/** Einheit je Messart aus dem gewählten Tempo: min/km, cal/min … (E-159, E-160, E-169). */
const unitOf = (m: TempoMeasure) => paceUnitOf(e, m);
const shown = (m: TempoMeasure, per10: number) => PACE.value(unitOf(m), toPace(unitOf(m), per10));
const spoken = (m: TempoMeasure, per10: number) => PACE.text(unitOf(m), m, per10);
const sheetTitle = (r: Range) => (reps ? `${RANGE_LABEL[r]} · ${rangeReps(r)}` : RANGE_LABEL[r]);
</script>

{#snippet tempoSteppers(tempos: Tempos, set: (t: Tempos) => void)}
  {#each measures as m (m)}
    {const u = $derived(unitOf(m))}
    <Stepper
      label={measures.length > 1 ? LT.tempoOf(MEASURE_LABEL[m]) : W.tempo}
      unit={PACE.unit(u, m)}
      value={toPace(u, tempos[m] ?? tempoAt(e, m))}
      {...paceStepper(u, m)}
      format={(v) => PACE.value(u, v)}
      onchange={(v) => set({ ...tempos, [m]: fromPace(u, v) })}
    />
  {/each}
{/snippet}

{#snippet bodyFields(ed: { mode: Mode; kg: number }, set: (v: { mode?: Mode; kg?: number }) => void)}
  {#if bodyweight === undefined}
    <p class="preview">{BWT.noBodyweight}</p>
  {:else}
    <Segmented label={BWT.mode} options={modes} value={ed.mode} onchange={(mode) => set({ mode })} />
    {#if ed.mode !== 'bw'}
      <Stepper label={BWT.kg} unit={BWT.kgUnit} value={ed.kg} step={2.5} min={2.5} max={200} onchange={(v) => set({ kg: v })} />
    {/if}
    <p class="preview">{preview === undefined ? BWT.invalid : BWT.preview(kg(preview))}</p>
  {/if}
{/snippet}

{#if kind === 'body' || table || measures.length}
  <section class="card">
    <div class="titled">
      <h2>{kind === 'none' ? LT.tempoTitle : measures.length ? LT.title : LT.loadTitle}</h2>
      {#if kind === 'body' || table}<WeightHelp body={kind === 'body'} {table} {reps} />{/if}
    </div>

    {#if kind === 'body'}
      <span class="label">{BWT.title}</span>
      <div class="chips" role="group" aria-label={BWT.title}>
        {#each EXTRA_TYPES as t (t)}
          <button class="chip" aria-pressed={extras.includes(t)} onclick={() => toggle(t)}>{EXTRA_LABEL[t]}</button>
        {/each}
      </div>
      {#if table}
        <Stepper label={BWT.share} unit={BWT.shareUnit} value={e.bodyPct ?? 100} step={5} min={5} max={100} onchange={setPct} />
      {/if}
    {/if}

    {#if table}
      <div class="row head">
        <span>{LT.range}</span>
        <span class="num">{kind === 'weights' ? LT.weight : LT.load}</span>
        {#each measures as m (m)}<span class="num">{PACE.unit(unitOf(m), m)}</span>{/each}
      </div>
      {#each RANGES as r (r)}
        {const last = $derived(lastOf(r))}
        {const today = $derived(todayLabel(last))}
        <button class="row" onclick={() => openRange(r)}>
          <span class="name"><b>{RANGE_LABEL[r]}</b>{#if reps}<small>{rangeReps(r)}</small>{/if}</span>
          <span class="kg">{last === undefined ? empty : kg(last)}{#if today}<small>{today}</small>{/if}</span>
          <!-- Die Einheit steht oben in der Spalte; Vorleser hören sie hier. -->
          {#each measures as m (m)}<span class="tempo"><span aria-hidden="true">{shown(m, tempoAt(e, m, r))}</span><span class="sr">{spoken(m, tempoAt(e, m, r))}</span></span>{/each}
        </button>
      {/each}
      {#if proposal}
        <div class="proposal">
          <p><b>{W.startTitle}</b><br />{proposalText(proposal)}</p>
          <small>{W.startHint}</small>
          <button class="pill solid" onclick={takeProposal}>{W.apply}</button>
        </div>
      {/if}
      {#if reps || oneRm}
        {const today = $derived(todayLabel(oneRm?.kg))}
        <button class="row onerm" onclick={openOneRm}>
          <span class="name"><b>{W.oneRm}</b><small>{oneRm ? shortDate(oneRm.date) : W.oneRmNone}{#if old}{` · ${W.oneRmOld}`}{/if}</small></span>
          <span class="kg">{oneRm ? kg(oneRm.kg) : W.empty}{#if today}<small>{today}</small>{/if}</span>
        </button>
      {/if}
      {#if kind === 'body' && bodyweight === undefined}
        <p class="hint">{BWT.noBodyweight}</p>
      {/if}
    {:else}
      {#each measures as m, i (m)}
        <button class="row single" onclick={() => (editing = { kind: 'tempo', tempos: temposAt() })}>
          <span class="name"><b>{MEASURE_LABEL[m]}</b>{#if i === 0 && measures.length > 1}<small>{LT.standard}</small>{/if}</span>
          <span class="kg">{shown(m, tempoAt(e, m))}<small>{PACE.unit(unitOf(m), m)}</small></span>
        </button>
      {/each}
    {/if}
    {#if takesMaxReps(e)}
      <button class="row onerm" onclick={() => (editing = { kind: 'maxReps', text: maxReps ? String(maxReps.reps) : '' })}>
        <span class="name"><b>{W.maxReps}</b><small>{maxReps ? shortDate(maxReps.date) : W.oneRmNone}{#if oldMax}{` · ${W.oneRmOld}`}{/if}</small></span>
        <span class="kg">{maxReps ? W.reps(maxReps.reps) : W.empty}</span>
      </button>
    {/if}
    {#if error && !editing}<p class="error" role="alert">{error}</p>{/if}
  </section>
{/if}

{#if editing?.kind === 'oneRm'}
  <InputSheet title={W.oneRm} label={W.oneRm} hint={W.oneRmHint} value={editing.text} numeric read={check} onsave={applyWeight} onclose={() => (editing = undefined)}>
    {#if old}<p class="hint">{W.oneRmConfirm}</p>{/if}
    {#if error}<p class="error" role="alert">{error}</p>{/if}
  </InputSheet>
{:else if editing?.kind === 'maxReps'}
  <InputSheet title={W.maxReps} label={W.maxReps} hint={W.maxRepsHint(isUnilateral(e))} value={editing.text} numeric read={checkReps} onsave={applyMaxReps} onclose={() => (editing = undefined)}>
    {#if oldMax}<p class="hint">{W.oneRmConfirm}</p>{/if}
    {#if error}<p class="error" role="alert">{error}</p>{/if}
  </InputSheet>
{:else if editing?.kind === 'range' && kind === 'weights'}
  {const ed = $derived(editing)}
  <InputSheet title={sheetTitle(ed.range)} label={W.weight} hint={W.weightHint} value={ed.text} numeric read={check} onsave={applyWeight} onclose={() => (editing = undefined)}>
    {@render tempoSteppers(ed.tempos, (tempos) => (editing = { ...ed, tempos }))}
    <!-- Speicherfehler stehen im offenen Blatt, sonst bliebe „Übernehmen“ ohne sichtbare Wirkung (B-065, P-19). -->
    {#if error}<p class="error" role="alert">{error}</p>{/if}
  </InputSheet>
{:else if editing?.kind === 'range'}
  {const ed = $derived(editing)}
  <Sheet title={sheetTitle(ed.range)} onclose={() => (editing = undefined)}>
    {@render bodyFields(ed, (v) => (editing = { ...ed, ...v }))}
    {@render tempoSteppers(ed.tempos, (tempos) => (editing = { ...ed, tempos }))}
    {#if error}<p class="error" role="alert">{error}</p>{/if}
    <div class="actions">
      <button class="pill solid" onclick={applyBody}>{W.apply}</button>
    </div>
  </Sheet>
{:else if editing?.kind === 'bwOneRm'}
  {const ed = $derived(editing)}
  <Sheet title={W.oneRm} onclose={() => (editing = undefined)}>
    {@render bodyFields(ed, (v) => (editing = { ...ed, ...v }))}
    {#if old && bodyweight !== undefined}<p class="hint">{W.oneRmConfirm}</p>{/if}
    {#if error}<p class="error" role="alert">{error}</p>{/if}
    <div class="actions">
      {#if oneRm}<button class="pill outline" onclick={() => applyBodyOneRm(null)}>{W.remove}</button>{/if}
      {#if bodyweight !== undefined}
        <button class="pill solid" disabled={preview === undefined} onclick={() => preview !== undefined && applyBodyOneRm(preview)}>{W.apply}</button>
      {/if}
    </div>
  </Sheet>
{:else if editing?.kind === 'tempo'}
  {const ed = $derived(editing)}
  <Sheet title={LT.tempoTitle} onclose={() => (editing = undefined)}>
    {@render tempoSteppers(ed.tempos, (tempos) => (editing = { ...ed, tempos }))}
    {#if error}<p class="error" role="alert">{error}</p>{/if}
    <div class="actions"><button class="pill solid" onclick={applyTempo}>{W.apply}</button></div>
  </Sheet>
{/if}

<style>
  .card {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  h2 {
    margin: 0;
    font-size: 18px;
    font-weight: 750;
  }
  .hint {
    margin: 0;
    font-size: 13px;
    color: var(--ink2);
  }
  .label {
    margin-top: 4px;
    font-size: 13px;
    font-weight: 700;
    color: var(--ink2);
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 16px 8px;
    padding: 8px 0;
  }
  .row {
    display: grid;
    grid-template-columns: 1fr auto;
    grid-auto-columns: 64px;
    grid-auto-flow: column;
    align-items: center;
    gap: 8px;
    min-height: 56px;
    padding: 0;
    border-bottom: 1px solid var(--line);
    text-align: left;
  }
  .row.head {
    min-height: 0;
    padding: 8px 0 6px;
    font-size: 12px;
    color: var(--ink2);
  }
  .row.onerm,
  .row.single {
    grid-template-columns: 1fr auto;
  }
  .row.onerm:not(:has(+ .row)),
  .row:last-child {
    border-bottom: 0;
  }
  .num {
    text-align: right;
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
    font-size: 16px;
    font-weight: 700;
  }
  .proposal {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin: 12px 0 4px;
    padding: 12px 14px;
    border-radius: var(--r-inner);
    background: var(--acc-soft);
    color: var(--acc-ink);
  }
  .proposal p {
    margin: 0;
    font-size: 14px;
  }
  .preview {
    margin: 0;
    font-size: 14px;
    color: var(--ink2);
  }
  .actions {
    display: grid;
    grid-auto-flow: column;
    grid-auto-columns: 1fr;
    gap: 10px;
  }
</style>
