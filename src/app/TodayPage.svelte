<script lang="ts">
import type { Workout } from '../core/timer/model';
import { NAV, TODAY } from '../i18n/de';
import ResumeCard from './ResumeCard.svelte';
import { router } from './router.svelte';

interface Props {
  resumable: Workout | undefined;
  onresume: () => void;
  ondiscard: () => void;
}
let { resumable, onresume, ondiscard }: Props = $props();

const date = new Intl.DateTimeFormat('de-DE', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());
</script>

<main class="page">
  <h1 class="page-title">{NAV.today}</h1>
  <p class="page-sub">{date}</p>
  {#if resumable}<ResumeCard workout={resumable} {onresume} {ondiscard} />{/if}
  <section class="card empty">
    <h2>{TODAY.nothingPlanned}</h2>
    <p>{TODAY.planningSoon}</p>
    <button class="pill solid" onclick={() => router.go({ tab: 'start', view: 'main' })}>{TODAY.choose}</button>
  </section>
</main>

<style>
  .empty {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  h2 {
    margin: 0;
    font-size: 22px;
    font-weight: 750;
  }
  p {
    margin: 0;
    font-size: 14px;
    line-height: 1.4;
    color: var(--ink2);
  }
</style>
