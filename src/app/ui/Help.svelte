<script lang="ts">
import type { Snippet } from 'svelte';
import { HELP } from '../../i18n/de';
import Icon from './Icon.svelte';
import Sheet from './Sheet.svelte';

// Fragezeichen neben einem Wort, das ein kurzer Satz nicht klärt (E-269). Wo es stehen darf: docs/spezifikation/README.md.
interface Props {
  title: string;
  /** Neben kleinen Überschriften (13 bis 14 px). */
  small?: boolean;
  children: Snippet;
}
let { title, small = false, children }: Props = $props();
let open = $state(false);
</script>

<button aria-label={HELP.label(title)} aria-haspopup="dialog" onclick={() => (open = true)}><Icon name="help" size={small ? 16 : 20} /></button>
{#if open}
  <Sheet {title} onclose={() => (open = false)}><div class="body">{@render children()}</div></Sheet>
{/if}

<style>
  /* Sichtbar 16 oder 20 px, Tippfläche 48 px (E-097), ohne die Zeile höher zu machen. */
  button {
    position: relative;
    display: grid;
    padding: 0;
    border-radius: 999px;
    color: var(--ink2);
  }
  button::after {
    content: "";
    position: absolute;
    top: 50%;
    left: 50%;
    width: 48px;
    height: 48px;
    translate: -50% -50%;
  }
  .body {
    display: flex;
    flex-direction: column;
    gap: 16px;
    font-size: 16px;
    line-height: 1.4;
  }
  .body :global(p) {
    margin: 0;
  }
</style>
