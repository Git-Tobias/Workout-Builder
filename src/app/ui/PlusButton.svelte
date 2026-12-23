<script lang="ts">
import Icon from './Icon.svelte';

// Runde Taste „+“ neben dem Seitentitel: legt etwas Neues an.
interface Props {
  label: string;
  onclick: () => void;
}
let { label, onclick }: Props = $props();
</script>

<button aria-label={label} {onclick}><Icon name="plus" /></button>

<style>
  /* Symbolknopf 40 px sichtbar, Tippfläche 48 px (E-097). */
  button {
    position: relative;
    flex: none;
    width: 40px;
    height: 40px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    background: var(--acc);
    color: var(--on-acc);
  }
  button::after {
    content: "";
    position: absolute;
    inset: -4px;
  }
</style>
