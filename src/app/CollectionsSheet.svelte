<script lang="ts">
import type { Collection } from '../core/workout/collection';
import { COLL, LIB } from '../i18n/de';
import CollectionName from './CollectionName.svelte';
import { collections } from './collections.svelte';
import Icon from './ui/Icon.svelte';
import LinkRow from './ui/LinkRow.svelte';
import Sheet from './ui/Sheet.svelte';

// Blatt „Eigene Sammlungen“ (E-272): anlegen, umbenennen, löschen. Was hineinkommt, wählt man am Workout.
let { onclose }: { onclose: () => void } = $props();

let editing = $state.raw<Collection | undefined>();
let creating = $state(false);
</script>

<Sheet title={COLL.own} {onclose}>
  {#if collections.list.length}
    <div>
      {#each collections.list as c (c.id)}
        <LinkRow title={c.name} value={COLL.size(c.workouts.length)} onclick={() => (editing = c)} />
      {/each}
    </div>
  {:else}
    <p>{COLL.none}</p>
  {/if}
  <button class="pill outline" onclick={() => (creating = true)}><Icon name="plus" />{COLL.create}</button>
  <button class="pill solid" onclick={onclose}>{LIB.done}</button>
</Sheet>
{#if editing}<CollectionName collection={editing} onclose={() => (editing = undefined)} />{/if}
{#if creating}<CollectionName onclose={() => (creating = false)} />{/if}

<style>
  p {
    margin: 0;
    color: var(--ink2);
  }
</style>
