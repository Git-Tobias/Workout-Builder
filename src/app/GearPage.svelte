<script lang="ts">
import { newId } from '../adapters/ids';
import { canFit, fitsOf, hasEntries, newSet, ownFit, ownKindsIn, withExtra, withFits, withSet } from '../core/equipment/catalog';
import type { ExtraType } from '../core/equipment/extra';
import { loadsOf, range } from '../core/equipment/loads';
import { type Band, type Gear, type Load, loadFor, setFor, type WeightCount } from '../core/equipment/location';
import { type Kind, ownKind } from '../core/library/exercise';
import { parseDecimal } from '../core/rules/nuzzo';
import { EQ, EX, EXTRA_LABEL, GEAR, gearName, kg, kindLabel, LOAD_KIND_LABEL, num, PLACES, placeGearSummary, W } from '../i18n/de';
import BandList from './BandList.svelte';
import ExtraPicker from './ExtraPicker.svelte';
import { equipment } from './equipment.svelte';
import FitsPicker from './FitsPicker.svelte';
import { isKind, KINDS, standardFor } from './gear-kinds';
import IconGrid from './IconGrid.svelte';
import { router } from './router.svelte';
import BackBar from './ui/BackBar.svelte';
import ChoiceSheet from './ui/ChoiceSheet.svelte';
import ConfirmSheet from './ui/ConfirmSheet.svelte';
import GearIcon from './ui/GearIcon.svelte';
import InputSheet from './ui/InputSheet.svelte';
import LinkRow from './ui/LinkRow.svelte';
import Segmented from './ui/Segmented.svelte';
import Sheet from './ui/Sheet.svelte';
import Stepper from './ui/Stepper.svelte';
import WeightList from './WeightList.svelte';

// Equipment am Ort (E-154, E-155, E-164, E-166): Wofür (Name, Symbol, Nutzbar als, Als Zusatz) → Gewichte (Wahl, Anzahl,
// Leergewicht, Scheiben) → Liste → Mögliche Last mit Rundung, alles nur für diesen Ort.
// Jede Änderung wird sofort gespeichert; „Fertig“ führt nur zurück.
interface Props {
  locId: string;
  gearId: string;
}
let { locId, gearId }: Props = $props();

const loc = $derived(equipment.location(locId));
const gear = $derived(loc?.gear.find((g) => g.id === gearId));
const loads = $derived(loc && gear ? loadsOf(gear, loc) : []);
const span = $derived(range(loads));
const isOwn = $derived(!!gear && !gear.builtin);

let sheet = $state<'kind' | 'base' | 'remove' | 'icon' | 'name' | 'fits' | 'extra' | undefined>();
let pendingKind = $state<Gear['load']['kind'] | undefined>();
let error = $state('');
const back = () => router.back({ tab: 'profil', view: 'ort', id: locId });
const close = () => {
  sheet = undefined;
  pendingKind = undefined;
  error = '';
};
/** Ist ein Blatt offen, steht `error` im Blatt, sonst auf der Seite (P-19, B-044). */
const inSheet = $derived(!!sheet || !!pendingKind);

async function run(f: () => Promise<void>) {
  error = '';
  try {
    await f();
  } catch (e) {
    error = `${EX.saveError} ${String(e)}`;
  }
}

const put = (next: Gear) => run(() => equipment.saveGear(locId, next));
const setLoad = (l: Load) => gear && put({ ...gear, load: l });

/** Gewichte und Bänder: Fehler zeigt die Liste selbst, im Blatt oder an der Karte (P-19). */
const saveLoad = async (l: Load) => {
  if (gear) await equipment.saveGear(locId, { ...gear, load: l });
};
async function setItems(items: WeightCount[]) {
  const l = gear?.load;
  if (l?.kind === 'fixed') await saveLoad({ ...l, items });
  else if (l?.kind === 'plates' || l?.kind === 'stack') await saveLoad({ ...l, own: items });
}

/** Quelle der Scheiben: ein Satz des Ortes oder „eigene“ (E-154). */
function setSource(v: string) {
  const l = gear?.load;
  if (l?.kind !== 'plates' && l?.kind !== 'stack') return;
  const { own: _, set: __, ...rest } = l;
  setLoad(v === 'own' ? { ...rest, own: [] } : { ...rest, set: v });
}

const sourceValue = (l: Extract<Load, { kind: 'plates' | 'stack' }>) =>
  l.own ? 'own' : loc && gear ? (setFor(loc, gear)?.id ?? 'own') : 'own';
