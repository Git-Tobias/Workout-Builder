<script lang="ts">
import { EX, PLACES, placeSummary } from '../i18n/de';
import { equipment } from './equipment.svelte';
import { router } from './router.svelte';
import BackBar from './ui/BackBar.svelte';
import InputSheet from './ui/InputSheet.svelte';
import LinkRow from './ui/LinkRow.svelte';

// Orte (Entwurf O-Orte, Doku 14, E-151): Liste mit aktivem Ort, neuen Ort anlegen.
let creating = $state(false);

const readName = (t: string) =>
  t.trim() && t.trim().length <= 40 ? { ok: true as const } : { ok: false as const, error: PLACES.nameInvalid };

async function create(name: string) {
  const loc = await equipment.create(name.trim());
  creating = false;
  router.go({ tab: 'profil', view: 'ort', id: loc.id });
}
</script>

<main class="page">
  <BackBar backLabel={EX.back} onback={() => router.back({ tab: 'profil', view: 'main' })} />
  <h1>{PLACES.title}</h1>
  <p class="page-sub">{PLACES.sub}</p>
  {#if equipment.status === 'loading'}
    <p class="card note">…</p>
  {:else if equipment.data.places.length}
    <section class="card list">
      {#each equipment.data.places as l (l.id)}
        <LinkRow
          title={l.name}
          badge={l.id === equipment.data.activeId ? PLACES.active : undefined}
          sub={placeSummary(l.gear, l.rules.length)}
          onclick={() => router.go({ tab: 'profil', view: 'ort', id: l.id })}
        />
      {/each}
    </section>
    <p class="hint">{PLACES.hint}</p>
  {:else}
    <p class="card note">{PLACES.empty}</p>
  {/if}
  <div class="actions">
    <button class="pill solid" onclick={() => (creating = true)}>
      <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" /></svg>
      {PLACES.create}
    </button>
  </div>
</main>

{#if creating}
  <InputSheet
    title={PLACES.create}
    label={PLACES.name}
    placeholder={PLACES.namePlaceholder}
    value=""
    read={readName}
    onsave={create}
    onclose={() => (creating = false)}
  />
{/if}

<style>
  h1 {
    margin: 0;
    font-size: 30px;
    font-weight: 800;
    line-height: 1.1;
  }
  .page-sub {
    margin-top: -6px;
  }
  .list {
    padding-top: 4px;
    padding-bottom: 4px;
  }
  .note {
    margin: 0;
    font-size: 14px;
    color: var(--ink2);
    line-height: 1.4;
  }
  .hint {
    margin: 0;
    font-size: 13px;
    color: var(--ink2);
    line-height: 1.4;
  }
  .actions .pill {
    width: 100%;
  }
</style>
