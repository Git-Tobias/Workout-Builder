<script lang="ts">
import type { Collection } from '../core/workout/collection';
import { COLL, EX, failure } from '../i18n/de';
import { collections } from './collections.svelte';
import ConfirmSheet from './ui/ConfirmSheet.svelte';
import InputSheet from './ui/InputSheet.svelte';

// Eigene Sammlung anlegen, umbenennen oder löschen (E-273).
interface Props {
  /** Fehlt bei einer neuen. */
  collection?: Collection | undefined;
  /** Kommt gleich in die neue Sammlung. */
  workoutId?: string | undefined;
  onclose: () => void;
}
let { collection, workoutId, onclose }: Props = $props();

let asking = $state(false);
let error = $state('');

async function save(name: string) {
  if (collection) await collections.rename(collection.id, name);
  else await collections.create(name, workoutId);
  onclose();
}

async function remove() {
  if (!collection) return;
  try {
    await collections.remove(collection.id);
    onclose();
  } catch (e) {
    error = failure(EX.saveError, e);
  }
}
</script>

<InputSheet
  title={collection ? COLL.change : COLL.create}
  label={COLL.name}
  placeholder={COLL.placeholder}
  value={collection?.name ?? ''}
  read={(text) => collections.readName(text, collection?.id)}
  onsave={save}
  {onclose}
>
  {#if collection}<button class="pill outline danger" onclick={() => (asking = true)}>{COLL.remove}</button>{/if}
</InputSheet>
{#if asking && collection}
  <ConfirmSheet
    title={COLL.remove}
    text={COLL.removeAsk(collection.name)}
    confirmLabel={EX.deleteYes}
    onconfirm={remove}
    onclose={() => (asking = false)}
    {error}
  />
{/if}
