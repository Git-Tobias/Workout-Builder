<script lang="ts">
import { LIB } from '../i18n/de';
import type { FilterGroup } from './filter-groups';
import TermsHelp from './help/TermsHelp.svelte';
import Sheet from './ui/Sheet.svelte';

// Blatt „Filter“ (E-244): alle Filter der Liste auf einen Blick, jede Wahl wirkt sofort. Die Taste unten nennt die Treffer.
interface Props {
  groups: readonly FilterGroup[];
  /** „18 Workouts zeigen“. */
  show: string;
  error: string;
  /** Fehlt, wenn nichts gewählt ist. */
  onreset?: (() => void) | undefined;
  onclose: () => void;
}
let { groups, show, error, onreset, onclose }: Props = $props();
</script>

<Sheet title={LIB.filters} {onclose}>
  {#each groups as g (g.title)}
    <section>
      <div class="top">
        <div class="titled"><h3>{g.title}</h3>{#if g.help}<TermsHelp title={g.title} {...g.help} />{/if}</div>
        {#if g.action}<button class="chip act" aria-label={g.action.name} onclick={g.action.run}>{g.action.label}</button>{/if}
      </div>
      <div class="options" role="group" aria-label={g.title}>
        {#each g.options as o (o.key)}
          <button class="chip" aria-pressed={o.on} aria-label={o.active} disabled={!o.on && !o.leads()} onclick={o.pick}>{o.label}</button>
        {/each}
      </div>
      {#if g.hint}<p>{g.hint}</p>{/if}
    </section>
  {/each}
  {#if error}<p class="error" role="alert">{error}</p>{/if}
  <div class="sheetfoot">
    {#if onreset}<button class="chip act" onclick={onreset}>{LIB.reset}</button>{/if}
    <button class="pill solid" onclick={onclose}>{show}</button>
  </div>
</Sheet>

<style>
  section {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding-bottom: 8px;
  }
  .top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }
  .options {
    display: flex;
    flex-wrap: wrap;
    gap: 16px 8px;
    padding: 4px 0;
  }
  p {
    margin: 0;
  }
  section p {
    font-size: 13px;
    color: var(--ink2);
  }
  .chip.act {
    flex: none;
  }
  /* „102 Übungen zeigen“ passt so auch bei 360 px in eine Zeile (P-12). */
  .solid {
    flex: 1;
    padding: 0 12px;
  }
</style>
