<script lang="ts" generics="T extends string">
import type { Snippet } from 'svelte';
import { radios } from './radios';

// Umschalter mit 2–5 Optionen (Entwurf O-Geraet „Gewichtsart“, „Rundung“). Gewählt = helle Fläche + fett, nicht nur Farbe.
interface Props {
  label: string;
  /** `grow`: Anteil an der Breite, sonst 1. */
  options: readonly { value: T; label: string; grow?: number }[];
  /** Ohne Wert ist nichts gewählt (z. B. „Wieder machen?“ noch offen). */
  value: T | undefined;
  onchange: (v: T) => void;
  /** Zeichen vor dem Namen, z. B. Farbpunkte. */
  mark?: Snippet<[T]> | undefined;
}
let { label, options, value, onchange, mark }: Props = $props();
</script>

<div class="seg" role="radiogroup" aria-label={label} {@attach radios}>
  {#each options as o (o.value)}
    <button role="radio" style:flex-grow={o.grow} aria-checked={o.value === value} onclick={() => o.value !== value && onchange(o.value)}>{@render mark?.(o.value)}{o.label}</button>
  {/each}
</div>

<style>
  .seg {
    display: flex;
    gap: 2px;
    padding: 4px;
    border-radius: 999px;
    background: var(--chip);
  }
  button {
    /* Gleich breit, solange der Text passt; nie schmaler als der Text (B-156). */
    flex: 1;
    min-width: max-content;
    min-height: 40px;
    padding: 0 8px;
    border-radius: 999px;
    font-size: 14px;
    font-weight: 600;
    color: var(--ink2);
    white-space: nowrap;
    position: relative;
  }
  button::after {
    content: "";
    position: absolute;
    inset: -4px 0;
  }
  button[aria-checked="true"] {
    background: var(--surf);
    color: var(--ink);
    font-weight: 800;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.12);
  }
</style>
