<script lang="ts">
import { newId } from '../adapters/ids';
import { hasEntries, ownGear, ownKindsIn, toggleBuiltin, withoutGear } from '../core/equipment/catalog';
import type { ExtraType } from '../core/equipment/extra';
import { type Builtin, type Gear, type Icon, isName } from '../core/equipment/location';
import { type Kind, ownKind, standardFor } from '../core/library/exercise';
import { BUILTIN_DE, BUILTIN_LABEL, EQ, EX, failure, fitsText, GEAR, gearName, PLACES } from '../i18n/de';
import ExtraPicker from './ExtraPicker.svelte';
import { equipment } from './equipment.svelte';
import FitsPicker from './FitsPicker.svelte';
import GearPicker from './GearPicker.svelte';
import { BUILTIN_GROUPS, isKind, KINDS } from './gear-kinds';
import IconGrid from './IconGrid.svelte';
import { router } from './router.svelte';
import BackBar from './ui/BackBar.svelte';
import ConfirmSheet from './ui/ConfirmSheet.svelte';
import RadioList from './ui/RadioList.svelte';
import Sheet from './ui/Sheet.svelte';

// Equipment eines Ortes auswählen (E-154, E-166): Standard-Equipment in Gruppen zum An- und Abhaken, Zusatz zuletzt,
// darunter das eigene Equipment des Ortes und „Eigenes Equipment anlegen“. Jede Änderung speichert sofort.
interface Props {
  id: string;
}
let { id }: Props = $props();

const place = $derived(equipment.location(id));
const groups = BUILTIN_GROUPS.map((g) => ({
  id: g.id,
  // Der deutsche Begriff nur, wenn er anders lautet (E-174).
  items: g.items.map((b) => ({
    id: b,
    icon: b as Icon,
    name: BUILTIN_LABEL[b],
    sub: BUILTIN_DE[b] === BUILTIN_LABEL[b] ? '' : BUILTIN_DE[b],
  })),
}));
const chosen = $derived(new Set<string>((place?.gear ?? []).flatMap((g) => (g.builtin ? [g.builtin] : []))));
const own = $derived((place?.gear ?? []).filter((g) => !g.builtin));
const ownItems = $derived(own.map((g) => ({ id: g.id, icon: g.icon, name: gearName(g), sub: fitsText(g) })));
const back = () => router.back({ tab: 'profil', view: 'ort', id });

/** Abwählen mit eingetragenen Gewichten fragt nach (Spezifikation Profil). */
let drop = $state<{ name: string; apply: () => Promise<void> } | undefined>();
let creating = $state(false);
let icon = $state<Icon>('generic');
let name = $state('');
let fits = $state<Kind[]>([]);
const ownKinds = $derived(ownKindsIn(equipment.data.locations));
let extras = $state<ExtraType[]>([]);
let kind = $state<Gear['load']['kind']>('none');
let error = $state('');
let sheetError = $state('');

async function save(f: () => Promise<void>, inSheet = false) {
  error = '';
  sheetError = '';
  try {
    await f();
  } catch (e) {
    const msg = failure(EX.saveError, e);
    if (inSheet) sheetError = msg;
    else error = msg;
  }
}

function toggleStd(b: string) {
  if (!place) return;
  const apply = () => equipment.update(id, (p) => toggleBuiltin(p, b as Builtin));
  const filled = place.gear.filter((g) => g.builtin === b && hasEntries(g));
  if (filled.length) drop = { name: BUILTIN_LABEL[b as Builtin], apply };
  else save(apply);
}

function toggleOwn(gid: string) {
  const g = own.find((x) => x.id === gid);
  if (place && g) drop = { name: gearName(g), apply: () => equipment.removeGear(id, gid) };
}

function startCreate() {
  icon = 'generic';
  name = '';
  fits = [];
  extras = [];
  kind = 'none';
  sheetError = '';
  creating = true;
}

