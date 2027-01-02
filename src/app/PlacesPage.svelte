<script lang="ts">
import { EX, PLACES, placeSummary } from '../i18n/de';
import { equipment } from './equipment.svelte';
import { readName } from './read-name';
import { router } from './router.svelte';
import BackBar from './ui/BackBar.svelte';
import Icon from './ui/Icon.svelte';
import InputSheet from './ui/InputSheet.svelte';
import LinkRow from './ui/LinkRow.svelte';

// Orte und Equipment (E-154, Entwurf OE-Orte): Liste der Orte, neuen (leeren) Ort anlegen.
let creating = $state(false);

async function create(name: string) {
  const loc = await equipment.create(name.trim());
  creating = false;
  router.go({ tab: 'profil', view: 'ort', id: loc.id });
}
</script>

<main class="page">
  <BackBar backLabel={EX.back} title={PLACES.title} onback={() => router.back({ tab: 'profil', view: 'main' })} />
  <h1>{PLACES.title}</h1>
  <p class="page-sub">{PLACES.sub}</p>
  {#if equipment.status === 'loading'}
    <p class="card note">…</p>
  {:else if equipment.data.locations.length}
    <section class="card list">
      {#each equipment.data.locations as l (l.id)}
        <LinkRow
          title={l.name}
          sub={placeSummary(l)}
          onclick={() => router.go({ tab: 'profil', view: 'ort', id: l.id })}
        />
      {/each}
    </section>
  {:else}
    <p class="card note">{PLACES.empty}</p>
  {/if}
  <div class="actions">
    <button class="pill solid" onclick={() => (creating = true)}>
      <Icon name="plus" />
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
  .page-sub {
    margin-top: -6px;
  }
  .note {
    line-height: 1.4;
  }
  .actions .pill {
    width: 100%;
  }
</style>
