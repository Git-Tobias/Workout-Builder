<script lang="ts">
import { withoutSet, withSet } from '../core/equipment/catalog';
import type { PlateSet, WeightCount } from '../core/equipment/location';
import { EX, GEAR, PLACES } from '../i18n/de';
import { equipment } from './equipment.svelte';
import { router } from './router.svelte';
import BackBar from './ui/BackBar.svelte';
import ConfirmSheet from './ui/ConfirmSheet.svelte';
import InputSheet from './ui/InputSheet.svelte';
import WeightList from './WeightList.svelte';

// Scheiben-Satz eines Ortes (E-154, Tobi): z. B. „50 mm“ mit seinen Gewichten, nur für diesen Ort.
interface Props {
  locId: string;
  setId: string;
}
let { locId, setId }: Props = $props();

const loc = $derived(equipment.location(locId));
const set = $derived(loc?.sets.find((x) => x.id === setId));
let sheet = $state<'rename' | 'remove' | undefined>();
let error = $state('');
const back = () => router.back({ tab: 'profil', view: 'ort', id: locId });

async function run(f: () => Promise<void>) {
  error = '';
  try {
    await f();
  } catch (e) {
    error = `${EX.saveError} ${String(e)}`;
  }
}

/** Ändert den Satz auf dem gespeicherten Stand des Ortes (B-050). */
const editSet = (f: (x: PlateSet) => PlateSet) =>
  equipment.update(locId, (p) => {
    const x = p.sets.find((s) => s.id === setId);
    return x ? withSet(p, f(x)) : p;
  });
/** Fehler zeigt die Liste selbst, im Blatt oder an der Karte (P-19). */
const setItems = (items: WeightCount[]) => editSet((x) => ({ ...x, items }));
const readName = (t: string) => {
  const n = t.trim();
  if (!n || n.length > 40) return { ok: false as const, error: PLACES.nameInvalid };
  return loc?.sets.some((x) => x.name === n && x.id !== setId) ? { ok: false as const, error: PLACES.setExists } : { ok: true as const };
};
</script>

<main class="page">
  <BackBar backLabel={EX.back} onback={back} action={set ? { label: GEAR.done, onclick: back } : undefined} />
  {#if !loc || !set}
    <div class="card note"><p>{equipment.status === 'ready' ? GEAR.setNotFound : '…'}</p></div>
  {:else}
    <header>
      <h1>{set.name}</h1>
      <p class="page-sub">{loc.name} · {GEAR.setTitle}</p>
    </header>
    <WeightList title={GEAR.weights} items={set.items} defaultCount={2} hint={GEAR.setHint} onchange={setItems} />
    {#if error && !sheet}<p class="error" role="alert">{error}</p>{/if}
    <button class="pill outline" onclick={() => (sheet = 'rename')}>{PLACES.rename}</button>
    <button class="remove" onclick={() => ((error = ''), (sheet = 'remove'))}>{GEAR.setRemove}</button>
  {/if}
</main>

{#if loc && set && sheet === 'rename'}
  <InputSheet
    title={PLACES.rename}
    label={PLACES.setName}
    value={set.name}
    read={readName}
    onsave={async (t) => {
      await editSet((x) => ({ ...x, name: t.trim() }));
      sheet = undefined;
    }}
    onclose={() => (sheet = undefined)}
  />
{:else if loc && set && sheet === 'remove'}
  <ConfirmSheet
    title={GEAR.setRemove}
    text={GEAR.setRemoveAsk(set.name)}
    confirmLabel={GEAR.setRemove}
    {error}
    onconfirm={() => run(async () => {
      await equipment.update(locId, (p) => withoutSet(p, setId));
      sheet = undefined;
      back();
    })}
    onclose={() => ((sheet = undefined), (error = ''))}
  />
{/if}

<style>
  h1 {
    margin: 0;
    font-size: 30px;
    font-weight: 800;
    line-height: 1.1;
    overflow-wrap: anywhere;
  }
  .note {
    margin: 0;
    font-size: 14px;
    color: var(--ink2);
  }
  .note p {
    margin: 0;
  }
  .remove {
    align-self: center;
    min-height: 48px;
    padding: 0 12px;
    font-size: 14px;
    font-weight: 700;
    color: var(--err);
  }
</style>