function create() {
  const n = name.trim();
  if (!isName(n)) {
    sheetError = EQ.nameInvalid;
    return;
  }
  // Heißt es wie Standard-Equipment, ist es dieses von selbst (E-166, B-075).
  const g = ownGear(newId(), n, icon, fits, kind, extras);
  save(async () => {
    await equipment.saveGear(id, g);
    creating = false;
    router.go({ tab: 'profil', view: 'geraet', id, gear: g.id });
  }, true);
}
</script>

<main class="page">
  <BackBar backLabel={EX.back} onback={back} action={place ? { label: GEAR.done, onclick: back } : undefined} />
  {#if !place}
    <div class="card note">
      <p>{equipment.status === 'ready' ? PLACES.notFound : '…'}</p>
      {#if equipment.status === 'ready'}<button class="pill outline" onclick={() => router.go({ tab: 'profil', view: 'orte' })}>{PLACES.toList}</button>{/if}
    </div>
  {:else}
    <header>
      <h1>{EQ.title}</h1>
      <p class="page-sub">{place.name}</p>
    </header>
    {#each groups as g (g.id)}
      <h2>{EQ.fitsGroup[g.id]}</h2>
      {#if g.id === 'extra'}<p class="hint">{EQ.extraGroupHint}</p>{/if}
      <GearPicker items={g.items} selected={chosen} ontoggle={toggleStd} />
    {/each}
    {#if own.length}
      <h2>{EQ.ownList(own.length)}</h2>
      <GearPicker items={ownItems} selected={new Set(own.map((g) => g.id))} ontoggle={toggleOwn} />
    {/if}
    {#if error}<p class="error" role="alert">{error}</p>{/if}
    <button class="pill outline" onclick={startCreate}>{EQ.create}</button>
  {/if}
</main>

{#if drop}
  {const d = $derived(drop)}
  <ConfirmSheet
    title={EQ.drop}
    text={EQ.dropAsk(d.name)}
    confirmLabel={EQ.drop}
    error={sheetError}
    onconfirm={() => save(async () => {
      await d.apply();
      drop = undefined;
    }, true)}
    onclose={() => ((drop = undefined), (sheetError = ''))}
  />
{:else if creating}
  <Sheet title={EQ.create} onclose={() => (creating = false)}>
    <p class="lbl">{EQ.icon}</p>
    <IconGrid value={icon} onchange={(i) => (icon = i)} />
    <label class="field">
      <span class="lbl">{EQ.name}</span>
      <input
        aria-label={EQ.name}
        autocomplete="off"
        value={name}
        aria-invalid={!!sheetError}
        oninput={(e) => {
          name = e.currentTarget.value;
          sheetError = '';
        }}
      />
    </label>
    <div class="field">
      <span class="lbl">{EQ.fits}</span>
      <FitsPicker
        selected={fits}
        locked={name.trim() ? (standardFor(name) ?? ownKind(name)) : undefined}
        own={ownKinds}
        ontoggle={(e) => (fits = fits.includes(e) ? fits.filter((x) => x !== e) : [...fits, e])}
        ownGear
      />
    </div>
    <div class="field">
      <span class="lbl">{EQ.asExtra}</span>
      <ExtraPicker
        selected={extras}
        noWeights={kind === 'none'}
        ontoggle={(t) => (extras = extras.includes(t) ? extras.filter((x) => x !== t) : [...extras, t])}
      />
    </div>
    <div class="field">
      <span class="lbl">{EQ.kind}</span>
      <RadioList label={EQ.kind} choices={KINDS} value={kind} onchoose={(k) => isKind(k) && (kind = k)} />
    </div>
    {#if sheetError}<p class="error" role="alert">{sheetError}</p>{/if}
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
  h2 {
    margin: 8px 0 -4px 4px;
    font-size: 13px;
    font-weight: 750;
    color: var(--ink2);
    text-transform: uppercase;
    letter-spacing: 0.4px;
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
  .hint {
    margin: 0 0 -4px 4px;
    font-size: 13px;
    color: var(--ink2);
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
  input {
    min-height: 48px;
    padding: 0 14px;
    border-radius: var(--r-inner);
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
