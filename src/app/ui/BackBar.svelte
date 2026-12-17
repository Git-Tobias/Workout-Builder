<script lang="ts">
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
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"
      ><path d="m15 5-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" /></svg
    >
  </button>
  {#if action}<button class="link" onclick={action.onclick}>{action.label}</button>{/if}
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
  .link {
    min-height: 48px;
    padding: 0 8px;
    font-size: 16px;
    font-weight: 750;
    color: var(--acc-ink);
  }
</style>
