<script lang="ts">
import { type GearDef, hasEntries, loadAt, type PlaceGear, withSelection } from '../core/equipment/catalog';
import { EX, gearName, PLACES, placeGearSummary } from '../i18n/de';
import { equipment } from './equipment.svelte';
import GearPicker from './GearPicker.svelte';
import { router } from './router.svelte';
import BackBar from './ui/BackBar.svelte';
import ConfirmSheet from './ui/ConfirmSheet.svelte';
import GearIcon from './ui/GearIcon.svelte';
import InputSheet from './ui/InputSheet.svelte';
import LinkRow from './ui/LinkRow.svelte';
import Sheet from './ui/Sheet.svelte';

// Ein Ort (E-151): Equipment aus dem Katalog mit dem, was hier vorhanden ist, Bedingungen „nur eins gleichzeitig“,
// umbenennen, kopieren, löschen. Gewichte stehen auf der Seite „Equipment am Ort“.
interface Props {
  id: string;
}
let { id }: Props = $props();

const place = $derived(equipment.place(id));
const isActive = $derived(equipment.data.activeId === id);
const byName = (a: { def: GearDef }, b: { def: GearDef }) => gearName(a.def).localeCompare(gearName(b.def), 'de');
const here = $derived(
  (place?.gear ?? []).flatMap((entry) => {
    const def = equipment.def(entry.gear);
    return def ? [{ entry, def }] : [];
  }),
);
const weighted = $derived(here.filter((x) => x.def.kind !== 'none').sort(byName));
const plain = $derived(here.filter((x) => x.def.kind === 'none').sort(byName));
const hereDefs = $derived([...weighted, ...plain].map((x) => x.def));
const ruleNames = (r: readonly string[]) =>
  r
    .map((g) => equipment.def(g))
    .flatMap((d) => (d ? [gearName(d)] : []))
    .join(' · ');

let sheet = $state<'rename' | 'copy' | 'select' | 'drop' | 'rule' | 'remove' | undefined>();
/** Auswahl im Blatt „Equipment auswählen“ bzw. „Bedingung“; Bedingung: welche wird geändert (sonst neu). */
let picked = $state(new Set<string>());
let ruleIndex = $state<number | undefined>();
let error = $state('');
let sheetError = $state('');

const readName = (t: string) =>
  t.trim() && t.trim().length <= 40 ? { ok: true as const } : { ok: false as const, error: PLACES.nameInvalid };
const back = () => router.back({ tab: 'profil', view: 'orte' });
const openGear = (d: GearDef) => router.go({ tab: 'profil', view: 'geraet', id, gear: d.id });

async function run(f: () => Promise<void>) {
  error = '';
  try {
    await f();
  } catch (e) {
    error = `${EX.saveError} ${String(e)}`;
  }
}

/** Speichern aus einem offenen Blatt: der Fehler steht im Blatt, nicht dahinter (P-19, B-043). */
async function runSheet(f: () => Promise<void>) {
  sheetError = '';
  try {
    await f();
  } catch (e) {
    sheetError = `${EX.saveError} ${String(e)}`;
  }
}

function toggle(gid: string) {
  const next = new Set(picked);
  if (next.has(gid)) next.delete(gid);
  else next.add(gid);
  picked = next;
  sheetError = '';
}

function startSelect() {
  sheetError = '';
  picked = new Set(place?.gear.map((g) => g.gear));
  sheet = 'select';
}

/** Abgewählt, obwohl schon Gewichte eingetragen sind (Spezifikation: nachfragen). */
const dropped = $derived(here.filter((x) => !picked.has(x.def.id) && hasEntries(x.entry, x.def)));

function applySelect(confirmed = false) {
  if (!place) return;
  if (!confirmed && dropped.length) {
    sheet = 'drop';
    return;
  }
  const ids = equipment.data.defs.filter((d) => picked.has(d.id)).map((d) => d.id);
  runSheet(async () => {
    await equipment.savePlace(withSelection(place, ids, equipment.defById));
    sheet = undefined;
  });
}

function startRule(index?: number) {
  ruleIndex = index;
  picked = new Set(index === undefined ? [] : place?.rules[index]);
  sheetError = '';
  sheet = 'rule';
}

function saveRule(remove = false) {
  if (!place) return;
  const group = hereDefs.filter((d) => picked.has(d.id)).map((d) => d.id);
  if (!remove && group.length < 2) {
    sheetError = PLACES.ruleMin;
    return;
  }
  const rules = [...place.rules];
  if (ruleIndex === undefined) rules.push(group);
  else if (remove) rules.splice(ruleIndex, 1);
  else rules[ruleIndex] = group;
  runSheet(async () => {
    await equipment.savePlace({ ...place, rules });
    sheet = undefined;
  });
}
</script>

