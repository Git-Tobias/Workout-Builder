<script lang="ts">
import { newId } from '../adapters/ids';
import { GEAR_TYPES, type GearType, hasWeights, newGear } from '../core/equipment/location';
import { EX, GEAR, GEAR_LABEL, gearName, gearSummary, PLACES, weightsText } from '../i18n/de';
import { equipment } from './equipment.svelte';
import { PLATES_ID, router } from './router.svelte';
import BackBar from './ui/BackBar.svelte';
import ConfirmSheet from './ui/ConfirmSheet.svelte';
import InputSheet from './ui/InputSheet.svelte';
import LinkRow from './ui/LinkRow.svelte';
import Sheet from './ui/Sheet.svelte';

// Ein Ort (Entwurf O-Ort): Geräte mit und ohne Gewicht, Scheiben des Ortes, umbenennen, kopieren, löschen.
interface Props {
  id: string;
}
let { id }: Props = $props();

const loc = $derived(equipment.location(id));
const isActive = $derived(equipment.data.activeId === id);
const weighted = $derived(loc?.gear.filter(hasWeights) ?? []);
const plain = $derived(loc?.gear.filter((g) => !hasWeights(g)) ?? []);
const have = $derived(new Set(loc?.gear.map((g) => g.type)));
const CHOICES = GEAR_TYPES.filter((t) => t !== 'custom');

let sheet = $state<'rename' | 'copy' | 'add' | 'custom' | 'remove' | undefined>();
let error = $state('');

const readName = (t: string) =>
  t.trim() && t.trim().length <= 40 ? { ok: true as const } : { ok: false as const, error: PLACES.nameInvalid };
const back = () => router.back({ tab: 'profil', view: 'orte' });

async function run(f: () => Promise<void>) {
  error = '';
  try {
    await f();
  } catch (e) {
    error = `${EX.saveError} ${String(e)}`;
  }
}

async function addGear(type: GearType, name?: string) {
  const g = newGear(newId(), type, name);
  await run(async () => {
    await equipment.saveGear(id, g);
    sheet = undefined;
    router.go({ tab: 'profil', view: 'geraet', id, gear: g.id });
  });
}
</script>

<main class="page">
  <BackBar backLabel={EX.back} onback={back} action={loc ? { label: PLACES.rename, onclick: () => (sheet = 'rename') } : undefined} />
  {#if !loc}
    <div class="card note">
      <p>{equipment.status === 'ready' ? PLACES.notFound : '…'}</p>
      {#if equipment.status === 'ready'}<button class="pill outline" onclick={() => router.go({ tab: 'profil', view: 'orte' })}>{PLACES.toList}</button>{/if}
    </div>
  {:else}
    <h1>{loc.name}</h1>
    {#if isActive}
      <p class="page-sub">{PLACES.activeSub} · {loc.gear.length} {loc.gear.length === 1 ? 'Gerät' : 'Geräte'}</p>
    {:else}
      <button class="pill outline" onclick={() => run(() => equipment.setActive(id))}>{PLACES.makeActive}</button>
    {/if}

    <section class="card list">
      <h2>{PLACES.withWeights}</h2>
      <LinkRow title={PLACES.plates} sub={weightsText(loc.plates) || GEAR.noWeights} onclick={() => router.go({ tab: 'profil', view: 'geraet', id, gear: PLATES_ID })} />
      {#each weighted as g (g.id)}
        <LinkRow title={gearName(g)} sub={gearSummary(g)} onclick={() => router.go({ tab: 'profil', view: 'geraet', id, gear: g.id })} />
      {/each}
    </section>

    {#if plain.length}
      <section class="card list">
        <h2>{PLACES.withoutWeights}</h2>
        {#each plain as g (g.id)}
          <LinkRow title={gearName(g)} sub={gearSummary(g)} onclick={() => router.go({ tab: 'profil', view: 'geraet', id, gear: g.id })} />
        {/each}
      </section>
    {/if}
    {#if error}<p class="error" role="alert">{error}</p>{/if}

    <div class="pair">
      <button class="pill outline" onclick={() => (sheet = 'copy')}>{PLACES.copy}</button>
      <button class="pill solid" onclick={() => (sheet = 'add')}>
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" /></svg>
        {PLACES.addGear}
      </button>
    </div>
    <button class="remove" onclick={() => (sheet = 'remove')}>{PLACES.remove}</button>
  {/if}
</main>

{#if loc && sheet === 'rename'}
  <InputSheet
    title={PLACES.rename}
    label={PLACES.name}
    value={loc.name}
    read={readName}
    onsave={(t) => run(async () => {
      await equipment.save({ ...loc, name: t.trim() });
      sheet = undefined;
    })}
    onclose={() => (sheet = undefined)}
  />
{:else if loc && sheet === 'copy'}
  <InputSheet
    title={PLACES.copy}
    label={PLACES.name}
    value={PLACES.copyOf(loc.name)}
    read={readName}
    onsave={(t) => run(async () => {
      const copy = await equipment.create(t.trim(), loc);
      sheet = undefined;
      router.replace({ tab: 'profil', view: 'ort', id: copy.id });
    })}
    onclose={() => (sheet = undefined)}
  />
{:else if loc && sheet === 'add'}
  <Sheet title={PLACES.addGearTitle} onclose={() => (sheet = undefined)}>
    <div class="choices">
      {#each CHOICES as t (t)}
        <button class="chip" class:have={have.has(t)} onclick={() => addGear(t)}>{GEAR_LABEL[t]}</button>
      {/each}
      <button class="chip own" onclick={() => (sheet = 'custom')}>{GEAR_LABEL.custom} …</button>
    </div>
  </Sheet>
{:else if loc && sheet === 'custom'}
  <InputSheet title={GEAR_LABEL.custom} label={PLACES.ownName} value="" read={readName} onsave={(t) => addGear('custom', t.trim())} onclose={() => (sheet = undefined)} />
{:else if loc && sheet === 'remove'}
  <ConfirmSheet
    title={PLACES.remove}
    text={PLACES.removeAsk(loc.name)}
    confirmLabel={PLACES.remove}
    onconfirm={() => run(async () => {
      await equipment.remove(id);
      sheet = undefined;
      back();
    })}
    onclose={() => (sheet = undefined)}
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
  .page-sub {
    margin-top: -6px;
  }
  h2 {
    margin: 0;
    font-size: 18px;
    font-weight: 750;
  }
  .list {
    padding-bottom: 4px;
  }
  .note {
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin: 0;
    font-size: 14px;
    color: var(--ink2);
  }
  .note p {
    margin: 0;
  }
  .pair {
    display: flex;
    gap: 10px;
  }
  .pair .pill {
    flex: 1;
  }
  .remove {
    align-self: center;
    min-height: 48px;
    padding: 0 12px;
    font-size: 14px;
    font-weight: 700;
    color: var(--err);
  }
  .choices {
    display: flex;
    flex-wrap: wrap;
    gap: 16px 8px;
    padding: 8px 0;
  }
  .chip.have {
    color: var(--ink2);
  }
  .chip.own {
    background: var(--acc-soft);
    color: var(--acc-ink);
  }
  .error {
    margin: 0;
    color: var(--err);
    font-size: 14px;
  }
</style>
