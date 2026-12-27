<script lang="ts">
import { ED } from '../i18n/de';
import Icon from './ui/Icon.svelte';
import { leave } from './ui/leave';
import { undo } from './undo.svelte';

// Leiste „Fran entfernt · Rückgängig“ (E-225). Der Rahmen steht immer da, damit Vorleseprogramme den neuen Text ansagen.
</script>

<div class="place undobar" role="status">
  {#if undo.offered}
    <div class="bar" {@attach leave({ translate: '0 100%', opacity: 0 })}>
      <span>{undo.offered.text}</span>
      <button onclick={() => undo.take()}><Icon name="undo" />{ED.undo}</button>
    </div>
  {/if}
</div>

<style>
  /* Über der Leiste unten samt Mittelknopf oder über den Aktionstasten, unter Blättern (z-index 20). */
  .place {
    position: fixed;
    inset: auto 0 calc(16px + env(safe-area-inset-bottom)) 0;
    z-index: 15;
    max-width: 560px;
    margin: 0 auto;
    padding: 0 20px;
    pointer-events: none;
  }
  :global(body:has(.nav, .actionbar)) .place {
    bottom: calc(100px + env(safe-area-inset-bottom));
  }
  /* Umgekehrte Farben der Seite: fällt auf, ohne eine Signalfarbe zu brauchen (E-179). */
  .bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    min-height: 56px;
    padding: 4px 8px 4px 20px;
    border-radius: 28px;
    background: var(--ink);
    color: var(--bg);
    font-size: 14px;
    font-weight: 650;
    pointer-events: auto;
  }
  @media (prefers-reduced-motion: no-preference) {
    .bar {
      animation:
        rise 0.2s ease-out,
        appear 0.2s ease-out;
    }
  }
  span {
    min-width: 0;
    overflow-wrap: break-word;
  }
  button {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    gap: 6px;
    min-height: 48px;
    padding: 0 12px;
    border-radius: 999px;
    color: inherit;
    font-weight: 800;
  }
</style>
