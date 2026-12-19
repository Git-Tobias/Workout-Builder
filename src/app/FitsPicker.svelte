<script lang="ts">
import { EQUIPMENT, type Equipment } from '../core/library/exercise';
import { EQ, EQUIPMENT_LABEL } from '../i18n/de';

// „Passt zu Übungen mit“ als Mehrfachauswahl (E-152): Anlegen-Blatt und Equipment-Seite. Gewählt = Fläche + Haken.
interface Props {
  selected: readonly Equipment[];
  /** Eigene Art von eingebautem Equipment: immer gewählt, nicht abwählbar. */
  locked?: Equipment | undefined;
  ontoggle: (e: Equipment) => void;
}
let { selected, locked, ontoggle }: Props = $props();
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
  .hint {
    margin: 0;
    font-size: 14px;
    color: var(--ink2);
  }
</style>