const sources = $derived([...(loc?.sets ?? []).map((x) => ({ value: x.id, label: x.name })), { value: 'own', label: GEAR.sourceOwn }]);

async function addSet() {
  if (!loc) return;
  const x = newSet(newId());
  await run(async () => {
    await equipment.update(locId, (p) => withSet(p, x));
    router.go({ tab: 'profil', view: 'scheiben', id: locId, set: x.id });
  });
}

/** Neue Gewichtsart verwirft eingetragene Gewichte: dann erst nachfragen. */
function askKind(kind: Gear['load']['kind']) {
  if (!gear || kind === gear.load.kind) return;
  if (hasEntries(gear)) pendingKind = kind;
  else setKind(kind);
}
async function setBands(items: Band[]) {
  const l = gear?.load;
  if (l?.kind === 'bands') await saveLoad({ ...l, items });
}
async function setCombine(on: boolean) {
  const l = gear?.load;
  if (l?.kind !== 'bands') return;
  const { combine: _, ...rest } = l;
  await saveLoad(on ? rest : { ...rest, combine: false });
}

const setKind = (kind: Gear['load']['kind']) => gear && put({ ...gear, load: loadFor(kind, gear.type) });

const readKg = (t: string) => {
  const v = parseDecimal(t);
  return v !== undefined && v <= 500 ? { ok: true as const } : { ok: false as const, error: W.invalid };
};
const readName = (t: string) => (t.trim() && t.trim().length <= 40 ? { ok: true as const } : { ok: false as const, error: EQ.nameInvalid });

// Nur die eigene Art von Standard-Equipment ist gesperrt, nie eine dazugewählte (B-045).
// Eigenes Equipment ist immer unter seinem Namen nutzbar (E-165).
// Heißt es wie Standard-Equipment und ist es nutzbar als dieses, ist der Standard-Chip gesperrt (E-166).
const lockedFit = $derived.by(() => {
  if (!gear) return undefined;
  if (gear.builtin) return ownFit(gear);
  if (!gear.name) return undefined;
  const std = standardFor(gear.name);
  return std && fitsOf(gear).includes(std) ? std : ownKind(gear.name);
});
const ownKinds = $derived(ownKindsIn(equipment.data.locations));
// Chips rechnen auf dem gespeicherten Stand, damit schnelles Mehrfachtippen nichts verliert (B-067).
const change = (f: (g: Gear) => Gear) => gear && run(() => equipment.changeGear(locId, gearId, f));
function toggleFit(e: Kind) {
  change((g) => {
    const now = fitsOf(g);
    return withFits(g, now.includes(e) ? now.filter((x) => x !== e) : [...now, e]);
  });
}
const toggleExtra = (t: ExtraType) => change((g) => withExtra(g, t));
const fitsValue = (g: Gear) => [...new Set([...(lockedFit ? [lockedFit] : []), ...fitsOf(g)])].map(kindLabel).join(' · ') || EQ.fitsNone;
const extraValue = (g: Gear) => (g.asExtra ?? []).map((t) => EXTRA_LABEL[t]).join(' · ') || EQ.asExtraNone;
</script>

