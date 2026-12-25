<script lang="ts">
import Icon from './Icon.svelte';

// Zurück/Weiter für Zeiträume (Kalender-Woche, Monat). Symbolknöpfe 40 px sichtbar, Tippfläche 48 px (E-097).
interface Props {
  prevLabel: string;
  nextLabel: string;
  onprev: () => void;
  onnext: () => void;
  /** Weiter zurück geht es nicht. */
  first?: boolean;
}
let { prevLabel, nextLabel, onprev, onnext, first = false }: Props = $props();
</script>

<div class="arrows">
  <button aria-label={prevLabel} disabled={first} onclick={onprev}>
    <Icon name="left" />
  </button>
  <button aria-label={nextLabel} onclick={onnext}>
    <Icon name="right" />
  </button>
</div>

<style>
  .arrows {
    display: flex;
    flex-shrink: 0;
    gap: 8px;
  }
  button {
    position: relative;
    width: 40px;
    height: 40px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    background: var(--surf);
    color: var(--ink);
    border: 1.5px solid var(--line2);
  }
  button:disabled {
    opacity: 0.45;
    cursor: default;
  }
  button::after {
    content: "";
    position: absolute;
    inset: -4px;
  }
</style>
