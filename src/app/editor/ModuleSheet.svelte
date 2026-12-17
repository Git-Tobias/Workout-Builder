<script lang="ts">
import type { Format, Module, Transition } from '../../core/timer/model';
import { FORMAT_KINDS, type FormatKind, ROLES, withFormat } from '../../core/workout/edit';
import { ED, FORMAT_KIND_LABEL } from '../../i18n/de';
import Segmented from '../ui/Segmented.svelte';
import Sheet from '../ui/Sheet.svelte';
import Stepper from '../ui/Stepper.svelte';
import Switch from '../ui/Switch.svelte';

// Einstellungen eines Moduls (Doku 15 „Die Felder richten sich nach dem Timer“): Rolle, Timer, Schema, Titel, Übergang.
interface Props {
  module: Module;
  /** „AMRAP in der Restzeit“ nur direkt nach For Time mit Cap (E-102). */
  canShareCap: boolean;
  isFirst: boolean;
  isLast: boolean;
  onchange: (m: Module) => void;
  onmove: (by: -1 | 1) => void;
  onremove: () => void;
  onclose: () => void;
}
let { module: m, canShareCap, isFirst, isLast, onchange, onmove, onremove, onclose }: Props = $props();

const kinds = $derived(FORMAT_KINDS.filter((k) => k !== 'amrapUntilCap' || canShareCap || m.format.kind === k));
const f = $derived(m.format);

/** Etablierte Schemas (Doku 15); die Auswahl zeigt nur, was zum Format passt. */
const PRESETS: readonly string[] = [
  '21-15-9',
  '15-12-9',
  '12-9-6',
  '9-6-3',
  '27-21-15-9',
  '30-20-10',
  '50-40-30-20-10',
  '5-4-3-2-1',
  '1-2-3-4-5-4-3-2-1',
];
const LADDER = Array.from({ length: 10 }, (_, i) => i + 1).join('-');
const presets = $derived(f.kind === 'everyX' || f.kind === 'amrap' ? [LADDER, ...PRESETS.slice(0, 4)] : PRESETS);
const schemaAllowed = $derived(f.kind === 'forTime' || f.kind === 'amrap' || f.kind === 'everyX');

// svelte-ignore state_referenced_locally
let schemaText = $state(m.schema?.join('-') ?? '');
let schemaError = $state(false);

function setFormat(next: Format) {
  onchange({ ...m, format: next });
}

function applySchema(text: string) {
  schemaText = text;
  const t = text.trim();
  if (!t) {
    schemaError = false;
    const { schema: _, ...rest } = m;
    onchange(rest);
    return;
  }
  const parts = t.split(/\s*[-–,\s]\s*/).map(Number);
  const ok = parts.length <= 50 && parts.every((n) => Number.isInteger(n) && n > 0 && n <= 10000);
  schemaError = !ok;
  if (ok) onchange({ ...m, schema: parts });
}

function setTransition(kind: Transition['kind']) {
  onchange({ ...m, transition: kind === 'direct' ? { kind } : { kind, sec: m.transition.kind === 'direct' ? 60 : m.transition.sec } });
}
</script>

