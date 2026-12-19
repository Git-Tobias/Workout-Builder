<script lang="ts">
import { mergeWeights, parseWeights } from '../core/equipment/loads';
import type { WeightCount } from '../core/equipment/location';
import { GEAR, kg } from '../i18n/de';
import InputSheet from './ui/InputSheet.svelte';
import Stepper from './ui/Stepper.svelte';

// Gewichte mit Anzahl (Entwurf O-Geraet): je Zeile −/+; „−“ bei 1 nimmt das Gewicht heraus.
interface Props {
  title: string;
  items: readonly WeightCount[];
  /** Vorschlag für die Anzahl beim Hinzufügen, z. B. 2 bei Scheiben (ein Paar). */
  defaultCount?: number;
  hint?: string | undefined;
  onchange: (items: WeightCount[]) => void;
}
let { title, items, defaultCount = 1, hint, onchange }: Props = $props();

let adding = $state(false);
// svelte-ignore state_referenced_locally
let addCount = $state(defaultCount);

function setCount(i: number, c: number) {
  onchange(c < 1 ? items.filter((_, j) => j !== i) : items.map((w, j) => (j === i ? { ...w, count: Math.min(99, c) } : w)));
}

const read = (t: string) => (parseWeights(t) ? { ok: true as const } : { ok: false as const, error: GEAR.addInvalid });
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
        <button class="pm" aria-label={GEAR.less(kg(w.kg))} onclick={() => setCount(i, w.count - 1)}>−</button>
        <output>{w.count}</output>
        <button class="pm" aria-label={GEAR.more(kg(w.kg))} disabled={w.count >= 99} onclick={() => setCount(i, w.count + 1)}>+</button>
      </span>
    </div>
  {/each}
  <button class="add" onclick={() => (adding = true)}>
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" /></svg>
    {GEAR.addWeight}
  </button>
  {#if hint}<p class="hint">{hint}</p>{/if}
</section>

{#if adding}
  <InputSheet
    title={GEAR.addTitle}
    label={GEAR.addLabel}
    hint={GEAR.addHint}
    value=""
    numeric
    {read}
    onsave={(t) => {
      onchange(mergeWeights(items, parseWeights(t) ?? [], addCount));
      adding = false;
    }}
    onclose={() => (adding = false)}
  >
    <Stepper label={GEAR.addCount} value={addCount} step={1} min={1} max={99} onchange={(v) => (addCount = v)} />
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
