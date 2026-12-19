<script lang="ts">
import { newId } from '../adapters/ids';
import { type GearDef, type Icon, newDef } from '../core/equipment/catalog';
import { EQUIPMENT, type Equipment } from '../core/library/exercise';
import { defSummary, EQ, EQUIPMENT_LABEL, EX, gearName } from '../i18n/de';
import { equipment } from './equipment.svelte';
import { KINDS } from './gear-kinds';
import IconGrid from './IconGrid.svelte';
import { router } from './router.svelte';
import BackBar from './ui/BackBar.svelte';
import GearIcon from './ui/GearIcon.svelte';
import LinkRow from './ui/LinkRow.svelte';
import Segmented from './ui/Segmented.svelte';
import Sheet from './ui/Sheet.svelte';
import Switch from './ui/Switch.svelte';

// Equipment-Katalog (E-151, Entwurf B): zwei Karten „Mit Gewichten“ und „Ohne Gewichte“, Ausgeblendetes zugeklappt.
const byName = (a: GearDef, b: GearDef) => gearName(a).localeCompare(gearName(b), 'de');
const shown = $derived(equipment.data.defs.filter((d) => !d.hidden).sort(byName));
const weighted = $derived(shown.filter((d) => d.kind !== 'none'));
const plain = $derived(shown.filter((d) => d.kind === 'none'));
const hidden = $derived(equipment.data.defs.filter((d) => d.hidden).sort(byName));
let showHidden = $state(false);

const placesOf = (d: GearDef) => equipment.placesWith(d.id).map((p) => p.place.name);
const open = (d: GearDef) => router.go({ tab: 'profil', view: 'equip', id: d.id });

// Blatt „Equipment anlegen“: Symbol, Name, passt zu, Gewichtsart.
let creating = $state(false);
let icon = $state<Icon>('generic');
let name = $state('');
let fits = $state<Equipment | 'custom'>('custom');
let kind = $state<GearDef['kind']>('none');
let error = $state('');
const FITS = [{ value: 'custom' as const, label: EQ.fitsNone }, ...EQUIPMENT.map((e) => ({ value: e, label: EQUIPMENT_LABEL[e] }))];

function startCreate() {
  icon = 'generic';
  name = '';
  fits = 'custom';
  kind = 'none';
  error = '';
  creating = true;
}

async function create() {
  const n = name.trim();
  if (!n || n.length > 40) {
    error = EQ.nameInvalid;
    return;
  }
  try {
    const d = newDef(newId(), n, icon, fits, kind);
    await equipment.saveDef(d);
    creating = false;
    router.go({ tab: 'profil', view: 'equip', id: d.id });
  } catch (e) {
    error = `${EX.saveError} ${String(e)}`;
  }
}
</script>

{#snippet rows(list: readonly GearDef[])}
  {#each list as d (d.id)}
    <LinkRow title={gearName(d)} sub={defSummary(d, placesOf(d))} onclick={() => open(d)}>
      {#snippet lead()}<GearIcon icon={d.icon} />{/snippet}
    </LinkRow>
  {/each}
{/snippet}

<main class="page">
  <BackBar backLabel={EX.back} onback={() => router.back({ tab: 'profil', view: 'main' })} />
  <h1>{EQ.title}</h1>
  <p class="page-sub">{EQ.sub}</p>
  {#if equipment.status === 'loading'}
    <p class="card note">…</p>
  {:else}
    {#if weighted.length}
      <h2>{EQ.withWeights(weighted.length)}</h2>
      <section class="card list">{@render rows(weighted)}</section>
    {/if}
    {#if plain.length}
      <h2>{EQ.withoutWeights(plain.length)}</h2>
      <section class="card list">{@render rows(plain)}</section>
    {/if}
    {#if hidden.length}
      <button class="fold" aria-expanded={showHidden} onclick={() => (showHidden = !showHidden)}>
        {EQ.hidden(hidden.length)}
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" class:up={showHidden}
          ><path d="m5 9 7 7 7-7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" /></svg
        >
      </button>
      {#if showHidden}<section class="card list dim">{@render rows(hidden)}</section>{/if}
    {/if}
  {/if}
  <button class="pill solid" onclick={startCreate}>
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" /></svg>
    {EQ.create}
  </button>
</main>

{#if creating}
  <Sheet title={EQ.create} onclose={() => (creating = false)}>
    <p class="lbl">{EQ.icon}</p>
    <IconGrid value={icon} onchange={(i) => (icon = i)} />
    <label class="field">
      <span class="lbl">{EQ.name}</span>
      <input
        aria-label={EQ.name}
        autocomplete="off"
        value={name}
        aria-invalid={!!error}
        oninput={(e) => {
          name = e.currentTarget.value;
          error = '';
        }}
      />
    </label>
    <label class="field">
      <span class="lbl">{EQ.fits}</span>
      <select aria-label={EQ.fits} value={fits} onchange={(e) => (fits = e.currentTarget.value as Equipment | 'custom')}>
        {#each FITS as f (f.value)}<option value={f.value}>{f.label}</option>{/each}
      </select>
    </label>
    <Switch label={EQ.withWeightsSwitch} hint={kind === 'none' ? EQ.withWeightsOff : undefined} checked={kind !== 'none'} onchange={(on) => (kind = on ? 'fixed' : 'none')} />
    {#if kind !== 'none'}
      <Segmented label={EQ.kind} options={KINDS} value={kind} onchange={(k) => (kind = k)} />
    {/if}
    {#if error}<p class="error" role="alert">{error}</p>{/if}
    <div class="pair">
      <button class="pill outline" onclick={() => (creating = false)}>{EX.cancel}</button>
      <button class="pill solid" onclick={create}>{EQ.createShort}</button>
    </div>
  </Sheet>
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
  h2 {
    margin: 8px 0 -4px 4px;
    font-size: 13px;
    font-weight: 750;
    color: var(--ink2);
    text-transform: uppercase;
    letter-spacing: 0.4px;
  }
  .list {
    padding-top: 4px;
    padding-bottom: 4px;
  }
  .dim {
    opacity: 0.7;
  }
  .note {
    margin: 0;
    font-size: 14px;
    color: var(--ink2);
  }
  .fold {
    display: flex;
    align-items: center;
    gap: 6px;
    min-height: 48px;
    padding: 0 4px;
    font-size: 14px;
    font-weight: 700;
    color: var(--ink2);
  }
  .fold .up {
    transform: rotate(180deg);
  }
  .lbl {
    margin: 0;
    font-size: 13px;
    font-weight: 750;
    color: var(--ink2);
  }
  .field {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  input,
  select {
    min-height: 48px;
    padding: 0 14px;
    border-radius: 16px;
    border: 2px solid var(--line2);
    background: var(--surf);
    color: var(--ink);
    font: inherit;
    font-size: 16px;
  }
  .pair {
    display: flex;
    gap: 10px;
  }
  .pair .pill {
    flex: 1;
  }
  .pair .solid {
    flex: 1.4;
  }
</style>