<Sheet title={ED.moduleTitle} {onclose}>
  <div class="group" role="group" aria-label={ED.role}>
    <span class="label">{ED.role}</span>
    <div class="chips">
      {#each ROLES as r (r)}
        <button class="chip" aria-pressed={m.role === r} onclick={() => onchange({ ...m, role: r })}>{r}</button>
      {/each}
    </div>
  </div>

  <div class="group" role="group" aria-label={ED.format}>
    <span class="label">{ED.format}</span>
    <div class="chips">
      {#each kinds as k (k)}
        <button class="chip" aria-pressed={f.kind === k} onclick={() => f.kind !== k && onchange(withFormat(m, k as FormatKind))}>{FORMAT_KIND_LABEL[k]}</button>
      {/each}
    </div>
  </div>

  {#if f.kind === 'forTime'}
    {#if m.schema?.length}
      <p class="info">{ED.rounds}: {m.schema.length} · {ED.roundsFromSchema}</p>
    {:else}
      <Stepper label={ED.rounds} value={f.rounds} step={1} min={1} max={100} onchange={(rounds) => setFormat({ ...f, rounds })} />
    {/if}
    <Switch
      label={ED.cap}
      checked={f.capSec !== undefined}
      onchange={(on) => {
        const { capSec: _, ...rest } = f;
        setFormat(on ? { ...rest, capSec: 15 * 60 } : rest);
      }}
    />
    {#if f.capSec !== undefined}
      <Stepper label={ED.capMin} value={f.capSec / 60} step={1} min={1} max={120} onchange={(v) => setFormat({ ...f, capSec: v * 60 })} />
    {/if}
  {:else if f.kind === 'amrap' || f.kind === 'rest'}
    <Stepper label={ED.duration} value={f.durationSec / 60} step={0.5} min={0.5} max={120} onchange={(v) => setFormat({ ...f, durationSec: Math.round(v * 60) })} />
  {:else if f.kind === 'everyX'}
    <Stepper label={ED.every} value={f.intervalSec} step={15} min={15} max={600} onchange={(intervalSec) => setFormat({ ...f, intervalSec })} />
    <Stepper label={ED.rounds} value={f.rounds} step={1} min={1} max={100} onchange={(rounds) => setFormat({ ...f, rounds })} />
  {:else if f.kind === 'intervals'}
    <Stepper label={ED.work} value={f.workSec} step={5} min={5} max={600} onchange={(workSec) => setFormat({ ...f, workSec })} />
    <Stepper label={ED.rest} value={f.restSec} step={5} min={0} max={600} onchange={(restSec) => setFormat({ ...f, restSec })} />
    <Stepper label={ED.rounds} value={f.rounds} step={1} min={1} max={100} onchange={(rounds) => setFormat({ ...f, rounds })} />
    <Switch label={ED.skipLastRest} checked={f.skipLastRest} onchange={(skipLastRest) => setFormat({ ...f, skipLastRest })} />
  {/if}

  {#if schemaAllowed}
    <label class="field">
      <span>{ED.schema}<small>{ED.schemaHint}</small></span>
      <input
        inputmode="numeric"
        autocomplete="off"
        placeholder={ED.schemaNone}
        value={schemaText}
        aria-invalid={schemaError}
        oninput={(e) => applySchema(e.currentTarget.value)}
      />
    </label>
    {#if schemaError}<p class="error" role="alert">{ED.schemaInvalid}</p>{/if}
    <div class="chips" role="group" aria-label={ED.schema}>
      {#each presets as p (p)}
        <button class="chip" aria-pressed={schemaText === p} onclick={() => applySchema(p)}>{p === LADDER ? '1 bis 10' : p}</button>
      {/each}
    </div>
  {/if}

  <label class="field">
    <span>{ED.ownTitle}<small>{ED.ownTitleHint}</small></span>
    <input autocomplete="off" maxlength="60" value={m.title} oninput={(e) => onchange({ ...m, title: e.currentTarget.value })} />
  </label>

  {#if !isLast}
    <div class="line">
      <span class="label">{ED.transition}</span>
      <Segmented
        label={ED.transition}
        options={(['direct', 'rest', 'countdown'] as const).map((k) => ({ value: k, label: ED.transitionKinds[k] }))}
        value={m.transition.kind}
        onchange={setTransition}
      />
    </div>
    {#if m.transition.kind !== 'direct'}
      {@const t = m.transition}
      <Stepper label={ED.transitionSec} value={t.sec} step={5} min={5} max={600} onchange={(sec) => onchange({ ...m, transition: { ...t, sec } })} />
    {/if}
  {/if}

  <div class="actions">
    <button class="pill outline" disabled={isFirst} onclick={() => onmove(-1)} aria-label={ED.up}>↑</button>
    <button class="pill outline" disabled={isLast} onclick={() => onmove(1)} aria-label={ED.down}>↓</button>
    <button class="pill outline danger" onclick={onremove}>{ED.removeModule}</button>
  </div>
  <button class="pill solid" onclick={onclose}>{ED.done}</button>
</Sheet>

<style>
  .group {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .label {
    font-size: 14px;
    font-weight: 650;
    color: var(--ink2);
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 16px 8px;
    padding: 4px 0;
  }
  .info {
    margin: 0;
    min-height: 48px;
    display: flex;
    align-items: center;
    font-size: 16px;
  }
  .field {
    display: flex;
    flex-direction: column;
    gap: 6px;
    font-size: 14px;
    color: var(--ink2);
  }
  .field > span {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  small {
    font-size: 12px;
  }
  input {
    font: inherit;
    font-size: 18px;
    font-weight: 700;
    color: var(--ink);
    background: var(--bg);
    border: 1.5px solid var(--line2);
    border-radius: 14px;
    min-height: 48px;
    padding: 8px 14px;
  }
  input:focus {
    outline: 0;
    border-color: var(--acc-ink);
  }
  input[aria-invalid="true"] {
    border-color: var(--err);
  }
  .line {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    min-height: 56px;
  }
  .line :global(.seg) {
    flex: 0 1 260px;
  }
  .actions {
    display: flex;
    gap: 8px;
  }
  .actions .pill {
    min-width: 56px;
    padding: 0 16px;
  }
  .actions .danger {
    flex: 1;
    color: var(--err);
  }
  .pill:disabled {
    opacity: 0.35;
  }
  .error {
    margin: 0;
    color: var(--err);
    font-size: 14px;
  }
</style>
