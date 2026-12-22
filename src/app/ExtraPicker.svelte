<script lang="ts">
import { EXTRA_TYPES, type ExtraType } from '../core/equipment/extra';
import { EQ, EXTRA_HINT, EXTRA_LABEL } from '../i18n/de';

// „Als Zusatz“ (E-161, E-164): je Zusatz-Art eine Zeile mit Haken und Beispiel, mehrere wählbar.
interface Props {
  selected: readonly ExtraType[];
  /** Ohne Gewichte wirkt kein Zusatz: Hinweis, sobald einer gewählt ist. */
  noWeights?: boolean;
  ontoggle: (t: ExtraType) => void;
}
let { selected, noWeights = false, ontoggle }: Props = $props();
</script>

<p class="hint">{EQ.asExtraIntro}</p>
{#if noWeights && selected.length}<p class="warn">{EQ.asExtraNoWeights}</p>{/if}
<div class="list" role="group" aria-label={EQ.asExtra}>
  {#each EXTRA_TYPES as t (t)}
    {@const on = selected.includes(t)}
    <button class="row" aria-pressed={on} onclick={() => ontoggle(t)}>
      <span class="box" aria-hidden="true">{#if on}✓{/if}</span>
      <span class="text"><b>{EXTRA_LABEL[t]}</b><small>{EXTRA_HINT[t]}</small></span>
    </button>
  {/each}
</div>

<style>
  /* Wie RadioList, mit Haken statt Punkt (Mehrfachauswahl). */
  .list {
    border: 1px solid var(--line);
    border-radius: 24px;
    padding: 0 16px;
  }
  .row {
    width: 100%;
    min-height: 56px;
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 8px 0;
    text-align: left;
    border-bottom: 1px solid var(--line);
  }
  .row:last-child {
    border-bottom: 0;
  }
  .box {
    flex: none;
    width: 24px;
    height: 24px;
    display: grid;
    place-items: center;
    border-radius: 50%;
    border: 2px solid var(--line2);
    font-size: 14px;
    font-weight: 800;
  }
  .row[aria-pressed="true"] .box {
    border-color: var(--acc);
    background: var(--acc);
    color: var(--on-acc);
  }
  .text {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  b {
    font-size: 16px;
    font-weight: 750;
  }
  small {
    font-size: 14px;
    color: var(--ink2);
  }
  .hint,
  .warn {
    margin: 0;
    font-size: 14px;
    color: var(--ink2);
  }
  .warn {
    padding: 8px 12px;
    border-radius: var(--r-inner);
    background: var(--warn-bg);
    color: var(--warn-fg);
  }
</style>
