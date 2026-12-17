<script lang="ts">
// Zurück/Weiter für Zeiträume (Kalender-Woche, Monat). Symbolknöpfe 40 px sichtbar, Tippfläche 48 px (E-097).
interface Props {
  prevLabel: string;
  nextLabel: string;
  onprev: () => void;
  onnext: () => void;
}
let { prevLabel, nextLabel, onprev, onnext }: Props = $props();
</script>

<div class="arrows">
  <button aria-label={prevLabel} onclick={onprev}>
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" /></svg>
  </button>
  <button aria-label={nextLabel} onclick={onnext}>
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" /></svg>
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
  button::after {
    content: "";
    position: absolute;
    inset: -4px;
  }
</style>
