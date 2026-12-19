<script lang="ts">
import { newId } from '../adapters/ids';
import { newSet, withSet } from '../core/equipment/catalog';
import type { Gear } from '../core/equipment/location';
import { EX, gearName, PLACES, placeGearSummary, placeSummary, spanText } from '../i18n/de';
import { equipment } from './equipment.svelte';
import GearPicker from './GearPicker.svelte';
import { router } from './router.svelte';
import BackBar from './ui/BackBar.svelte';
import ConfirmSheet from './ui/ConfirmSheet.svelte';
import GearIcon from './ui/GearIcon.svelte';
import InputSheet from './ui/InputSheet.svelte';
import LinkRow from './ui/LinkRow.svelte';
import Sheet from './ui/Sheet.svelte';

// Ein Ort (E-154, wie Liftosaur): sein Equipment mit dem, was hier vorhanden ist, Scheiben-Sätze, Bedingungen
// „nur eins gleichzeitig“, umbenennen, kopieren, löschen. Auswahl und Einstellungen stehen auf Unterseiten.
interface Props {
  id: string;
}
let { id }: Props = $props();

const place = $derived(equipment.location(id));
const byName = (a: Gear, b: Gear) => gearName(a).localeCompare(gearName(b), 'en');
const weighted = $derived((place?.gear ?? []).filter((g) => g.load.kind !== 'none').sort(byName));
const plain = $derived((place?.gear ?? []).filter((g) => g.load.kind === 'none').sort(byName));
const hereItems = $derived([...weighted, ...plain].map((g) => ({ id: g.id, icon: g.icon, name: gearName(g) })));
const ruleNames = (r: readonly string[]) =>
  r
    .map((x) => place?.gear.find((g) => g.id === x))
    .flatMap((g) => (g ? [gearName(g)] : []))
    .join(' · ');

let sheet = $state<'rename' | 'copy' | 'set' | 'rule' | 'remove' | undefined>();
/** Auswahl im Blatt „Bedingung“; welche wird geändert (sonst neu). */
let picked = $state(new Set<string>());
let ruleIndex = $state<number | undefined>();
let setName = $state('');
let error = $state('');
let sheetError = $state('');

const readName = (t: string) =>
  t.trim() && t.trim().length <= 40 ? { ok: true as const } : { ok: false as const, error: PLACES.nameInvalid };
const back = () => router.back({ tab: 'profil', view: 'orte' });
const openGear = (g: Gear) => router.go({ tab: 'profil', view: 'geraet', id, gear: g.id });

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

function startRule(index?: number) {
  ruleIndex = index;
  picked = new Set(index === undefined ? [] : place?.rules[index]);
  sheetError = '';
  sheet = 'rule';
}

function saveRule(remove = false) {
  if (!place) return;
  const group = hereItems.filter((x) => picked.has(x.id)).map((x) => x.id);
  if (!remove && group.length < 2) {
    sheetError = PLACES.ruleMin;
    return;
  }
  const rules = [...place.rules];
  if (ruleIndex === undefined) rules.push(group);
  else if (remove) rules.splice(ruleIndex, 1);
  else rules[ruleIndex] = group;
  runSheet(async () => {
    await equipment.update(id, (p) => ({ ...p, rules }));
    sheet = undefined;
  });
}

function startSet() {
  setName = PLACES.setDiameters.find((d) => !place?.sets.some((x) => x.name === d)) ?? '';
  sheetError = '';
  sheet = 'set';
}

function saveSet() {
  if (!place) return;
  const n = setName.trim();
  if (!n || n.length > 40) {
    sheetError = PLACES.nameInvalid;
    return;
  }
  if (place.sets.some((x) => x.name === n)) {
    sheetError = PLACES.setExists;
    return;
  }
  const x = newSet(newId(), n);
  runSheet(async () => {
    await equipment.update(id, (p) => withSet(p, x));
    sheet = undefined;
    router.go({ tab: 'profil', view: 'scheiben', id, set: x.id });
  });
}
</script>

