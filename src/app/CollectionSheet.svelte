<script lang="ts">
import { COLL, EX, failure, LIB } from '../i18n/de';
import CollectionName from './CollectionName.svelte';
import { collections, fixedName } from './collections.svelte';
import CheckList from './ui/CheckList.svelte';
import Icon from './ui/Icon.svelte';
import Sheet from './ui/Sheet.svelte';

// Blatt „Sammlungen“ eines Workouts (E-272): die feste steht oben, die eigenen lassen sich an- und abwählen. Jeder Tipp gilt sofort.
interface Props {
  workoutId: string;
  onclose: () => void;
}
let { workoutId, onclose }: Props = $props();

let creating = $state(false);
let error = $state('');

const items = $derived([
  { id: '', name: fixedName(workoutId), sub: COLL.fixed, fixed: true },
  ...collections.list.map((c) => ({ id: c.id, name: c.name })),
]);

async function toggle(id: string) {
  error = '';
  try {
    await collections.toggle(id, workoutId);
  } catch (e) {
    error = failure(EX.saveError, e);
  }
}
</script>

<Sheet title={COLL.title} {onclose}>
  <CheckList label={COLL.title} {items} selected={collections.of(workoutId)} ontoggle={toggle} />
  {#if error}<p class="error" role="alert">{error}</p>{/if}
  <button class="pill outline" onclick={() => (creating = true)}><Icon name="plus" />{COLL.create}</button>
  <button class="pill solid" onclick={onclose}>{LIB.done}</button>
</Sheet>
{#if creating}<CollectionName {workoutId} onclose={() => (creating = false)} />{/if}
