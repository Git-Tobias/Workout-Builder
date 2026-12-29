<script lang="ts">
import { mergeWeights } from '../core/equipment/loads';
import type { WeightCount } from '../core/equipment/location';
import { GEAR, kg } from '../i18n/de';
import AddWeightsSheet from './AddWeightsSheet.svelte';
import { Saving } from './saving.svelte';
import Counter from './ui/Counter.svelte';
import Icon from './ui/Icon.svelte';

// Gewichte mit Anzahl (Entwurf O-Geraet): je Zeile −/+ (ab 1) und X zum Entfernen (E-155).
interface Props {
  title: string;
  items: readonly WeightCount[];
  /** Vorschlag für die Anzahl beim Hinzufügen, z. B. 2 bei Scheiben (ein Paar). */
  defaultCount?: number;
  hint?: string | undefined;
  /** Ändert die gespeicherte Liste, damit zwei schnelle Eingaben sich nicht überschreiben (B-316); ein Fehler steht dann in der Karte bzw. im offenen Blatt (P-19). */
  onchange: (change: (items: readonly WeightCount[]) => WeightCount[]) => Promise<void>;
}
let { title, items, defaultCount = 1, hint, onchange }: Props = $props();

let adding = $state(false);
const saving = new Saving();

const setCount = (of: number, count: number) => saving.run(() => onchange((now) => now.map((w) => (w.kg === of ? { ...w, count } : w))));
const remove = (of: number) => saving.run(() => onchange((now) => now.filter((w) => w.kg !== of)));
</script>

<section class="card">
  <div class="head">
    <h2>{title}</h2>
    {#if items.length}<span>{GEAR.count}</span>{/if}
  </div>
  {#each items as w (w.kg)}
    <div class="row" role="group" aria-label={kg(w.kg)}>
      <b>{kg(w.kg)}</b>
      <span class="ctl">
        <Counter label={kg(w.kg)} field={GEAR.countOf(kg(w.kg))} value={w.count} step={1} min={1} max={99} size="small" onchange={(n) => setCount(w.kg, n)} />
        <button class="x" aria-label={GEAR.removeItem(kg(w.kg))} onclick={() => remove(w.kg)}>
          <Icon name="close" size={16} />
        </button>
      </span>
    </div>
  {/each}
  <button class="add" onclick={() => (adding = true)}>
    <Icon name="plus" />
    {GEAR.addWeight}
  </button>
  {#if saving.error}<p class="error" role="alert">{saving.error}</p>{/if}
  {#if hint}<p class="hint">{hint}</p>{/if}
</section>

{#if adding}
  <AddWeightsSheet {defaultCount} onadd={(list, count) => onchange((now) => mergeWeights(now, list, count))} onclose={() => (adding = false)} />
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
  .x {
    position: relative;
    width: 32px;
    height: 32px;
    display: grid;
    place-items: center;
    margin-left: 8px;
    border-radius: 50%;
    background: var(--chip);
    color: var(--ink2);
  }
  .x::after {
    content: "";
    position: absolute;
    inset: -8px;
  }
  .add {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 48px;
    font-size: 16px;
    font-weight: 750;
    color: var(--acc-ink);
  }
</style>
