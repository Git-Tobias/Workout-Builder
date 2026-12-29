<script lang="ts">
import type { Snippet } from 'svelte';
import type { ByRange } from '../core/calendar/sets';
import { RANGES } from '../core/rules/ranges';
import { num, PROG, RANGE_LABEL } from '../i18n/de';
import Icon from './ui/Icon.svelte';
import Parts from './ui/Parts.svelte';

// Zeile unter einem Diagramm je Woche (E-324): der Zeitraum oder die gewählte Woche, an derselben Stelle und in derselben Form.
interface Props {
  title: string;
  /** Angaben mit „·“ dazwischen. */
  facts: string;
  /** Sätze je Bereich, auch die 0: Genau die sucht man. */
  sets?: ByRange | undefined;
  /** Workouts, deren Sätze darin fehlen. */
  missing?: number | undefined;
  /** Nur bei einer gewählten Woche: zurück zum Zeitraum. */
  onclear?: (() => void) | undefined;
  /** Fragezeichen, solange keine Woche gewählt ist. */
  help?: Snippet;
}
let { title, facts, sets, missing = 0, onclear, help }: Props = $props();

let line = $state<HTMLElement | undefined>();
/** Das × verschwindet mit der Wahl; der Fokus bleibt bei ihrer Woche im Diagramm darüber (P-38). */
function clear() {
  line?.parentElement?.querySelector<HTMLElement>('.weeks [aria-checked="true"]')?.focus({ preventScroll: true });
  onclear?.();
}
</script>

<div class="line" aria-live="polite" bind:this={line}>
  <div class="top">
    <p><b>{title}</b> <Parts text={facts} /></p>
    {#if onclear}<button aria-label={PROG.wholeSpan} onclick={clear}><Icon name="close" size={16} /></button>{:else}{@render help?.()}{/if}
  </div>
  {#if sets}
    <ul>
      {#each RANGES as r (r)}
        <li class={{ zero: !sets[r] }}><strong><i style:background="var(--range-{r})"></i>{num(sets[r])}</strong><small>{RANGE_LABEL[r]}</small></li>
      {/each}
    </ul>
  {/if}
  {#if missing}<p class="missing">{PROG.missingSets(missing)}</p>{/if}
</div>

<style>
  .line {
    margin-top: 10px;
  }
  .top {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 24px;
  }
  p {
    margin: 0;
    font-size: 13px;
    color: var(--ink2);
  }
  b {
    margin-right: 4px;
    font-size: 14px;
    font-weight: 750;
    color: var(--ink);
    white-space: nowrap;
  }
  /* Sichtbar 24 px, Tippfläche 48 px. */
  button {
    position: relative;
    flex: none;
    width: 24px;
    height: 24px;
    margin-left: auto;
    display: grid;
    place-items: center;
    padding: 0;
    border-radius: 99px;
    background: var(--chip);
    color: var(--ink);
  }
  button::after {
    content: "";
    position: absolute;
    inset: -12px;
  }
  ul {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 4px;
    margin: 6px 0 0;
    padding: 0;
    list-style: none;
  }
  li {
    display: flex;
    flex-direction: column;
    gap: 1px;
  }
  strong {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 18px;
    line-height: 22px;
    font-weight: 800;
  }
  small {
    font-size: 12px;
    font-weight: 650;
  }
  i {
    width: 10px;
    height: 10px;
    border-radius: 3px;
  }
  .zero strong {
    font-weight: 500;
    color: var(--ink2);
  }
  .missing {
    margin-top: 8px;
    font-size: 12px;
  }
</style>
