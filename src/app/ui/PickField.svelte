<script lang="ts">
import type { Snippet } from 'svelte';
import Icon from './Icon.svelte';

// Auswahlfeld, das ein Blatt von unten öffnet (E-173): Bezeichnung darüber, im Feld Symbol, Wert und Pfeil nach unten.
interface Props {
  label: string;
  value: string;
  /** Bezeichnung nur für Vorleser, wenn die Karte schon so heißt. */
  hideLabel?: boolean;
  lead?: Snippet | undefined;
  /** Eigene Anzeige des Werts, z. B. mehrere Muster mit Symbol; vorgelesen wird weiter `value`. */
  children?: Snippet | undefined;
  onclick: () => void;
}
let { label, value, hideLabel = false, lead, children, onclick }: Props = $props();
</script>

<div class="pick">
  {#if !hideLabel}<span class="label" aria-hidden="true">{label}</span>{/if}
  <button class="field" aria-haspopup="dialog" aria-label="{label}: {value}" {onclick}>
    {#if lead}<span class="lead">{@render lead()}</span>{/if}
    <span class="value">{#if children}{@render children()}{:else}{value}{/if}</span>
    <Icon name="down" />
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
    border-radius: var(--r-inner);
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
  .field > :global(svg:last-child) {
    flex: none;
    color: var(--ink2);
  }
</style>
