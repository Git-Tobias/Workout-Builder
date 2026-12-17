<script lang="ts">
import type { Snippet } from 'svelte';

// Blatt von unten (E-100 „Auswählen, wo es wirkt“). Schließt mit Tipp daneben oder Escape.
interface Props {
  title: string;
  onclose: () => void;
  children: Snippet;
}
let { title, onclose, children }: Props = $props();

function onkey(e: KeyboardEvent) {
  if (e.key === 'Escape') onclose();
}
</script>

<svelte:window onkeydown={onkey} />
<div class="scrim" role="presentation" onclick={onclose}></div>
<div class="sheet" role="dialog" aria-modal="true" aria-label={title}>
  <span class="grip" aria-hidden="true"></span>
  <h2>{title}</h2>
  {@render children()}
</div>

<style>
  .scrim {
    position: fixed;
    inset: 0;
    z-index: 20;
    background: rgba(15, 16, 18, 0.45);
  }
  .sheet {
    position: fixed;
    inset: auto 0 0 0;
    z-index: 21;
    max-width: 560px;
    margin: 0 auto;
    max-height: 90dvh;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 8px 20px calc(20px + env(safe-area-inset-bottom));
    border-radius: 28px 28px 0 0;
    background: var(--surf);
    color: var(--ink);
  }
  /* Im Blatt scrollt das Blatt, nicht der Inhalt: nichts darf schrumpfen (sonst werden Chip-Reihen abgeschnitten). */
  .sheet > :global(*) {
    flex-shrink: 0;
  }
  .grip {
    align-self: center;
    width: 40px;
    height: 4px;
    border-radius: 2px;
    background: var(--line2);
  }
  h2 {
    margin: 0;
    font-size: 18px;
    font-weight: 750;
  }
</style>
