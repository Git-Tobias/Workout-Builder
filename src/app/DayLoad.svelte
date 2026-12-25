<script lang="ts">
import { CAL } from '../i18n/de';
import LoadBar from './ui/LoadBar.svelte';

// Belastung eines Tages als Balken mit Zahl (E-214): in Planen und beim Umplanen.
interface Props {
  done: number;
  planned: number;
  /** Höchster Wert der Woche: alle Tage im selben Maßstab. */
  scale: number;
}
let { done, planned, scale }: Props = $props();
const text = $derived(CAL.dayLoad(done, planned));
</script>

<div class="load"><LoadBar {done} {planned} {scale} /><span class="sr">{CAL.dayLoadSpoken(text)}</span><span aria-hidden="true">{text}</span></div>

<style>
  .load {
    display: grid;
    grid-template-columns: 1fr minmax(48px, auto);
    align-items: center;
    gap: 8px;
    font-size: 12px;
    font-weight: 700;
    text-align: right;
    color: var(--ink2);
  }
</style>
