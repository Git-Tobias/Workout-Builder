<script lang="ts">
import { EXTRA_TYPES, type ExtraType } from '../core/equipment/extra';
import { EQUIPMENT, type Equipment } from '../core/library/exercise';
import { EQ, EQUIPMENT_LABEL, EXTRA_LABEL } from '../i18n/de';

// „Nutzbar als“ als Mehrfachauswahl (E-152): Anlegen-Blatt und Equipment-Seite. Gewählt = Fläche + Haken.
// Darunter „Als Zusatz“ (E-161): dient bei Körpergewichtsübungen zusätzlich als dieser Zusatz.
interface Props {
  selected: readonly Equipment[];
  /** Eigene Art von eingebautem Equipment: immer gewählt, nicht abwählbar. */
  locked?: Equipment | undefined;
  ontoggle: (e: Equipment) => void;
  extras: readonly ExtraType[];
  onextra: (t: ExtraType) => void;
}
let { selected, locked, ontoggle, extras, onextra }: Props = $props();
</script>

<div class="choices" role="group" aria-label={EQ.fits}>
  {#each EQUIPMENT as e (e)}
    {@const on = e === locked || selected.includes(e)}
    <button class="chip" aria-pressed={on} disabled={e === locked} onclick={() => ontoggle(e)}>
      {#if on}<span class="tick" aria-hidden="true">✓</span>{/if}{EQUIPMENT_LABEL[e]}
    </button>
  {/each}
</div>
{#if locked}<p class="hint">{EQ.fitsLocked(EQUIPMENT_LABEL[locked])}</p>{/if}

<span class="lbl">{EQ.asExtra}</span>
<div class="choices" role="group" aria-label={EQ.asExtra}>
  {#each EXTRA_TYPES as t (t)}
    {@const on = extras.includes(t)}
    <button class="chip" aria-pressed={on} onclick={() => onextra(t)}>
      {#if on}<span class="tick" aria-hidden="true">✓</span>{/if}{EXTRA_LABEL[t]}
    </button>
  {/each}
</div>
<p class="hint">{EQ.asExtraHint}</p>

<style>
  .choices {
    display: flex;
    flex-wrap: wrap;
    gap: 16px 8px;
    padding: 8px 0;
  }
  .tick {
    margin-right: 4px;
  }
  .chip:disabled {
    opacity: 1;
    cursor: default;
  }
  /* Wie die Feld-Beschriftung im Anlegen-Blatt. */
  .lbl {
    display: block;
    margin-top: 16px;
    font-size: 13px;
    font-weight: 750;
    color: var(--ink2);
  }
  .hint {
    margin: 0;
    font-size: 14px;
    color: var(--ink2);
  }
</style>
