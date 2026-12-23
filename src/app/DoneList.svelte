<script lang="ts">
import type { DoneEntry } from '../core/workout/balance';
import { amountOf, DA, sidedName } from '../i18n/de';

// Was je Übung geschafft ist (E-205): „45 Front Squat“, „74 Push-up statt 80“, bei Max „≈ 64“. In Danach und im Ergebnis.
let { rows }: { rows: readonly DoneEntry[] } = $props();
</script>

<span class="rows">
  {#each rows as r (r.entry.id)}
    <span>
      <b>{r.guessed ? '≈ ' : ''}{amountOf(r.entry.measure, r.done)}</b>
      {sidedName(r.entry)}
      {#if r.done !== r.full}<small>{DA.insteadOf(amountOf(r.entry.measure, r.full))}</small>{/if}
    </span>
  {/each}
</span>

<style>
  .rows {
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 4px;
    font-size: 14px;
    overflow-wrap: anywhere;
  }
  b {
    font-weight: 750;
  }
  small {
    font-size: 13px;
    color: var(--ink2);
    white-space: nowrap;
  }
</style>
