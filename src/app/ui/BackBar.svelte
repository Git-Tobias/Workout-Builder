<script lang="ts">
import BarTitle from './BarTitle.svelte';
import Icon from './Icon.svelte';
import { gone, stuck } from './stuck';

// Kopfzeile der Unterseiten: Zurück links, eine Textaktion rechts (Entwurf O-*, BI-Steckbrief). Tippflächen 48 px.
// Sie bleibt beim Scrollen stehen und nennt dann, was die Überschrift der Seite sagte (E-346).
interface Props {
  backLabel: string;
  onback: () => void;
  /** Überschrift der Seite und die wichtigste Angabe dazu. */
  title: string;
  sub?: string | undefined;
  action?: { label: string; onclick: () => void } | undefined;
}
let { backLabel, onback, title, sub, action }: Props = $props();

let passed = $state(false);
</script>

<header class="topbar" {@attach stuck((page) => (passed = gone(page.querySelector('h1'))))}>
  <button class="icon" aria-label={backLabel} onclick={onback}>
    <Icon name="left" size={24} />
  </button>
  <BarTitle {title} {sub} on={passed} />
  {#if action}<button class="head-link" onclick={action.onclick}>{action.label}</button>{/if}
</header>

<style>
  header {
    display: flex;
    align-items: center;
    gap: 4px;
  }
  .icon {
    flex: none;
    width: 48px;
    height: 48px;
    display: grid;
    place-items: center;
    border-radius: 50%;
  }
</style>
