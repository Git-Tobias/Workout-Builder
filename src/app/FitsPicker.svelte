<script lang="ts">
import type { Equipment } from '../core/library/exercise';
import { EQ, EQUIPMENT_LABEL } from '../i18n/de';
import { EQUIPMENT_GROUPS } from './gear-kinds';

// „Nutzbar als“ als Mehrfachauswahl (E-152, E-164): Übungsarten in drei Gruppen. Gewählt = Fläche + Haken.
interface Props {
  selected: readonly Equipment[];
  /** Eigene Art von eingebautem Equipment: immer gewählt, nicht abwählbar. */
  locked?: Equipment | undefined;
  ontoggle: (e: Equipment) => void;
}
let { selected, locked, ontoggle }: Props = $props();
</script>

<p class="hint">{EQ.fitsIntro}</p>
<div role="group" aria-label={EQ.fits}>
  {#each EQUIPMENT_GROUPS as g (g.id)}
    <span class="lbl">{EQ.fitsGroup[g.id]}</span>
    <div class="choices">
      {#each g.items as e (e)}
        {@const on = e === locked || selected.includes(e)}
        <button class="chip" aria-pressed={on} disabled={e === locked} onclick={() => ontoggle(e)}>
          {#if on}<span class="tick" aria-hidden="true">✓</span>{/if}{EQUIPMENT_LABEL[e]}
        </button>
      {/each}
    </div>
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
  /* Wie die Feld-Beschriftung im Anlegen-Blatt. */
  /* Gruppen deutlich weiter voneinander als Chip-Zeilen (Nähe, Gestalt). */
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