<main class="page">
  <BackBar backLabel={EX.back} onback={back} action={loc && gear ? { label: GEAR.done, onclick: back } : undefined} />
  {#if !loc || !gear}
    <div class="card note">
      <p>{equipment.status === 'ready' ? GEAR.notFound : '…'}</p>
    </div>
  {:else}
    {@const l = gear.load}
    <div class="head">
      <span class="sym"><GearIcon icon={gear.icon} size={28} /></span>
      <div>
        <h1>{gearName(gear)}</h1>
        <p class="page-sub">{loc.name} · {placeGearSummary(gear, loc)}</p>
      </div>
    </div>

    <h2 class="label">{EQ.settings(loc.name)}</h2>
    {#if canFit(gear) || isOwn}
      <section class="card list">
        {#if isOwn}
          <LinkRow title={EQ.name} value={gearName(gear)} onclick={() => (sheet = 'name')} />
          <LinkRow title={EQ.icon} onclick={() => (sheet = 'icon')}>
            {#snippet lead()}<GearIcon icon={gear.icon} />{/snippet}
          </LinkRow>
        {/if}
        {#if canFit(gear)}
          <LinkRow title={EQ.fits} value={fitsValue(gear)} onclick={() => (sheet = 'fits')} />
          <LinkRow title={EQ.asExtra} value={extraValue(gear)} onclick={() => (sheet = 'extra')} />
        {/if}
      </section>
    {/if}
    <section class="card list">
      <LinkRow title={EQ.kind} value={LOAD_KIND_LABEL[l.kind]} onclick={() => ((error = ''), (sheet = 'kind'))} />
      {#if l.kind === 'none' || l.kind === 'plates' || l.kind === 'stack'}
        <div class="field">
          <Stepper label={GEAR.pieces} value={gear.count} step={1} min={1} max={20} onchange={(count) => put({ ...gear, count })} />
        </div>
      {/if}
      {#if l.kind === 'plates' || l.kind === 'stack'}
        <button class="line" onclick={() => (sheet = 'base')}>
          <span class="name"><b>{GEAR.base}</b><small>{GEAR.baseHint}</small></span>
          <b>{kg(l.base)}</b>
        </button>
        <!-- Ohne Satz am Ort gibt es nur „eigene“: dann keine Wahl, die Liste steht gleich darunter. -->
        {#if loc.sets.length}
          <div class="field">
            <span class="name"><b>{GEAR.source}</b></span>
            <Segmented label={GEAR.source} options={sources} value={sourceValue(l)} onchange={setSource} />
          </div>
        {/if}
      {/if}
    </section>

    {#if l.kind === 'fixed'}
      <WeightList title={GEAR.weight} items={l.items} defaultCount={1} onchange={setItems} />
    {:else if l.kind === 'bands'}
      <BandList items={l.items} combine={l.combine !== false} onchange={setBands} oncombine={setCombine} />
    {:else if l.kind === 'plates' || l.kind === 'stack'}
      <!-- Ohne Satz am Ort gelten eigene Scheiben sofort, auch ohne Liste (B-048). -->
      {#if l.own || !loc.sets.length}
        <WeightList title={GEAR.ownPlatesTitle} items={l.own ?? []} defaultCount={l.kind === 'plates' ? 2 : 1} onchange={setItems} />
      {/if}
      {#if !l.own && !loc.sets.length}
        <div class="card warn">
          <p>{GEAR.noSetsHint}</p>
          <button class="pill outline" onclick={addSet}>{PLACES.setCreate}</button>
        </div>
      {/if}
    {/if}

    {#if l.kind !== 'none'}
      <section class="card">
        <h2>{GEAR.possible}</h2>
        {#if span}
          <dl>
            <div><dt>{GEAR.lightest}</dt><dd>{kg(span.min)}</dd></div>
            {#if span.step !== undefined}<div><dt>{GEAR.step}</dt><dd>{kg(span.step)}</dd></div>{/if}
            <div><dt>{GEAR.heaviest}</dt><dd>{kg(span.max)}</dd></div>
          </dl>
        {:else}
          <p class="muted">{GEAR.nothingYet}</p>
        {/if}
        {#if l.kind === 'plates'}<p class="muted">{GEAR.stepPlates}</p>{/if}
        <div class="line">
          <b>{GEAR.rounding}</b>
          <Segmented
            label={GEAR.rounding}
            options={[
              { value: 'down', label: GEAR.roundingDown },
              { value: 'up', label: GEAR.roundingUp },
            ]}
            value={gear.rounding}
            onchange={(rounding) => put({ ...gear, rounding })}
          />
        </div>
        <p class="muted">{GEAR.roundingHint[gear.rounding]}</p>
      </section>
    {/if}
    {#if error && !inSheet}<p class="error" role="alert">{error}</p>{/if}
    <button class="remove" onclick={() => ((error = ''), (sheet = 'remove'))}>{GEAR.remove}</button>
  {/if}
</main>

{#if gear && sheet === 'kind'}
  <ChoiceSheet
    title={EQ.kind}
    choices={KINDS}
    value={gear.load.kind}
    {error}
    onchoose={(k) => {
      if (isKind(k)) askKind(k);
      sheet = undefined;
    }}
    onclose={close}
  />
{:else if gear && sheet === 'base' && (gear.load.kind === 'plates' || gear.load.kind === 'stack')}
  {@const l = gear.load}
  <InputSheet
    title={GEAR.base}
    label={GEAR.base}
    hint={`kg, ${GEAR.baseHint}`}
    value={num(l.base)}
    numeric
    read={readKg}
    onsave={async (t) => {
      await equipment.saveGear(locId, { ...gear, load: { ...l, base: parseDecimal(t) ?? 0 } });
      sheet = undefined;
    }}
    onclose={close}
  />
{:else if gear && sheet === 'icon'}
  <Sheet title={EQ.icon} onclose={close}>
    <IconGrid
      value={gear.icon}
      onchange={(icon) => run(async () => {
        await equipment.saveGear(locId, { ...gear, icon });
        sheet = undefined;
      })}
    />
    {#if error}<p class="error" role="alert">{error}</p>{/if}
  </Sheet>
{:else if gear && sheet === 'name'}
  <InputSheet
    title={EQ.name}
    label={EQ.name}
    value={gearName(gear)}
    read={readName}
    onsave={async (t) => {
      const name = t.trim();
      await equipment.rename(locId, gear.id, name);
      // Neuer Name wie Standard-Equipment: gleich nutzbar als dieses (E-166).
      const std = standardFor(name);
      if (std) await equipment.changeGear(locId, gear.id, (g) => (fitsOf(g).includes(std) ? g : withFits(g, [...fitsOf(g), std])));
      sheet = undefined;
    }}
    onclose={close}
  />
{:else if gear && sheet === 'fits'}
  <Sheet title={EQ.fits} onclose={close}>
    <FitsPicker selected={fitsOf(gear)} locked={lockedFit} own={ownKinds} ontoggle={toggleFit} />
    {#if error}<p class="error" role="alert">{error}</p>{/if}
    <button class="pill solid" onclick={close}>{GEAR.done}</button>
  </Sheet>
{:else if gear && sheet === 'extra'}
  <Sheet title={EQ.asExtra} onclose={close}>
    <ExtraPicker selected={gear.asExtra ?? []} noWeights={gear.load.kind === 'none'} ontoggle={toggleExtra} />
    {#if error}<p class="error" role="alert">{error}</p>{/if}
    <button class="pill solid" onclick={close}>{GEAR.done}</button>
  </Sheet>
{:else if gear && sheet === 'remove'}
  <ConfirmSheet
    title={GEAR.remove}
    text={GEAR.removeAsk(gearName(gear))}
    confirmLabel={GEAR.remove}
    {error}
    onconfirm={() => run(async () => {
      await equipment.removeGear(locId, gearId);
      sheet = undefined;
      back();
    })}
    onclose={close}
  />
{:else if gear && pendingKind}
  {@const kind = pendingKind}
  <ConfirmSheet
    title={EQ.kindChange}
    text={EQ.kindAsk}
    confirmLabel={EQ.kindChange}
    {error}
    onconfirm={() => run(async () => {
      await equipment.saveGear(locId, { ...gear, load: loadFor(kind, gear.type) });
      pendingKind = undefined;
    })}
    onclose={close}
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
    margin-top: 4px;
  }
  .head {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .head div {
    min-width: 0;
  }
  .sym {
    flex: none;
    width: 56px;
    height: 56px;
    display: grid;
    place-items: center;
    border-radius: 50%;
    background: var(--acc-soft);
    color: var(--acc-ink);
  }
  .card.list {
    gap: 0;
  }
  .warn {
    background: var(--warn-bg);
    color: var(--warn-fg);
    font-size: 14px;
  }
  .warn p {
    margin: 0;
  }
  .card {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  h2 {
    margin: 0;
    font-size: 18px;
    font-weight: 750;
  }
  .label {
    margin: 8px 0 -4px 4px;
    font-size: 13px;
    font-weight: 750;
    color: var(--ink2);
    text-transform: uppercase;
    letter-spacing: 0.4px;
  }
  .line b {
    font-weight: 750;
  }
  .line {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    min-height: 56px;
    padding: 0;
    text-align: left;
    font-size: 16px;
  }
  .line :global(.seg) {
    flex: 0 1 220px;
  }
  .field {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding-bottom: 8px;
  }
  .name {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .name b {
    font-weight: 750;
  }
  small,
  .muted {
    margin: 0;
    font-size: 13px;
    color: var(--ink2);
  }
  dl {
    margin: 0;
  }
  dl div {
    display: flex;
    justify-content: space-between;
    min-height: 48px;
    align-items: center;
    border-bottom: 1px solid var(--line);
  }
  dl div:last-child {
    border-bottom: 0;
  }
  dt {
    font-size: 16px;
  }
  dd {
    margin: 0;
    font-size: 16px;
    font-weight: 750;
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
