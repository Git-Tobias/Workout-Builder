<script lang="ts">
import type { Volume } from '../core/calendar/volume';
import { CAL } from '../i18n/de';
import LoadHelp from './help/LoadHelp.svelte';
import LoadBar from './ui/LoadBar.svelte';

// Belastung der Woche gegen den eigenen Schnitt (E-214), ohne Urteil. Die Zahlen stehen in den Kennzahlen darüber.
interface Props {
  volume: Volume;
  average: number | undefined;
}
let { volume, average }: Props = $props();
const total = $derived(volume.load + volume.planned.load);
</script>

{#if average && total}
  <section class="card">
    <div class="head">
      <div class="titled"><h2>{CAL.weekLoad}</h2><LoadHelp bar /></div>
      <span>{CAL.average(average)}</span>
    </div>
    <LoadBar done={volume.load} planned={volume.planned.load} {average} scale={Math.max(total, average * 1.25)} />
  </section>
{/if}

<style>
  section {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding-bottom: 20px;
  }
  .head {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: 2px 12px;
  }
  h2 {
    margin: 0;
    font-size: 16px;
    font-weight: 750;
  }
  .head > span {
    font-size: 13px;
    color: var(--ink2);
  }
</style>
