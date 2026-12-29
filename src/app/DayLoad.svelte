<script lang="ts">
import type { DayLoad } from '../core/calendar/volume';
import { CAL, PROG } from '../i18n/de';
import LoadBar from './ui/LoadBar.svelte';

// Belastung eines Tages als Balken mit Zahl (E-214): in Planen und beim Umplanen. Darunter, was darin fehlt (B-315).
interface Props extends DayLoad {
  /** Höchster Wert der Woche: alle Tage im selben Maßstab. */
  scale: number;
}
let { done, planned, unrated, scale }: Props = $props();
const text = $derived(CAL.dayLoad(done, planned));
</script>

{#if text}<div class="load"><LoadBar {done} {planned} {scale} /><span class="sr">{CAL.dayLoadSpoken(text)}</span><span aria-hidden="true">{text}</span></div>{/if}
{#if unrated}<div class="gap">{PROG.unrated(unrated)}</div>{/if}

<style>
  .load {
    display: grid;
    grid-template-columns: 1fr minmax(48px, auto);
    align-items: center;
    gap: 8px;
  }
  .load,
  .gap {
    font-size: 12px;
    font-weight: 700;
    text-align: right;
    color: var(--ink2);
  }
</style>
