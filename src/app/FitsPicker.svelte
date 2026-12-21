<script lang="ts">
import { isOwnKind, type Kind, type OwnKind } from '../core/library/exercise';
import { EQ, kindLabel } from '../i18n/de';
import { EQUIPMENT_GROUPS, ownChips } from './gear-kinds';

// „Nutzbar als“ als Mehrfachauswahl (E-152, E-164, E-165): Übungsarten in drei Gruppen, dazu eigenes Equipment aller
// Orte unter seinem Namen. Gewählt = Fläche + Haken.
interface Props {
  selected: readonly Kind[];
  /** Eigene Art von Standard-Equipment bzw. der eigene Name: immer gewählt, nicht abwählbar. */
  locked?: Kind | undefined;
  /** Eigenes Equipment aller Orte (E-165). */
  own: readonly OwnKind[];
  ontoggle: (e: Kind) => void;
  /** Eigenes Equipment: gesperrt ist sein Name, auch wenn er Standard-Equipment ist (E-166). */
  ownGear?: boolean;
}
let { selected, locked, own, ontoggle, ownGear = false }: Props = $props();

const groups = $derived([
  ...EQUIPMENT_GROUPS.map((g) => ({ label: EQ.fitsGroup[g.id], items: g.items as readonly Kind[] })),
  // Eigenes: alle Namen, dazu jede gespeicherte Wahl, damit sie abwählbar bleibt (B-078).
  ...(() => {
    const items = ownChips(locked, own, selected);
    return items.length ? [{ label: EQ.fitsGroup.own, items }] : [];
  })(),
]);
</script>

<p class="hint">{EQ.fitsIntro}</p>
<div role="group" aria-label={EQ.fits}>
  {#each groups as g (g.label)}
    <span class="lbl">{g.label}</span>
    <div class="choices">
      {#each g.items as e (e)}
        {@const on = e === locked || selected.includes(e)}
        <button class="chip" aria-pressed={on} disabled={e === locked} onclick={() => ontoggle(e)}>
          {#if on}<span class="tick" aria-hidden="true">✓</span>{/if}{kindLabel(e)}
        </button>
      {/each}
    </div>
  {/each}
</div>
{#if locked}<p class="hint">{ownGear || isOwnKind(locked) ? EQ.fitsLockedOwn : EQ.fitsLocked(kindLabel(locked))}</p>{/if}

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
