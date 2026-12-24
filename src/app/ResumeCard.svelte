<script lang="ts">
import { ED, T } from '../i18n/de';
import type { Resumable } from './resumable';
import ConfirmSheet from './ui/ConfirmSheet.svelte';

interface Props extends Resumable {
  onresume: () => void;
  ondiscard: () => void;
}
let { workout, done, onresume, ondiscard }: Props = $props();
let discarding = $state(false);
</script>

<section class="card resume" aria-labelledby="resume-title">
  <h2 id="resume-title">{done ? T.unsaved : T.running}</h2>
  <p>{workout.name || ED.untitled}</p>
  <div class="row">
    <button class="pill outline danger" onclick={() => (discarding = true)}>{T.discard}</button>
    <button class="pill solid" onclick={onresume}>{done ? T.rate : T.resume}</button>
  </div>
</section>

{#if discarding}
  <ConfirmSheet
    title={done ? T.discardTitle : T.discardRunning}
    text={T.discardAsk}
    confirmLabel={T.discard}
    onconfirm={ondiscard}
    onclose={() => (discarding = false)}
  />
{/if}

<style>
  .resume {
    display: flex;
    flex-direction: column;
    gap: 12px;
    background: var(--acc-soft);
    color: var(--acc-ink);
  }
  h2 {
    margin: 0;
    font-size: 22px;
    font-weight: 750;
  }
  p {
    margin: 0;
  }
  .row {
    display: flex;
    gap: 10px;
  }
  .pill {
    flex: 1;
  }
</style>
