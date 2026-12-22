<script lang="ts">
import { onDestroy } from 'svelte';
import { num } from '../../i18n/de';

// Zahl im Zähler, antippen und eintippen (Doku 18 „Zahlen schnell eingeben“). Übernommen wird beim Verlassen oder mit
// Enter; was keine Zahl ist, springt auf den alten Wert zurück.
interface Props {
  label: string;
  /** Fehlt, solange nichts eingetragen ist („–“). */
  value: number | undefined;
  min: number;
  max: number;
  /** Nur ganze Zahlen (Wdh, Runden); sonst sind zwei Stellen hinter dem Komma erlaubt, so viele zeigt `num`. */
  whole?: boolean;
  onchange: (v: number) => void;
}
let { label, value, min, max, whole = false, onchange }: Props = $props();

let el: HTMLInputElement | undefined;
/** Ohne Tausenderpunkt, damit beim Tippen nur das Komma eine Bedeutung hat. */
const shown = $derived(value === undefined ? '' : num(value).replace(/\./g, ''));

function commit() {
  if (!el || el.value === shown) return;
  const text = el.value
    .trim()
    .replace(/\.(?=\d{3}\b)/g, '')
    .replace(',', '.');
  const typed = Number(text);
  if (text && Number.isFinite(typed)) {
    const next = Math.min(max, Math.max(min, whole ? Math.round(typed) : Math.round(typed * 100) / 100));
    if (next !== value) onchange(next);
  }
  // Der Wert kann gleich geblieben sein (Grenze, keine Zahl): dann zeigt das Feld wieder ihn.
  el.value = shown;
}
// Schließt das Blatt mit dem Finger noch im Feld, gilt das Getippte trotzdem.
onDestroy(commit);
</script>

<input
  bind:this={el}
  aria-label={label}
  inputmode={whole ? 'numeric' : 'decimal'}
  autocomplete="off"
  placeholder="–"
  value={shown}
  onfocus={(e) => e.currentTarget.select()}
  onblur={commit}
  onkeydown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
/>

<style>
  input {
    width: 72px;
    min-height: 48px;
    padding: 0 4px;
    text-align: center;
    font: inherit;
    font-size: 18px;
    font-weight: 750;
    color: var(--ink);
    background: var(--bg);
    border: 1.5px solid var(--line2);
    border-radius: var(--r-inner);
  }
  input:focus {
    outline: 0;
    border-color: var(--acc-ink);
  }
</style>
