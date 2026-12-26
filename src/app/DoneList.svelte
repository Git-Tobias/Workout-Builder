<script lang="ts">
import type { Load } from '../core/timer/model';
import type { DoneEntry } from '../core/workout/balance';
import { signedKg } from '../core/workout/used-load';
import { amountOf, DA, doneName, rampLabel } from '../i18n/de';

// Was je Übung geschafft ist (E-205): „45 Front Squat“, „74 Push-up statt 80“, bei Max „≈ 64“, mit der Last „50 kg statt
// 60 kg“ (E-213). In Danach und im Ergebnis.
let { rows }: { rows: readonly DoneEntry[] } = $props();

const changed = (r: DoneEntry) => r.loads.some((l) => signedKg(l.load) !== signedKg(l.plan));
/** Eine Last oder die je Runde (E-262). */
const label = (loads: readonly (Load | undefined)[]) => rampLabel(loads.flatMap((l) => l ?? []));
/** „BW“ allein steht nur da, wenn etwas anderes geplant war. */
const loadText = (r: DoneEntry) =>
  r.loads.some((l) => l.load?.kg !== undefined) || changed(r) ? label(r.loads.map((l) => l.load)) : undefined;
const planText = (r: DoneEntry) => (changed(r) ? label(r.loads.map((l) => l.plan)) : undefined);
</script>

<span class="rows">
  {#each rows as r (r.entry.id)}
    <span>
      <b>{r.guessed ? '≈ ' : ''}{amountOf(r.entry.measure, r.done)}</b>
      {doneName(r.entry)}
      {#if r.done !== r.full}<small>{DA.insteadOf(amountOf(r.entry.measure, r.full))}</small>{/if}
      {#if loadText(r)}· <b>{loadText(r)}</b>{/if}
      {#if planText(r)}<small>{DA.insteadOf(planText(r) ?? '')}</small>{/if}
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
  /* „2 × 20 kg“ bleibt zusammen, umgebrochen wird am Punkt davor (P-12). */
  b {
    font-weight: 750;
    white-space: nowrap;
  }
  small {
    font-size: 13px;
    color: var(--ink2);
    white-space: nowrap;
  }
</style>
