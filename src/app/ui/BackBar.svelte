<script lang="ts">
import Icon from './Icon.svelte';

// Kopfzeile der Unterseiten: Zurück links, eine Textaktion rechts (Entwurf O-*, BI-Steckbrief). Tippflächen 48 px.
interface Props {
  backLabel: string;
  onback: () => void;
  action?: { label: string; onclick: () => void } | undefined;
}
let { backLabel, onback, action }: Props = $props();
</script>

<header class="bar">
  <button class="icon" aria-label={backLabel} onclick={onback}>
    <Icon name="left" size={24} />
  </button>
  {#if action}<button class="head-link" onclick={action.onclick}>{action.label}</button>{/if}
</header>

<style>
  .bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-height: 48px;
    margin: -12px -8px 0;
  }
  .icon {
    width: 48px;
    height: 48px;
    display: grid;
    place-items: center;
    border-radius: 50%;
  }
</style>
