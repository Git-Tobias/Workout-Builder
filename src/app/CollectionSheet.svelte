<script lang="ts">
import { COLL, LIB } from '../i18n/de';
import CollectionName from './CollectionName.svelte';
import { collections, fixedName } from './collections.svelte';
import { Saving } from './saving.svelte';
import CheckList from './ui/CheckList.svelte';
import Icon from './ui/Icon.svelte';
import Sheet from './ui/Sheet.svelte';

// Blatt „Sammlungen“ eines Workouts (E-273): die feste steht oben, die eigenen lassen sich an- und abwählen. Jeder Tipp gilt sofort.
interface Props {
  workoutId: string;
  onclose: () => void;
}
let { workoutId, onclose }: Props = $props();

let creating = $state(false);
const saving = new Saving();

const items = $derived([
  { id: '', name: fixedName(workoutId), sub: COLL.fixed, fixed: true },
  ...collections.list.map((c) => ({ id: c.id, name: c.name })),
]);

const toggle = (id: string) => saving.run(() => collections.toggle(id, workoutId));
</script>

<Sheet title={COLL.title} {onclose}>
  <CheckList label={COLL.title} {items} selected={collections.of(workoutId)} ontoggle={toggle} />
  {#if saving.error}<p class="error" role="alert">{saving.error}</p>{/if}
  <button class="pill outline" onclick={() => (creating = true)}><Icon name="plus" />{COLL.create}</button>
  <button class="pill solid" onclick={onclose}>{LIB.done}</button>
</Sheet>
{#if creating}<CollectionName {workoutId} onclose={() => (creating = false)} />{/if}
