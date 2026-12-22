<script lang="ts">
import { DA } from '../../i18n/de';

// Sterne 1–5 als Auswahl (Entwurf „Entwürfe 3: Danach“): leer als Umriss, voll gefüllt, damit der Zustand
// nicht nur an der Farbe hängt. Tippfläche 48 px.
interface Props {
  label: string;
  value: number | undefined;
  big?: boolean;
  onchange: (v: number) => void;
}
let { label, value, big = false, onchange }: Props = $props();
</script>

<div class="stars" class:big role="radiogroup" aria-label={label}>
  {#each [1, 2, 3, 4, 5] as n (n)}
    {@const on = value !== undefined && n <= value}
    <button role="radio" aria-checked={value === n} aria-label={DA.starsOf(n)} class:on onclick={() => onchange(n)}>{on ? '★' : '☆'}</button>
  {/each}
</div>

<style>
  .stars {
    display: flex;
    justify-content: space-between;
  }
  .stars:not(.big) {
    justify-content: flex-start;
    gap: 4px;
  }
  button {
    width: 48px;
    height: 48px;
    padding: 0;
    font-size: 30px;
    line-height: 1;
    color: var(--ink2);
  }
  .big button {
    font-size: 40px;
  }
  .on {
    color: var(--acc-ink);
  }
</style>
