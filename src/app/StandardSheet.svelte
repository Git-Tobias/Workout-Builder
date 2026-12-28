<script lang="ts">
import { FIXED_SOURCES, type FixedSource } from '../core/workout/find';
import { COLL, EX, LIB, WL } from '../i18n/de';
import { CATALOG } from './catalog';
import { library } from './library.svelte';
import SettingError from './SettingError.svelte';
import { Saving } from './saving.svelte';
import { settings } from './settings.svelte';
import ConfirmSheet from './ui/ConfirmSheet.svelte';
import Sheet from './ui/Sheet.svelte';
import Switch from './ui/Switch.svelte';

// „Standardinhalte“ im Profil (E-274): mitgelieferte Sammlungen ausblenden und alles Mitgelieferte zurück auf den Standard setzen.
let { onclose }: { onclose: () => void } = $props();

let asking = $state(false);
const saving = new Saving();

const hidden = $derived(settings.data.hiddenCollections);
const size = (s: FixedSource) => CATALOG.filter((x) => x.source === s).length;

const show = (s: FixedSource, on: boolean) =>
  settings.set(
    'hiddenCollections',
    FIXED_SOURCES.filter((x) => (x === s ? !on : hidden.includes(x))),
  );

async function reset() {
  if (!(await saving.run(() => library.reset()))) return;
  if (hidden.length) settings.set('hiddenCollections', []);
  asking = false;
}
</script>

<Sheet title={COLL.standard} {onclose}>
  <section>
    <h3>{COLL.shown}</h3>
    {#each FIXED_SOURCES as s (s)}
      <Switch label={WL.source[s]} hint={COLL.size(size(s))} checked={!hidden.includes(s)} onchange={(on) => show(s, on)} />
    {/each}
    {#if hidden.length}<p>{COLL.hiddenHint}</p>{/if}
    <SettingError name="hiddenCollections" />
  </section>
  <section>
    <h3>{COLL.exercises}</h3>
    <p>{library.changed ? COLL.changed(library.changed) : COLL.unchanged}</p>
  </section>
  <button class="pill outline" disabled={!library.changed && !hidden.length} onclick={() => (asking = true)}>{EX.reset}</button>
  <button class="pill solid" onclick={onclose}>{LIB.done}</button>
</Sheet>
{#if asking}
  <ConfirmSheet title={EX.reset} text={COLL.resetAsk} confirmLabel={EX.resetYes} onconfirm={reset} onclose={() => (asking = false)} error={saving.error} />
{/if}

<style>
  section {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding-bottom: 8px;
  }
  h3 {
    margin: 0;
    font-size: 14px;
    font-weight: 700;
    color: var(--ink2);
  }
  p {
    margin: 0;
    font-size: 14px;
    color: var(--ink2);
  }
</style>
