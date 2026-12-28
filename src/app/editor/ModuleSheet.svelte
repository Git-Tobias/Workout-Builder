<script lang="ts">
import { sameContent } from '../../core/same';
import { MIN_WORK_SEC, roundCount, splitEntries, workSteps } from '../../core/timer/dose';
import type { Format, Module } from '../../core/timer/model';
import {
  allowsSchema,
  canStepWork,
  FORMAT_KINDS,
  type FormatKind,
  isEasy,
  MAX_WORK_SEC,
  ROLES,
  withFormat,
  withSchema,
  withWorkStep,
  workLimits,
} from '../../core/workout/edit';
import { canSave } from '../../core/workout/saved-module';
import { MAX_ROUNDS, MAX_SCHEMA, MAX_TITLE } from '../../core/workout/schema';
import { ED, FORMAT_KIND_LABEL, MOD } from '../../i18n/de';
import Icon from '../ui/Icon.svelte';
import Preview from '../ui/Preview.svelte';
import { afterPress } from '../ui/press';
import Sheet from '../ui/Sheet.svelte';
import Stepper from '../ui/Stepper.svelte';
import Switch from '../ui/Switch.svelte';
import SaveModuleSheet from './SaveModuleSheet.svelte';

// Einstellungen eines Moduls (Doku 15 „Die Felder richten sich nach dem Timer“): Rolle, Timer, Schema, Titel.
interface Props {
  module: Module;
  /** „AMRAP in der Restzeit“ nur direkt nach For Time mit Cap (E-102). */
  canShareCap: boolean;
  isFirst: boolean;
  isLast: boolean;
  /** Noch Platz für ein weiteres Modul (B-110). */
  canCopy: boolean;
  onchange: (m: Module) => void;
  onmove: (by: -1 | 1) => void;
  onduplicate: () => void;
  onremove: () => void;
  onclose: () => void;
}
let { module: m, canShareCap, isFirst, isLast, canCopy, onchange, onmove, onduplicate, onremove, onclose }: Props = $props();

const kinds = $derived(FORMAT_KINDS.filter((k) => k !== 'amrapUntilCap' || canShareCap || m.format.kind === k));
const f = $derived(m.format);
/** Zeilen im Timer: „nacheinander“ zählt je Seite eine (E-128). */
const rows = $derived(splitEntries(m).length);

/** Arbeit je Runde (E-265). */
const WORK_BY = { same: 0, up: 1, down: -1 } as const;
type WorkWay = keyof typeof WORK_BY;
const WORK_WAYS = Object.keys(WORK_BY) as WorkWay[];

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
const upTo = (n: number) => Array.from({ length: n }, (_, i) => i + 1).join('-');
const LADDER = upTo(10);
/** Death By: jede Minute eine Wdh mehr, so viele Runden wie Stufen; beendet wird von Hand (E-255). */
const DEATH_BY = { schema: upTo(20), format: { kind: 'everyX', intervalSec: 60, rounds: 20 } } as const;
const presets = $derived(f.kind !== 'forTime' ? [LADDER, ...PRESETS.slice(0, 4)] : PRESETS);

// svelte-ignore state_referenced_locally
let schemaText = $state(m.schema?.join('-') ?? '');
let schemaError = $state(false);
const isDeathBy = $derived(schemaText === DEATH_BY.schema && sameContent(f, DEATH_BY.format));

function setKind(k: FormatKind) {
  if (f.kind === k) return;
  const next = withFormat(m, k);
  schemaText = next.schema?.join('-') ?? '';
  schemaError = false;
  onchange(next);
}

function setFormat(next: Format) {
  onchange({ ...m, format: next });
}

/** Leer heißt „kein Schema“, aber erst beim Verlassen: Wer nur neu tippt, soll nichts verlieren (B-108). */
function leaveSchema() {
  if (schemaText.trim() || !m.schema) return;
  onchange(withSchema(m, undefined));
}

function clearSchema() {
  schemaText = '';
  schemaError = false;
  leaveSchema();
}

function close() {
  leaveSchema();
  onclose();
}

let saving = $state(false);

