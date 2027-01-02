<script lang="ts">
import { LIB } from '../../i18n/de';
import Icon from './Icon.svelte';

// Suchfeld der Listen (Übungen, Workouts; Entwurf BI-Bibliothek): runde Fläche, Lupe, 52 px hoch. Im festen Kopf einer Seite
// schmal und mit × (E-347).
interface Props {
  value: string;
  label: string;
  oninput: (v: string) => void;
  /** Das schmale Feld schließen; `byKey` = mit Escape. */
  onclose?: (byKey: boolean) => void;
}
let { value, label, oninput, onclose }: Props = $props();

/** Das schmale Feld kommt erst mit dem Tipp auf die Lupe: Man kann gleich tippen. */
const ready = (el: HTMLInputElement) => {
  if (onclose) el.focus({ preventScroll: true });
};
function key(e: KeyboardEvent) {
  // „Suchen“ auf der Tastatur am Handy: Gesucht ist schon, sie macht den Treffern Platz.
  if (e.key === 'Enter') (e.currentTarget as HTMLElement).blur();
  if (e.key !== 'Escape' || !onclose) return;
  e.preventDefault();
  onclose(true);
}
</script>

<div class={['search', { slim: onclose }]}>
  <label>
    <Icon name="search" />
    <input type="search" placeholder={label} aria-label={label} {value} oninput={(e) => oninput(e.currentTarget.value)} onkeydown={key} enterkeyhint="search" {@attach ready} />
  </label>
  {#if onclose}<button aria-label={LIB.closeSearch} onclick={() => onclose(false)}><Icon name="close" /></button>{/if}
</div>

<style>
  .search {
    display: flex;
    min-height: 52px;
    border-radius: 999px;
    background: var(--surf);
    border: 1.5px solid var(--line2);
    color: var(--ink2);
  }
  .search:focus-within {
    border-color: var(--acc-ink);
  }
  label {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 0 18px;
  }
  .slim {
    min-height: 40px;
  }
  .slim label {
    gap: 8px;
    padding: 0 0 0 12px;
  }
  button {
    position: relative;
    width: 40px;
    padding: 0;
    display: grid;
    place-items: center;
    border-radius: 50%;
    color: var(--ink);
  }
  button::after {
    content: "";
    position: absolute;
    inset: -6px -4px;
  }
  input {
    flex: 1;
    min-width: 0;
    border: 0;
    outline: 0;
    background: none;
    font: inherit;
    font-size: 16px;
    color: var(--ink);
  }
  /* Das × daneben leert und schließt. */
  .slim input::-webkit-search-cancel-button {
    display: none;
  }
</style>
