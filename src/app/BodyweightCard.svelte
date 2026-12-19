<script lang="ts">
import { EXTRA_TYPES, type ExtraType, extraKind } from '../core/equipment/extra';
import type { Exercise } from '../core/library/exercise';
import { RANGES, type Range } from '../core/rules/ranges';
import type { Load } from '../core/timer/model';
import { bodyKg, totalOf } from '../core/workout/body';
import { BWT, EX, GEAR_LABEL, kg, kgLabel, RANGE_LABEL, rangeReps, W } from '../i18n/de';
import { equipment } from './equipment.svelte';
import { library } from './library.svelte';
import Segmented from './ui/Segmented.svelte';
import Sheet from './ui/Sheet.svelte';
import Stepper from './ui/Stepper.svelte';

// Steckbrief einer Körpergewichtsübung (E-157, E-158): passender Zusatz, Körperanteil und Arbeitsgewichte als Gesamtlast,
// darunter der Zusatz mit dem heutigen Körpergewicht.
interface Props {
  exercise: Exercise;
}
let { exercise: e }: Props = $props();

let error = $state('');
const extras = $derived(e.extras ?? []);
const pct = $derived(e.bodyPct ?? 100);
const bodyweight = $derived(equipment.bodyweight?.kg);

/** Jede Änderung rechnet mit dem gespeicherten Stand, damit schnelle Tipps sich nicht überschreiben (B-060). */
async function store(change: (x: Exercise) => Exercise): Promise<boolean> {
  try {
    error = '';
    await library.update(e.id, change);
    return true;
  } catch (err) {
    error = `${EX.saveError} ${String(err)}`;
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

/** Zusatz als Last, damit Steckbrief, Editor und Timer dieselbe Schreibweise zeigen („BW + 20 kg“). */
const asLoad = (v: number): Load => (v === 0 ? { kind: 'bodyweight' } : { kind: v > 0 ? 'added' : 'assist', kg: Math.abs(v) });
/** Zusatz von heute zu einer Gesamtlast (E-158): Gesamtlast − Körpergewicht × Anteil. */
const extraToday = (total: number, bw: number) => Math.round((total - bodyKg(e, bw)) * 10) / 10;

type Mode = 'bw' | 'added' | 'assist';
let editing = $state<{ range: Range; mode: Mode; kg: number } | undefined>();
const modes = $derived.by(() => {
  const now = editing?.mode;
  const ok = (m: Mode) => m === 'bw' || m === now || extras.some((t) => extraKind(t) === m);
  return (['bw', 'added', 'assist'] as const).filter(ok).map((m) => ({ value: m, label: BWT.modes[m] }));
});
const signed = (ed: { mode: Mode; kg: number }) => (ed.mode === 'bw' ? 0 : ed.mode === 'added' ? ed.kg : -ed.kg);
/** Vorschau im Blatt: Gesamtlast aus heutigem Körpergewicht und gewähltem Zusatz. */
const preview = $derived(editing ? totalOf(e, signed(editing), bodyweight) : undefined);

function open(r: Range, bw: number) {
  const t = e.bwTotals?.[r];
  const v = t === undefined ? 0 : extraToday(t, bw);
  editing = { range: r, mode: v === 0 ? 'bw' : v > 0 ? 'added' : 'assist', kg: v ? Math.abs(v) : 10 };
}

async function apply(remove: boolean) {
  if (!editing) return;
  const { range } = editing;
  const total = preview;
  if (!remove && total === undefined) {
    error = BWT.invalid;
    return;
  }
  const ok = await store((x) => {
    const totals = { ...x.bwTotals };
    if (remove || total === undefined) delete totals[range];
    else totals[range] = total;
    const { bwTotals: _, ...rest } = x;
    return Object.keys(totals).length ? { ...rest, bwTotals: totals } : rest;
  });
  if (ok) editing = undefined;
}
</script>

<section class="card">
  <h2>{BWT.title}</h2>
  <p class="hint">{BWT.hint}</p>
  <div class="chips" role="group" aria-label={BWT.title}>
    {#each EXTRA_TYPES as t (t)}
      <button class="chip" aria-pressed={extras.includes(t)} onclick={() => toggle(t)}>{GEAR_LABEL[t]}</button>
    {/each}
  </div>

  {#if extras.length}
    <Stepper label={BWT.share} unit={BWT.shareUnit} value={pct} step={5} min={5} max={100} onchange={setPct} />
    <div class="head">
      <h3>{BWT.weights}</h3>
      <span>{BWT.columns}</span>
    </div>
    {#each RANGES as r (r)}
      {@const t = e.bwTotals?.[r]}
      {@const today = t !== undefined && bodyweight !== undefined ? kgLabel(asLoad(extraToday(t, bodyweight))) : undefined}
      <button
        class="row"
        disabled={bodyweight === undefined}
        onclick={() => bodyweight !== undefined && open(r, bodyweight)}
        aria-label="{RANGE_LABEL[r]} {t === undefined ? W.empty : kg(t)}{today ? `, ${today}` : ''}"
      >
        <span class="name"><b>{RANGE_LABEL[r]}</b><small>{rangeReps(r)}</small></span>
        <span class="kg">{t === undefined ? W.empty : kg(t)}{#if today}<small>{today}</small>{/if}</span>
      </button>
    {/each}
    {#if bodyweight === undefined}<p class="hint">{BWT.noBodyweight}</p>{/if}
  {/if}
  {#if error && !editing}<p class="error" role="alert">{error}</p>{/if}
</section>

{#if editing}
  {@const ed = editing}
  <Sheet title="{RANGE_LABEL[ed.range]} · {rangeReps(ed.range)}" onclose={() => (editing = undefined)}>
    <Segmented label={BWT.mode} options={modes} value={ed.mode} onchange={(mode) => (editing = { ...ed, mode })} />
    {#if ed.mode !== 'bw'}
      <Stepper label={BWT.kg} unit={BWT.kgUnit} value={ed.kg} step={2.5} min={2.5} max={200} onchange={(v) => (editing = { ...ed, kg: v })} />
    {/if}
    <p class="preview">{preview === undefined ? BWT.invalid : BWT.preview(kg(preview))}</p>
    {#if error}<p class="error" role="alert">{error}</p>{/if}
    <div class="actions">
      {#if e.bwTotals?.[ed.range] !== undefined}
        <button class="pill outline danger" onclick={() => apply(true)}>{BWT.remove}</button>
      {/if}
      <button class="pill solid" onclick={() => apply(false)}>{W.apply}</button>
    </div>
  </Sheet>
{/if}

<style>
  .card {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  h2 {
    margin: 0;
    font-size: 18px;
    font-weight: 750;
  }
  h3 {
    margin: 0;
    font-size: 16px;
    font-weight: 750;
  }
  .hint {
    margin: 0;
    font-size: 13px;
    color: var(--ink2);
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 16px 8px;
    padding: 8px 0;
  }
  .head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    margin-top: 8px;
  }
  .head span {
    font-size: 13px;
    color: var(--ink2);
  }
  .row {
    display: grid;
    grid-template-columns: 1fr auto;
    align-items: center;
    gap: 12px;
    min-height: 56px;
    padding: 0;
    border-bottom: 1px solid var(--line);
    text-align: left;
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
  .row:disabled {
    opacity: 1;
    color: inherit;
  }
  .preview {
    margin: 0;
    font-size: 14px;
    color: var(--ink2);
  }
  .actions {
    display: flex;
    gap: 8px;
    justify-content: flex-end;
  }
</style>
