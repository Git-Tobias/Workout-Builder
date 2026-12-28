<script lang="ts">
import type { SavedModule } from '../../core/workout/saved-module';
import { ED, EX, MOD, moduleLine } from '../../i18n/de';
import { savedModules } from '../saved-modules.svelte';
import { Saving } from '../saving.svelte';
import ConfirmSheet from '../ui/ConfirmSheet.svelte';
import InputSheet from '../ui/InputSheet.svelte';
import LinkRow from '../ui/LinkRow.svelte';
import Sheet from '../ui/Sheet.svelte';
import ModuleGroups from './ModuleGroups.svelte';

// Gespeicherte Module umbenennen und löschen (E-285). Den Inhalt ändert man im Workout und speichert unter demselben Namen.
let { onclose }: { onclose: () => void } = $props();

let picked = $state.raw<SavedModule | undefined>();
let asking = $state(false);
const saving = new Saving();

function done() {
  picked = undefined;
  asking = false;
  saving.error = '';
}

async function rename(id: string, name: string) {
  await savedModules.rename(id, name);
  done();
}

async function remove(s: SavedModule) {
  if (await saving.run(() => savedModules.remove(s.id))) done();
}
</script>

<Sheet title={MOD.list} {onclose}>
  <ModuleGroups items={savedModules.list}>
    {#snippet row(s)}
      <LinkRow title={s.module.title} sub={moduleLine(s.module)} onclick={() => (picked = s)} />
    {/snippet}
  </ModuleGroups>
  {#if !savedModules.list.length}<p>{MOD.none}</p>{/if}
  <button class="pill solid" onclick={onclose}>{ED.done}</button>
</Sheet>
{#if picked}
  {const s = $derived(picked)}
  <InputSheet
    title={MOD.change}
    label={MOD.name}
    value={s.module.title}
    read={(text) => savedModules.readName(text, savedModules.list.filter((x) => x.id !== s.id))}
    onsave={(name) => rename(s.id, name)}
    onclose={done}
  >
    <button class="pill outline danger" onclick={() => (asking = true)}>{MOD.remove}</button>
  </InputSheet>
  {#if asking}
    <ConfirmSheet
      title={MOD.remove}
      text={MOD.removeAsk(s.module.title)}
      confirmLabel={EX.deleteYes}
      onconfirm={() => remove(s)}
      onclose={() => (asking = false)}
      error={saving.error}
    />
  {/if}
{/if}

<style>
  p {
    margin: 0;
    color: var(--ink2);
  }
</style>
