<script lang="ts">
import { BAND_COLORS, type Band, type BandColor } from '../core/equipment/location';
import { parseDecimal } from '../core/rules/nuzzo';
import { BAND_COLOR_LABEL, bandName, EX, GEAR, kg, num, W } from '../i18n/de';
import Sheet from './ui/Sheet.svelte';
import Stepper from './ui/Stepper.svelte';
import Switch from './ui/Switch.svelte';

// Bänder wie bei Liftosaur (E-155): je Band Farbe, Name (leer = Farbe), „zählt als“ kg und Anzahl; dazu, ob Bänder
// kombiniert werden dürfen. Zeile antippen ändert das Band, X entfernt es.
interface Props {
  items: readonly Band[];
  combine: boolean;
  /** Speichern; ein Fehler steht im offenen Blatt bzw. in der Karte (P-19). */
  onchange: (items: Band[]) => Promise<void>;
  oncombine: (on: boolean) => Promise<void>;
}
let { items, combine, onchange, oncombine }: Props = $props();

/** Farbtöne der Bandfarben; die Farbe steht nie allein, der Name daneben trägt sie (Prüfregel Farbe). */
const HEX: Record<BandColor, string> = {
  yellow: '#F5C400',
  orange: '#F57C00',
  red: '#D32F2F',
  black: '#1A1A1A',
  purple: '#7B1FA2',
  green: '#2E7D32',
  blue: '#1565C0',
  gray: '#8E909A',
};

type Draft = { index: number | undefined; color: BandColor; name: string; kg: string; count: number };
let draft = $state<Draft | undefined>();
let error = $state('');
let cardError = $state('');

/** Speichert; gibt zurück, ob es geklappt hat, und legt den Fehler ab (im Blatt, wenn eines offen ist). */
async function attempt(f: () => Promise<void>): Promise<boolean> {
  error = '';
  cardError = '';
  try {
    await f();
    return true;
  } catch (e) {
    const msg = `${EX.saveError} ${String(e)}`;
    if (draft) error = msg;
    else cardError = msg;
    return false;
  }
}

function open(index?: number) {
  error = '';
  const b = index === undefined ? undefined : items[index];
  const free = BAND_COLORS.find((c) => !items.some((x) => x.color === c)) ?? 'yellow';
  draft = b
    ? { index, color: b.color ?? free, name: b.name ?? '', kg: num(b.kg), count: b.count }
    : { index, color: free, name: '', kg: '', count: 1 };
}

async function save() {
  if (!draft) return;
  const v = parseDecimal(draft.kg);
  const name = draft.name.trim();
  if (v === undefined || v <= 0 || v > 500 || name.length > 40) {
    error = GEAR.bandInvalid;
    return;
  }
  const band: Band = { kg: v, count: draft.count, color: draft.color, ...(name && name !== BAND_COLOR_LABEL[draft.color] ? { name } : {}) };
  const i = draft.index;
  if (await attempt(() => onchange(i === undefined ? [...items, band] : items.map((x, j) => (j === i ? band : x))))) draft = undefined;
}

const setCount = (i: number, c: number) =>
  attempt(() => onchange(items.map((b, j) => (j === i ? { ...b, count: Math.max(1, Math.min(99, c)) } : b))));
const remove = (i: number) => attempt(() => onchange(items.filter((_, j) => j !== i)));
</script>

