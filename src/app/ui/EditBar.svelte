<script lang="ts">
import { EX } from '../../i18n/de';
import { router } from '../router.svelte';
import ConfirmSheet from './ConfirmSheet.svelte';
import { stuck } from './stuck';

// Kopfzeile der Formulare: Abbrechen · Titel · Speichern, beim Scrollen immer da (E-346). Gilt eine Änderung erst mit „Speichern“, geht sie nie mit einem
// Tipp verloren: Abbrechen und Zurück fragen dann erst nach (E-249).
interface Props {
  title: string;
  /** Gibt es Ungespeichertes? */
  changed: boolean;
  /** Speichern geht gerade nicht: läuft schon oder noch nichts geladen. */
  busy?: boolean;
  oncancel: () => void;
  onsave: () => void;
}
let { title, changed, busy = false, oncancel, onsave }: Props = $props();

let asking = $state(false);
const ask = () => {
  asking = true;
};
$effect(() => (changed ? router.open({ close: ask, stays: true }) : undefined));
</script>

<header class="topbar" {@attach stuck()}>
  <button class="head-link cancel" onclick={() => (changed ? ask() : oncancel())}>{EX.cancel}</button>
  <h1>{title}</h1>
  <button class="head-link" disabled={busy} onclick={onsave}>{EX.save}</button>
</header>

{#if asking}
  <ConfirmSheet title={EX.discardTitle} text={EX.discardAsk} confirmLabel={EX.discardYes} onconfirm={oncancel} onclose={() => (asking = false)} />
{/if}

<style>
  header {
    display: grid;
    grid-template-columns: auto 1fr auto;
    align-items: center;
  }
  .cancel {
    font-weight: 600;
    color: var(--ink);
  }
  h1 {
    margin: 0;
    font-size: 16px;
    font-weight: 750;
    text-align: center;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
</style>
