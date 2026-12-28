<script lang="ts">
import { NEXT } from '../i18n/de';
import NextHelp from './help/NextHelp.svelte';

// „Nächstes Mal“ (E-288): alle Vorschläge auf einer Karte. Je Zeile höchstens einer gewählt, noch ein Tipp nimmt ihn zurück.
export interface NextRow {
  readonly key: string;
  readonly name: string;
  readonly now: string;
  /** „zum 2. Mal zu leicht“ (E-295). */
  readonly again?: string;
  readonly options: readonly { readonly key: string; readonly label: string }[];
}
interface Props {
  rows: readonly NextRow[];
  chosen: (key: string) => boolean;
  onchoose: (row: NextRow, key: string) => void;
}
let { rows, chosen, onchoose }: Props = $props();
</script>

<section class="card">
  <div class="head"><h2>{NEXT.title}</h2><NextHelp /><span>{NEXT.onlyChosen}</span></div>
  {#each rows as row (row.key)}
    <div class="row" role="group" aria-label={NEXT.of(row.name)}>
      <div class="what"><b>{row.name}</b><small>{row.now}</small>{#if row.again}<small class="again">{row.again}</small>{/if}</div>
      <div class="options">
        {#each row.options as o (o.key)}
          <button class="option" aria-pressed={chosen(o.key)} onclick={() => onchoose(row, o.key)}>{o.label}</button>
        {/each}
      </div>
    </div>
  {/each}
  {#if rows.length > 1}<p class="hint">{NEXT.oneOnly}</p>{/if}
</section>

<style>
  .card {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .head {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .head span {
    margin-left: auto;
  }
  h2 {
    margin: 0;
    font-size: 16px;
    font-weight: 800;
  }
  /* Reicht der Platz nicht, stehen die Tasten unter dem Namen. */
  .row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    padding-top: 12px;
    border-top: 1px solid var(--line);
  }
  .what {
    flex: 1 1 96px;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .what b {
    font-size: 16px;
    font-weight: 800;
  }
  .head span,
  small,
  .hint {
    font-size: 13px;
    color: var(--ink2);
  }
  .hint {
    margin: 0;
  }
  .again {
    font-weight: 750;
  }
  .options {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .option {
    min-height: 48px;
    padding: 0 14px;
    border-radius: 999px;
    background: var(--chip);
    font-size: 14px;
    font-weight: 750;
    white-space: nowrap;
  }
  .option[aria-pressed="true"] {
    background: var(--acc);
    color: var(--on-acc);
  }
</style>