<section class="card">
  <div class="head">
    <h2>{GEAR.bands}</h2>
    {#if items.length}<span>{GEAR.count}</span>{/if}
  </div>
  {#each items as b, i (i)}
    <div class="row" role="group" aria-label={bandName(b)}>
      <button class="band" onclick={() => open(i)}>
        <span class="swatch" style:background={b.color ? HEX[b.color] : 'var(--chip)'} aria-hidden="true"></span>
        <span class="name"><b>{bandName(b)}</b><small>{GEAR.bandCounts(kg(b.kg))}</small></span>
      </button>
      <span class="ctl">
        <button class="pm" aria-label={GEAR.less(bandName(b))} disabled={b.count <= 1} onclick={() => setCount(i, b.count - 1)}>−</button>
        <output>{b.count}</output>
        <button class="pm" aria-label={GEAR.more(bandName(b))} disabled={b.count >= 99} onclick={() => setCount(i, b.count + 1)}>+</button>
        <button class="pm x" aria-label={GEAR.removeItem(bandName(b))} onclick={() => remove(i)}>
          <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" /></svg>
        </button>
      </span>
    </div>
  {/each}
  <button class="add" onclick={() => open()}>
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" /></svg>
    {GEAR.addBand}
  </button>
  <Switch label={GEAR.combine} hint={combine ? GEAR.combineOn : GEAR.combineOff} checked={combine} onchange={(on) => attempt(() => oncombine(on))} />
  {#if cardError}<p class="error" role="alert">{cardError}</p>{/if}
</section>

{#if draft}
  {@const d = draft}
  <Sheet title={d.index === undefined ? GEAR.bandAdd : GEAR.bandEdit} onclose={() => (draft = undefined)}>
    <div class="colors" role="radiogroup" aria-label={GEAR.bandColor}>
      {#each BAND_COLORS as c (c)}
        <button class="color" role="radio" aria-checked={d.color === c} onclick={() => (d.color = c)}>
          <span class="swatch" style:background={HEX[c]} aria-hidden="true"></span>
          <small>{BAND_COLOR_LABEL[c]}</small>
        </button>
      {/each}
    </div>
    <label class="field">
      <span>{GEAR.bandName}<small>{GEAR.bandNameHint}</small></span>
      <input autocomplete="off" placeholder={BAND_COLOR_LABEL[d.color]} value={d.name} oninput={(e) => ((d.name = e.currentTarget.value), (error = ''))} />
    </label>
    <label class="field">
      <span>{GEAR.bandKg}</span>
      <input inputmode="decimal" autocomplete="off" value={d.kg} aria-invalid={!!error} oninput={(e) => ((d.kg = e.currentTarget.value), (error = ''))} />
    </label>
    <Stepper label={GEAR.count} value={d.count} step={1} min={1} max={99} onchange={(v) => (d.count = v)} />
    {#if error}<p class="error" role="alert">{error}</p>{/if}
    <div class="pair">
      <button class="pill outline" onclick={() => (draft = undefined)}>{W.cancel}</button>
      <button class="pill solid" onclick={save}>{W.apply}</button>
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
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    min-height: 56px;
    border-bottom: 1px solid var(--line);
  }
  .band {
    flex: 1;
    min-width: 0;
    min-height: 56px;
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 0;
    text-align: left;
  }
  .swatch {
    flex: none;
    width: 24px;
    height: 24px;
    border-radius: 50%;
    box-shadow: inset 0 0 0 1.5px var(--line2);
  }
  .name {
    min-width: 0;
    display: flex;
    flex-direction: column;
  }
  .name b {
    font-size: 16px;
    font-weight: 750;
    overflow-wrap: anywhere;
  }
  small {
    font-size: 13px;
    color: var(--ink2);
  }
  .ctl {
    flex: none;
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
  .x {
    display: grid;
    place-items: center;
    margin-left: 8px;
    color: var(--ink2);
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
  .colors {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 4px;
  }
  .color {
    min-height: 64px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 4px;
    border-radius: 16px;
    padding: 0;
  }
  .color .swatch {
    width: 32px;
    height: 32px;
  }
  .color[aria-checked="true"] {
    background: var(--acc-soft);
    color: var(--acc-ink);
  }
  .color[aria-checked="true"] small {
    color: var(--acc-ink);
    font-weight: 750;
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
  .pair {
    display: flex;
    gap: 10px;
  }
  .pair .pill {
    flex: 1;
  }
</style>
