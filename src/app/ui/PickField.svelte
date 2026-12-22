<script lang="ts">
import type { Snippet } from 'svelte';

// Auswahlfeld, das ein Blatt von unten öffnet (E-172): Bezeichnung darüber, im Feld Symbol, Wert und Pfeil nach unten.
interface Props {
  label: string;
  value: string;
  /** Bezeichnung nur für Vorleser, wenn die Karte schon so heißt. */
  hideLabel?: boolean;
  lead?: Snippet | undefined;
  onclick: () => void;
}
let { label, value, hideLabel = false, lead, onclick }: Props = $props();
</script>

<div class="pick">
  {#if !hideLabel}<span class="label" aria-hidden="true">{label}</span>{/if}
  <button class="field" aria-haspopup="dialog" aria-label="{label}: {value}" {onclick}>
    {#if lead}<span class="lead">{@render lead()}</span>{/if}
    <span class="value">{value}</span>
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"
      ><path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" /></svg
    >
  </button>
</div>

<style>
  .pick {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  /* Vor einem beschrifteten Feld mehr Abstand als zwischen Beschriftung und Feld (Nähe). */
  .label {
    margin-top: 8px;
    font-size: 14px;
    color: var(--ink2);
  }
  /* Wie die Eingabefelder der Seite. */
  .field {
    width: 100%;
    min-height: 56px;
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 6px 14px;
    text-align: left;
    background: var(--bg);
    border: 1.5px solid var(--line2);
    border-radius: 14px;
  }
  .lead {
    flex: none;
    width: 40px;
    height: 40px;
    margin-left: -6px;
    display: grid;
    place-items: center;
    border-radius: 50%;
    background: var(--acc-soft);
    color: var(--acc-ink);
  }
  .value {
    flex: 1;
    min-width: 0;
    font-size: 16px;
    font-weight: 750;
    overflow-wrap: anywhere;
  }
  svg {
    flex: none;
    color: var(--ink2);
  }
</style>
