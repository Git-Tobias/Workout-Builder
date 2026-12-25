<script lang="ts">
import { failure, TEST } from '../i18n/de';
import { testDataStore } from './test-data.svelte';
import ConfirmSheet from './ui/ConfirmSheet.svelte';

// Karte „Testdaten“ im Profil (E-241): alles zum Ausprobieren auf einmal laden und wieder entfernen.
let asking = $state(false);
let busy = $state(false);
let error = $state('');

async function run(action: () => Promise<void>, failed: string) {
  if (busy) return;
  busy = true;
  error = '';
  try {
    await action();
    asking = false;
  } catch (e) {
    error = failure(failed, e);
  } finally {
    busy = false;
  }
}
</script>

<section class="card">
  <h2>{TEST.title}</h2>
  {#if testDataStore.data}
    <p>{TEST.loaded(testDataStore.data)}</p>
    <button class="pill outline" onclick={() => (asking = true)}>{TEST.remove}</button>
  {:else}
    <p>{TEST.hint}</p>
    <button class="pill outline" disabled={busy || !testDataStore.ready} onclick={() => run(() => testDataStore.add(), TEST.loadError)}>
      {busy ? TEST.loading : TEST.load}
    </button>
  {/if}
  {#if error && !asking}<p class="error" role="alert">{error}</p>{/if}
</section>

{#if asking}
  <ConfirmSheet
    title={TEST.removeTitle}
    text={TEST.removeText}
    confirmLabel={TEST.removeConfirm}
    {error}
    onconfirm={() => run(() => testDataStore.remove(), TEST.removeError)}
    onclose={() => (asking = false)}
  />
{/if}

<style>
  .card {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  h2 {
    margin: 0;
    font-size: 18px;
    font-weight: 750;
  }
  p:not(.error) {
    margin: 0;
    color: var(--ink2);
  }
</style>
