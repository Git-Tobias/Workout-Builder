<script lang="ts">
import { mergeWeights } from '../core/equipment/loads';
import type { WeightCount } from '../core/equipment/location';
import { EX, GEAR, kg } from '../i18n/de';
import AddWeightsSheet from './AddWeightsSheet.svelte';

// Gewichte mit Anzahl (Entwurf O-Geraet): je Zeile −/+ (ab 1) und X zum Entfernen (E-155).
interface Props {
  title: string;
  items: readonly WeightCount[];
  /** Vorschlag für die Anzahl beim Hinzufügen, z. B. 2 bei Scheiben (ein Paar). */
  defaultCount?: number;
  hint?: string | undefined;
  /** Speichert; ein Fehler steht dann in der Karte bzw. im offenen Blatt (P-19). */
  onchange: (items: WeightCount[]) => Promise<void>;
}
let { title, items, defaultCount = 1, hint, onchange }: Props = $props();

let adding = $state(false);
let error = $state('');

async function save(next: WeightCount[]) {
  error = '';
  try {
    await onchange(next);
  } catch (e) {
    error = `${EX.saveError} ${String(e)}`;
  }
}
const setCount = (i: number, c: number) => save(items.map((w, j) => (j === i ? { ...w, count: Math.max(1, Math.min(99, c)) } : w)));
const remove = (i: number) => save(items.filter((_, j) => j !== i));
</script>

<section class="card">
  <div class="head">
    <h2>{title}</h2>
    {#if items.length}<span>{GEAR.count}</span>{/if}
  </div>
  {#each items as w, i (w.kg)}
    <div class="row" role="group" aria-label={kg(w.kg)}>
      <b>{kg(w.kg)}</b>
      <span class="ctl">
        <button class="pm" aria-label={GEAR.less(kg(w.kg))} disabled={w.count <= 1} onclick={() => setCount(i, w.count - 1)}>−</button>
        <output>{w.count}</output>
        <button class="pm" aria-label={GEAR.more(kg(w.kg))} disabled={w.count >= 99} onclick={() => setCount(i, w.count + 1)}>+</button>
        <button class="pm x" aria-label={GEAR.removeItem(kg(w.kg))} onclick={() => remove(i)}>
          <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" /></svg>
        </button>
      </span>
    </div>
  {/each}
  <button class="add" onclick={() => (adding = true)}>
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" /></svg>
    {GEAR.addWeight}
  </button>
  {#if error}<p class="error" role="alert">{error}</p>{/if}
  {#if hint}<p class="hint">{hint}</p>{/if}
</section>

{#if adding}
  <AddWeightsSheet {defaultCount} onadd={(list, count) => onchange(mergeWeights(items, list, count))} onclose={() => (adding = false)} />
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
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-height: 56px;
    border-bottom: 1px solid var(--line);
    font-size: 16px;
  }
  .ctl {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  output {
    min-width: 32px;
    text-align: center;
    font-size: 18px;
    font-weight: 750;
  }
  .pm {
    position: relative;
    width: 32px;
    height: 32px;
    border-radius: 50%;
    background: var(--chip);
    font-size: 22px;
    font-weight: 700;
    line-height: 1;
  }
  .pm::after {
    content: "";
    position: absolute;
    inset: -8px;
  }
  .x {
    display: grid;
    place-items: center;
    margin-left: 8px;
    color: var(--ink2);
  }
  .pm:disabled {
    opacity: 0.35;
  }
  .add {
    align-self: flex-start;
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 48px;
    font-size: 16px;
    font-weight: 750;
    color: var(--acc-ink);
  }
  .hint {
    margin: 0;
    font-size: 13px;
    color: var(--ink2);
  }
</style>
