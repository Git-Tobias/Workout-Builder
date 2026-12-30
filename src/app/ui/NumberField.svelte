<script lang="ts">
import { onDestroy } from 'svelte';
import { num } from '../../i18n/de';
import type { NumberFormat } from './number-format';
import { afterPress } from './press';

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
  /** `value` ist nur geschätzt: Dieselbe Zahl eingetippt bestätigt sie (B-246). */
  guessed?: boolean;
  /** Andere Schreibweise, z. B. „2:05“ (E-320). */
  format?: NumberFormat | undefined;
  size?: 'small' | 'wide' | 'result' | undefined;
  /** Was ohne Wert dasteht, z. B. „3–6“ für mehrere verschiedene. */
  empty?: string;
  onchange: (v: number) => void;
  /** Geleert heißt „keins“; ohne dies kommt der alte Wert zurück. */
  onclear?: () => void;
}
let { label, value, min, max, whole = false, guessed = false, format, size, empty = '–', onchange, onclear }: Props = $props();

let el: HTMLInputElement | undefined;
let typing = false;
/** Ohne Tausenderpunkt, damit beim Tippen nur das Komma eine Bedeutung hat. */
const show = (v: number) => (format ? format.show(v) : num(v).replace(/\./g, ''));
const shown = $derived(value === undefined ? '' : show(value));

function read(input: string): number | undefined {
  if (format) return format.read(input, max);
  const text = input
    .trim()
    .replace(/\.(?=\d{3}\b)/g, '')
    .replace(',', '.');
  const n = Number(text);
  if (!text || !Number.isFinite(n)) return undefined;
  return whole ? Math.round(n) : Math.round(n * 100) / 100;
}

function oninput(e: Event & { currentTarget: HTMLInputElement }) {
  typing = true;
  const box = e.currentTarget;
  // Nur am Ende des Textes: Mitten darin spränge der Strich weg.
  if (format?.typing && box.selectionStart === box.value.length) box.value = format.typing(box.value);
}

function commit() {
  const confirms = guessed && typing;
  typing = false;
  if (!el || (el.value === shown && !confirms)) return;
  const typed = read(el.value);
  if (typed !== undefined) {
    const next = Math.min(max, Math.max(min, typed));
    if (next !== value || confirms) onchange(next);
  } else if (!el.value.trim()) onclear?.();
  // Der Wert kann gleich geblieben sein (Grenze, keine Zahl): dann zeigt das Feld wieder ihn.
  el.value = shown;
}
// Schließt das Blatt mit dem Finger noch im Feld, gilt das Getippte trotzdem.
onDestroy(commit);
</script>

<input
  class={['box', size]}
  bind:this={el}
  aria-label={label}
  inputmode={whole ? 'numeric' : 'decimal'}
  autocomplete="off"
  placeholder={empty}
  value={shown}
  onfocus={(e) => e.currentTarget.select()}
  {oninput}
  onblur={() => afterPress(commit)}
  onkeydown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
/>

<style>
  input {
    width: 72px;
    padding: 0 4px;
    text-align: center;
    font-size: 18px;
    font-weight: 750;
  }
  .small {
    width: 40px;
    padding: 0;
  }
  .wide {
    width: 124px;
  }
  .result {
    width: 64px;
    padding: 0;
    font-size: 30px;
    font-weight: 800;
    font-stretch: 75%;
  }
</style>
