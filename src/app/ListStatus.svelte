<script lang="ts">
import { LIB } from '../i18n/de';

// Unter Suche und Filter: wie viele Treffer, daneben „Zurücksetzen“; ohne Treffer eine Karte mit dem Grund.
// `data-hits` findet der feste Kopf (ui/PageHead).
interface Props {
  /** „18 von 45 Workouts“; fehlt ohne Suche und Filter. */
  count?: string | undefined;
  /** Nichts gefunden: dieser Satz statt der Zahl. */
  none?: string | undefined;
  /** Was die Taste zurücksetzt, ausgeschrieben. */
  reset: string;
  /** Fehlt, wenn es nichts zurückzusetzen gibt. */
  onreset?: (() => void) | undefined;
}
let { count, none, reset, onreset }: Props = $props();
</script>

{#if none}
  <div class="card empty">
    <p data-hits>{none}</p>
    {#if onreset}<button class="pill outline" onclick={onreset}>{reset}</button>{/if}
  </div>
{:else if count}
  <div class="status">
    <p data-hits>{count}</p>
    <button class="chip act" aria-label={reset} onclick={onreset}>{LIB.reset}</button>
  </div>
{/if}

<style>
  p {
    margin: 0;
    color: var(--ink2);
  }
  .status {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }
  .status p {
    font-size: 13px;
  }
  .empty {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .empty p {
    font-size: 14px;
  }
</style>
