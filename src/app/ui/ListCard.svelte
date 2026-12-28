<script lang="ts" generics="T">
import type { Snippet } from 'svelte';
import { HL } from '../../i18n/de';
import Parts from './Parts.svelte';

// Karte mit einer Liste, die sich ausklappen lässt: zuerst fünf Zeilen, dann „Alle 12 zeigen“ (Verlauf, „In Workouts“).
interface Props {
  title: string;
  hint?: string;
  /** Zeile darunter, die auffallen soll. */
  news?: string;
  items: readonly T[];
  id: (item: T) => string;
  /** Diese Zeile ist immer zu sehen, auch wenn sie weiter hinten steht. */
  current?: string | undefined;
  row: Snippet<[T]>;
  /** Zwischen Titel und Liste, etwa ein Diagramm. */
  top?: Snippet;
}
let { title, hint, news, items, id, current, row, top }: Props = $props();

const FIRST = 5;
let all = $state(false);
const shown = $derived(
  all || (current !== undefined && items.findIndex((x) => id(x) === current) >= FIRST) ? items : items.slice(0, FIRST),
);
</script>

{#if items.length}
  <section class="card">
    <h2>{title}</h2>
    {#if hint}<p class="hint">{hint}</p>{/if}
    {#if news}<p class="news"><Parts text={news} /></p>{/if}
    {@render top?.()}
    <div class="rows">
      {#each shown as x (id(x))}{@render row(x)}{/each}
    </div>
    {#if shown.length < items.length}<button class="all" onclick={() => (all = true)}>{HL.showAll(items.length)}</button>{/if}
  </section>
{/if}

<style>
  h2 {
    margin: 0;
    font-size: 18px;
    font-weight: 750;
  }
  .hint {
    margin: 2px 0 0;
    font-size: 13px;
    color: var(--ink2);
  }
  .news {
    margin: 8px 0 0;
    font-size: 14px;
    font-weight: 650;
  }
  .rows {
    margin-top: 8px;
  }
  .all {
    width: 100%;
    min-height: 48px;
    font-size: 14px;
    font-weight: 750;
    color: var(--acc-ink);
    border-top: 1px solid var(--line);
  }
</style>