function applySchema(text: string) {
  schemaText = text;
  const t = text.trim();
  if (!t) {
    schemaError = false;
    return;
  }
  const parts = t.split(/\s*[-–,\s]\s*/).map(Number);
  const ok = parts.length <= MAX_SCHEMA && parts.every((n) => Number.isInteger(n) && n > 0 && n <= 10000);
  schemaError = !ok;
  if (ok) onchange(withSchema(m, parts));
}

function applyDeathBy() {
  schemaText = DEATH_BY.schema;
  schemaError = false;
  onchange(withSchema({ ...m, format: DEATH_BY.format }, DEATH_BY.schema.split('-').map(Number)));
}
</script>

<Sheet title={ED.moduleTitle} onclose={close}>
  {#if f.kind !== 'rest'}
  <div class="group" role="group" aria-label={ED.role}>
    <span class="label">{ED.role}</span>
    <div class="chips">
      {#each ROLES as r (r)}
        <button class="chip" aria-pressed={m.role === r} onclick={() => onchange({ ...m, role: r })}>{r}</button>
      {/each}
    </div>
    {#if isEasy(m)}<p class="sheetinfo">{ED.easyRole}</p>{/if}
  </div>
  {/if}

  <div class="group" role="group" aria-label={ED.format}>
    <span class="label">{ED.format}</span>
    <div class="chips">
      {#each kinds as k (k)}
        <button class="chip" aria-pressed={f.kind === k} onclick={() => setKind(k)}>{FORMAT_KIND_LABEL[k]}</button>
      {/each}
    </div>
  </div>

  {#if f.kind === 'forTime'}
    {#if m.schema?.length}
      <p class="info">{ED.rounds}: {m.schema.length} · {ED.roundsFromSchema}</p>
    {:else}
      <Stepper label={ED.rounds} value={f.rounds} step={1} min={1} max={MAX_ROUNDS} onchange={(rounds) => setFormat({ ...f, rounds })} />
    {/if}
    {#if (roundCount(m) ?? 1) > 1}
      <Switch
        label={ED.roundRest}
        checked={!!f.roundRestSec}
        onchange={(on) => {
          const { roundRestSec: _, ...rest } = f;
          setFormat(on ? { ...rest, roundRestSec: 60 } : rest);
        }}
      />
      {#if f.roundRestSec}
        <Stepper label={ED.rest} value={f.roundRestSec} step={15} min={5} max={3600} onchange={(roundRestSec) => setFormat({ ...f, roundRestSec })} />
      {/if}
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
    <Stepper label={ED.every} value={f.intervalSec} step={15} min={5} max={3600} onchange={(intervalSec) => setFormat({ ...f, intervalSec })} />
    <Stepper label={ED.rounds} value={f.rounds} step={1} min={1} max={MAX_ROUNDS} onchange={(rounds) => setFormat({ ...f, rounds })} />
    {#if m.entries.length > 1 || f.turns}
      <Switch
        label={ED.turns}
        hint={ED.turnsHint}
        checked={!!f.turns}
        onchange={(on) => {
          const { turns: _, ...rest } = f;
          setFormat(on ? { ...rest, turns: true } : rest);
        }}
      />
      {#if f.turns}<p class="sheetinfo">{ED.takeTurns(f.rounds, Math.max(1, rows))}</p>{/if}
    {/if}
  {:else if f.kind === 'intervals'}
    {const by = $derived(f.stepSec)}
    {const limits = $derived(workLimits(f, by ?? 1))}
    {const way = $derived<WorkWay>(!by ? 'same' : by > 0 ? 'up' : 'down')}
    <Stepper
      label={ED.work}
      value={f.workSec}
      step={5}
      min={by ? limits.minWork : MIN_WORK_SEC}
      max={by ? limits.maxWork : MAX_WORK_SEC}
      onchange={(workSec) => setFormat({ ...f, workSec })}
    />
    <div class="group" role="group" aria-label={ED.workStep}>
      <span class="label">{ED.workStep}</span>
      <div class="chips">
        {#each WORK_WAYS as w (w)}
          <button
            class="chip"
            aria-pressed={way === w}
            disabled={WORK_BY[w] !== 0 && way !== w && !canStepWork(f, WORK_BY[w])}
            onclick={() => w !== way && setFormat(withWorkStep(m, f, WORK_BY[w]))}>{ED.workWays[w]}</button
          >
        {/each}
      </div>
    </div>
    {#if by}
      <Stepper label={ED.workBy} value={Math.abs(by)} step={5} min={1} max={limits.maxStep} onchange={(v) => setFormat({ ...f, stepSec: Math.sign(by) * v })} />
      <Stepper label={ED.stages} value={f.rounds} step={1} min={2} max={limits.maxStages} onchange={(rounds) => setFormat({ ...f, rounds })} />
      <Preview text={ED.workTimes(workSteps(f))} />
      {#if rows > 1}<p class="sheetinfo">{ED.stageRounds(roundCount(m) ?? 0)}</p>{/if}
    {/if}
    <Stepper label={ED.rest} value={f.restSec} step={5} min={0} max={3600} onchange={(restSec) => setFormat({ ...f, restSec })} />
    {#if !by}
      <Stepper label={ED.rounds} value={f.rounds} step={1} min={1} max={MAX_ROUNDS} onchange={(rounds) => setFormat({ ...f, rounds })} />
      {#if m.entries.length > 1}<p class="sheetinfo">{ED.takeTurns(f.rounds, rows)}</p>{/if}
    {/if}
    <Switch label={ED.skipLastRest} checked={f.skipLastRest} onchange={(skipLastRest) => setFormat({ ...f, skipLastRest })} />
  {/if}

  {#if allowsSchema(f.kind) || m.schema}
    <label class="field">
      <span>{ED.schema}<small>{ED.schemaHint}</small></span>
      <input
        class="box"
        inputmode="numeric"
        autocomplete="off"
        placeholder={ED.schemaNone}
        value={schemaText}
        aria-invalid={schemaError}
        oninput={(e) => applySchema(e.currentTarget.value)}
        onblur={() => afterPress(leaveSchema)}
      />
    </label>
    {#if schemaError}<p class="error" role="alert">{ED.schemaInvalid}</p>{/if}
    <div class="chips" role="group" aria-label={ED.schema}>
      <button class="chip" aria-pressed={!m.schema} onclick={clearSchema}>{ED.schemaOff}</button>
      {#each presets as p (p)}
        <button class="chip" aria-pressed={schemaText === p} onclick={() => applySchema(p)}>{p === LADDER ? ED.ladder : p}</button>
        {#if p === LADDER && f.kind === 'everyX'}
          <button class="chip" aria-pressed={isDeathBy} onclick={applyDeathBy}>{ED.deathBy}</button>
        {/if}
      {/each}
    </div>
  {/if}

  <label class="field">
    <span>{ED.ownTitle}<small>{ED.ownTitleHint}</small></span>
    <input class="box" autocomplete="off" maxlength={MAX_TITLE} value={m.title} oninput={(e) => onchange({ ...m, title: e.currentTarget.value })} />
  </label>

  {#if canSave(m)}
    <button class="pill outline" onclick={() => (saving = true)}><Icon name="bookmark" />{MOD.save}</button>
  {/if}
  <div class="actions">
    <button class="pill outline" disabled={isFirst} onclick={() => onmove(-1)} aria-label={ED.up}><Icon name="arrowUp" /></button>
    <button class="pill outline" disabled={isLast} onclick={() => onmove(1)} aria-label={ED.down}><Icon name="arrowDown" /></button>
    <button class="pill outline" disabled={!canCopy} onclick={onduplicate}>{ED.duplicate}</button>
    <button class="pill outline danger" onclick={onremove}>{ED.remove}</button>
  </div>
  <button class="pill solid" onclick={close}>{ED.done}</button>
</Sheet>
{#if saving}
  <SaveModuleSheet
    module={m}
    onsaved={(title) => {
      // Der Name ist der eigene Titel, auch hier im Workout.
      onchange({ ...m, title });
      close();
    }}
    onclose={() => (saving = false)}
  />
{/if}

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
    font-size: 18px;
    font-weight: 700;
  }
  .sheetinfo {
    margin: 0;
    font-size: 13px;
    color: var(--ink2);
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .actions .pill {
    flex: 1 0 auto;
    min-width: 48px;
    padding: 0 10px;
  }
</style>
