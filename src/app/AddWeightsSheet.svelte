<script lang="ts">
import { weightRange } from '../core/equipment/loads';
import { parseDecimal } from '../core/rules/nuzzo';
import { EX, GEAR, kg, num, W } from '../i18n/de';
import Segmented from './ui/Segmented.svelte';
import Sheet from './ui/Sheet.svelte';
import Stepper from './ui/Stepper.svelte';

// „Gewichte hinzufügen“ (E-155): Einzeln (eintippen, hinzufügen, nächstes) oder Von–bis mit Schritt. Nur Zahlenfelder,
// denn die Zifferntastatur am Handy hat kein „/“, kein Leerzeichen und kein Minus.
interface Props {
  defaultCount: number;
  /** Speichert; erst danach gilt „Hinzugefügt“, ein Fehler bleibt im Blatt (P-19). */
  onadd: (weights: number[], count: number) => Promise<void>;
  onclose: () => void;
}
let { defaultCount, onadd, onclose }: Props = $props();

let mode = $state<'single' | 'range'>('single');
// svelte-ignore state_referenced_locally
let count = $state(defaultCount);
let single = $state('');
let from = $state('');
let to = $state('');
let step = $state('');
let error = $state('');
let added = $state('');
/** Während des Speicherns ist „Hinzufügen“ gesperrt, sonst rechnet der nächste Tipp mit altem Stand (B-054). */
let busy = $state(false);
let field = $state<HTMLInputElement>();

const one = (t: string) => {
  const v = parseDecimal(t);
  return v !== undefined && v > 0 && v <= 500 ? v : undefined;
};
const list = $derived.by(() => {
  const [a, b, c] = [parseDecimal(from), parseDecimal(to), parseDecimal(step)];
  return a === undefined || b === undefined || c === undefined ? undefined : weightRange(a, b, c);
});

async function add(weights: number[]): Promise<boolean> {
  busy = true;
  try {
    await onadd(weights, count);
    return true;
  } catch (e) {
    added = '';
    error = `${EX.saveError} ${String(e)}`;
    return false;
  } finally {
    busy = false;
  }
}

async function addSingle() {
  const v = one(single);
  if (v === undefined) {
    error = GEAR.addInvalid;
    return;
  }
  const sent = single;
  if (!(await add([v]))) return;
  added = GEAR.addAdded(kg(v));
  // Schon das nächste eingetippt? Dann bleibt es stehen (B-054).
  if (single === sent) single = '';
  field?.focus();
}

async function addRange() {
  if (!list) {
    error = GEAR.addRangeInvalid;
    return;
  }
  if (await add(list)) onclose();
}

const edit = (set: (v: string) => void) => (e: Event & { currentTarget: HTMLInputElement }) => {
  set(e.currentTarget.value);
  error = '';
};
</script>

<Sheet title={GEAR.addTitle} {onclose}>
  <Segmented
    label={GEAR.addTitle}
    options={[
      { value: 'single', label: GEAR.addSingle },
      { value: 'range', label: GEAR.addRange },
    ]}
    value={mode}
    onchange={(m) => ((mode = m), (error = ''))}
  />
  {#if mode === 'single'}
    <label class="field">
      <span>{GEAR.addLabel}<small>{GEAR.addSingleHint}</small></span>
      <!-- svelte-ignore a11y_autofocus -->
      <input
        bind:this={field}
        autofocus
        inputmode="decimal"
        autocomplete="off"
        value={single}
        aria-invalid={!!error}
        oninput={edit((v) => (single = v))}
        onkeydown={(e) => e.key === 'Enter' && !busy && addSingle()}
      />
    </label>
  {:else}
    <div class="three">
      <label class="field"><span>{GEAR.addFrom}</span><input inputmode="decimal" autocomplete="off" placeholder="4" value={from} aria-invalid={!!error} oninput={edit((v) => (from = v))} /></label>
      <label class="field"><span>{GEAR.addTo}</span><input inputmode="decimal" autocomplete="off" placeholder="32" value={to} aria-invalid={!!error} oninput={edit((v) => (to = v))} /></label>
      <label class="field"><span>{GEAR.addStep}</span><input inputmode="decimal" autocomplete="off" placeholder="4" value={step} aria-invalid={!!error} oninput={edit((v) => (step = v))} /></label>
    </div>
    {#if list}<p class="note">{GEAR.addPreview(`${list.map(num).join(' · ')} kg`, list.length)}</p>{/if}
  {/if}
  <Stepper label={GEAR.addCount} value={count} step={1} min={1} max={99} onchange={(v) => (count = v)} />
  {#if error}<p class="error" role="alert">{error}</p>{:else if added && mode === 'single'}<p class="note" role="status">{added}</p>{/if}
  <div class="pair">
    {#if mode === 'single'}
      <button class="pill outline" onclick={onclose}>{GEAR.done}</button>
      <button class="pill solid" disabled={busy} onclick={addSingle}>{GEAR.addButton}</button>
    {:else}
      <button class="pill outline" onclick={onclose}>{W.cancel}</button>
      <button class="pill solid" disabled={busy} onclick={addRange}>{GEAR.addButton}</button>
    {/if}
  </div>
</Sheet>

<style>
  .field {
    display: flex;
    flex-direction: column;
    gap: 6px;
    min-width: 0;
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
    width: 100%;
    min-width: 0;
    font: inherit;
    font-size: 22px;
    font-weight: 750;
    color: var(--ink);
    background: var(--bg);
    border: 1.5px solid var(--line2);
    border-radius: var(--r-inner);
    min-height: 56px;
    padding: 8px 14px;
  }
  input::placeholder {
    color: var(--ink2);
  }
  input:focus {
    outline: 0;
    border-color: var(--acc-ink);
  }
  input[aria-invalid="true"] {
    border-color: var(--err);
  }
  .three {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 10px;
  }
  .note {
    margin: 0;
    font-size: 14px;
    color: var(--ink2);
  }
  .pair {
    display: flex;
    gap: 10px;
  }
  .pair .pill {
    flex: 1;
  }
</style>