{#snippet rows(list: readonly Gear[])}
  {#if place}
    {#each list as g (g.id)}
      <LinkRow title={gearName(g)} sub={placeGearSummary(g, place)} onclick={() => openGear(g)}>
        {#snippet lead()}<GearIcon icon={g.icon} />{/snippet}
      </LinkRow>
    {/each}
  {/if}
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
    <p class="page-sub">{placeSummary(place)}</p>

    <h2>{PLACES.sets}</h2>
    {#if place.sets.length}
      <section class="card list">
        {#each place.sets as x (x.id)}
          <LinkRow title={x.name} sub={spanText(x.items)} onclick={() => router.go({ tab: 'profil', view: 'scheiben', id, set: x.id })}>
            {#snippet lead()}<GearIcon icon="plates" />{/snippet}
          </LinkRow>
        {/each}
      </section>
    {:else}
      <p class="card note">{PLACES.setsNone}</p>
    {/if}
    <button class="pill outline" onclick={startSet}>{PLACES.setCreate}</button>

    {#if weighted.length}
      <h2>{PLACES.withWeights(weighted.length)}</h2>
      <section class="card list">{@render rows(weighted)}</section>
    {/if}
    {#if plain.length}
      <h2>{PLACES.withoutWeights(plain.length)}</h2>
      <section class="card list">{@render rows(plain)}</section>
    {/if}
    {#if !place.gear.length}<p class="card note">{PLACES.noGear}</p>{/if}
    <button class="pill outline" onclick={() => router.go({ tab: 'profil', view: 'auswahl', id })}>{PLACES.select}</button>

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
    <button class="pill outline" disabled={hereItems.length < 2} onclick={() => startRule()}>{PLACES.ruleCreate}</button>
    {#if hereItems.length < 2}<p class="hint">{PLACES.ruleTooFew}</p>{/if}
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
      await equipment.update(id, (p) => ({ ...p, name: t.trim() }));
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
{:else if place && sheet === 'set'}
  <Sheet title={PLACES.setCreate} onclose={() => (sheet = undefined)}>
    <div class="choices" role="group" aria-label={PLACES.setName}>
      {#each PLACES.setDiameters as d (d)}
        <button class="chip" aria-pressed={setName === d} onclick={() => ((setName = d), (sheetError = ''))}>{d}</button>
      {/each}
    </div>
    <label class="field">
      <span class="lbl">{PLACES.setName}</span>
      <input
        aria-label={PLACES.setName}
        autocomplete="off"
        value={setName}
        aria-invalid={!!sheetError}
        oninput={(e) => {
          setName = e.currentTarget.value;
          sheetError = '';
        }}
      />
    </label>
    {#if sheetError}<p class="error" role="alert">{sheetError}</p>{/if}
    <div class="pair">
      <button class="pill outline" onclick={() => (sheet = undefined)}>{EX.cancel}</button>
      <button class="pill solid" onclick={saveSet}>{PLACES.ruleSave}</button>
    </div>
  </Sheet>
{:else if place && sheet === 'rule'}
  <Sheet title={ruleIndex === undefined ? PLACES.ruleCreate : PLACES.ruleEdit} onclose={() => (sheet = undefined)}>
    <p class="hint">{PLACES.ruleHint(place.name)}</p>
    <GearPicker items={hereItems} selected={picked} ontoggle={toggle} />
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
  .choices {
    display: flex;
    flex-wrap: wrap;
    gap: 16px 8px;
    padding: 8px 0;
  }
  .field {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .lbl {
    font-size: 13px;
    font-weight: 750;
    color: var(--ink2);
  }
  input {
    min-height: 48px;
    padding: 0 14px;
    border-radius: 16px;
    border: 2px solid var(--line2);
    background: var(--surf);
    color: var(--ink);
    font: inherit;
    font-size: 16px;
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