{#snippet rows(list: readonly { entry: PlaceGear; def: GearDef }[])}
  {#each list as x (x.def.id)}
    <LinkRow title={gearName(x.def)} sub={placeGearSummary(loadAt(x.entry, x.def), x.entry.count)} onclick={() => openGear(x.def)}>
      {#snippet lead()}<GearIcon icon={x.def.icon} />{/snippet}
    </LinkRow>
  {/each}
{/snippet}

<main class="page">
  <BackBar backLabel={EX.back} onback={back} action={place ? { label: PLACES.rename, onclick: () => (sheet = 'rename') } : undefined} />
  {#if !place}
    <div class="card note">
      <p>{equipment.status === 'ready' ? PLACES.notFound : '…'}</p>
      {#if equipment.status === 'ready'}<button class="pill outline" onclick={() => router.go({ tab: 'profil', view: 'orte' })}>{PLACES.toList}</button>{/if}
    </div>
  {:else}
    <h1>{place.name}</h1>
    {#if isActive}
      <p class="page-sub">{PLACES.activeSub} · {PLACES.equipCount(place.gear.length)}</p>
    {:else}
      <button class="pill outline" onclick={() => run(() => equipment.setActive(id))}>{PLACES.makeActive}</button>
    {/if}

    {#if weighted.length}
      <h2>{PLACES.withWeights}</h2>
      <section class="card list">{@render rows(weighted)}</section>
    {/if}
    {#if plain.length}
      <h2>{PLACES.withoutWeights}</h2>
      <section class="card list">{@render rows(plain)}</section>
    {/if}
    {#if !here.length}<p class="card note">{PLACES.noGear}</p>{/if}
    <button class="pill outline" onclick={startSelect}>{PLACES.select}</button>

    <h2>{PLACES.rules}</h2>
    {#if place.rules.length}
      <section class="card list">
        {#each place.rules as r, i (i)}
          <LinkRow title={PLACES.ruleTitle} sub={ruleNames(r)} onclick={() => startRule(i)}>
            {#snippet lead()}
              <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"
                ><path d="M4 8h13l-3-3M20 16H7l3 3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" /></svg
              >
            {/snippet}
          </LinkRow>
        {/each}
      </section>
    {:else}
      <p class="card note">{PLACES.ruleNone}</p>
    {/if}
    <button class="pill outline" disabled={hereDefs.length < 2} onclick={() => startRule()}>{PLACES.ruleCreate}</button>
    {#if hereDefs.length < 2}<p class="hint">{PLACES.ruleTooFew}</p>{/if}
    {#if error}<p class="error" role="alert">{error}</p>{/if}

    <button class="pill outline" onclick={() => (sheet = 'copy')}>{PLACES.copy}</button>
    <button
      class="remove"
      onclick={() => {
        sheetError = '';
        sheet = 'remove';
      }}>{PLACES.remove}</button
    >
  {/if}
</main>

{#if place && sheet === 'rename'}
  <InputSheet
    title={PLACES.rename}
    label={PLACES.name}
    value={place.name}
    read={readName}
    onsave={(t) => run(async () => {
      await equipment.savePlace({ ...place, name: t.trim() });
      sheet = undefined;
    })}
    onclose={() => (sheet = undefined)}
  />
{:else if place && sheet === 'copy'}
  <InputSheet
    title={PLACES.copy}
    label={PLACES.name}
    value={PLACES.copyOf(place.name)}
    read={readName}
    onsave={(t) => run(async () => {
      const copy = await equipment.create(t.trim(), place);
      sheet = undefined;
      router.replace({ tab: 'profil', view: 'ort', id: copy.id });
    })}
    onclose={() => (sheet = undefined)}
  />
{:else if place && sheet === 'select'}
  <Sheet title={PLACES.select} onclose={() => (sheet = undefined)}>
    <GearPicker defs={equipment.data.defs.filter((d) => !d.hidden || picked.has(d.id)).sort((a, b) => gearName(a).localeCompare(gearName(b), 'de'))} selected={picked} ontoggle={toggle} />
    <button class="link" onclick={() => router.go({ tab: 'profil', view: 'equipment' })}>{PLACES.selectMissing}</button>
    {#if sheetError}<p class="error" role="alert">{sheetError}</p>{/if}
    <div class="pair">
      <button class="pill outline" onclick={() => (sheet = undefined)}>{EX.cancel}</button>
      <button class="pill solid" onclick={() => applySelect()}>{PLACES.apply}</button>
    </div>
  </Sheet>
{:else if place && sheet === 'drop'}
  <ConfirmSheet
    title={PLACES.drop}
    text={PLACES.dropAsk(dropped.map((x) => gearName(x.def)).join(', '))}
    confirmLabel={PLACES.drop}
    onconfirm={() => applySelect(true)}
    onclose={() => (sheet = 'select')}
  />
{:else if place && sheet === 'rule'}
  <Sheet title={ruleIndex === undefined ? PLACES.ruleCreate : PLACES.ruleEdit} onclose={() => (sheet = undefined)}>
    <p class="hint">{PLACES.ruleHint(place.name)}</p>
    <GearPicker defs={hereDefs} selected={picked} ontoggle={toggle} />
    {#if sheetError}<p class="error" role="alert">{sheetError}</p>{/if}
    <div class="pair">
      <button class="pill outline" onclick={() => (sheet = undefined)}>{EX.cancel}</button>
      <button class="pill solid" onclick={() => saveRule()}>{ruleIndex === undefined ? PLACES.ruleSave : PLACES.apply}</button>
    </div>
    {#if ruleIndex !== undefined}<button class="remove" onclick={() => saveRule(true)}>{PLACES.ruleRemove}</button>{/if}
  </Sheet>
{:else if place && sheet === 'remove'}
  <ConfirmSheet
    title={PLACES.remove}
    text={PLACES.removeAsk(place.name)}
    confirmLabel={PLACES.remove}
    error={sheetError}
    onconfirm={() => runSheet(async () => {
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
    margin: 8px 0 -4px 4px;
    font-size: 13px;
    font-weight: 750;
    color: var(--ink2);
    text-transform: uppercase;
    letter-spacing: 0.4px;
  }
  .hint {
    margin: 0;
    font-size: 14px;
    color: var(--ink2);
  }
  .link {
    align-self: flex-start;
    min-height: 48px;
    padding: 0 4px;
    font-size: 14px;
    font-weight: 700;
    color: var(--acc-ink);
  }
  .pill:disabled {
    opacity: 0.45;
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
  .pair .solid {
    flex: 1.4;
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
