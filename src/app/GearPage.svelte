<script lang="ts">
import { newId } from '../adapters/ids';
import { canFit, fitsOf, hasEntries, newSet, ownFit, withFits, withSet } from '../core/equipment/catalog';
import { loadsOf, range, totalLoad } from '../core/equipment/loads';
import { type Band, type Gear, type Load, loadFor, setFor, type WeightCount } from '../core/equipment/location';
import type { Equipment } from '../core/library/exercise';
import { parseDecimal } from '../core/rules/nuzzo';
import { EQ, EX, fitsLabel, GEAR, gearName, kg, LOAD_KIND_LABEL, num, PLACES, W } from '../i18n/de';
import BandList from './BandList.svelte';
import { equipment } from './equipment.svelte';
import FitsPicker from './FitsPicker.svelte';
import { isKind, KINDS } from './gear-kinds';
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
import Switch from './ui/Switch.svelte';
import WeightList from './WeightList.svelte';

// Equipment am Ort (E-154, E-155): „Mit Gewichten“ und Gewichtsart → Gewichte → Was geht → Rechnen, alles nur für diesen Ort.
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
const body = $derived(equipment.bodyweight);
const isOwn = $derived(!!gear && !gear.builtin);

let sheet = $state<'kind' | 'base' | 'remove' | 'icon' | 'name' | 'fits' | undefined>();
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

function setBody(on: boolean) {
  if (!gear) return;
  const { bodyweight: _, ...rest } = gear;
  put(on ? { ...rest, bodyweight: { share: 100, direction: 'adds' } } : rest);
}

const readKg = (t: string) => {
  const v = parseDecimal(t);
  return v !== undefined && v <= 500 ? { ok: true as const } : { ok: false as const, error: W.invalid };
};
const readName = (t: string) => (t.trim() && t.trim().length <= 40 ? { ok: true as const } : { ok: false as const, error: EQ.nameInvalid });

// Nur die eigene Art von Standard-Equipment ist gesperrt, nie eine dazugewählte (B-045).
const lockedFit = $derived(gear?.builtin ? ownFit(gear) : undefined);
function toggleFit(e: Equipment) {
  if (!gear) return;
  const now = fitsOf(gear);
  put(withFits(gear, now.includes(e) ? now.filter((x) => x !== e) : [...now, e]));
}

/** Vorschau der Gesamtlast mit Körpergewicht: leichteste bis schwerste Last (ohne Gewichte nur der Körperanteil). */
const preview = $derived.by(() => {
  if (!gear?.bodyweight || !body) return undefined;
  const bw = gear.bodyweight;
  const ends = span ? [span.min, span.max] : [0];
  const totals = ends.map((x) => totalLoad(x, body.kg, bw)).sort((a, b) => a - b);
  return GEAR.span(kg(totals[0] ?? 0), kg(totals.at(-1) ?? 0));
});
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
        <p class="page-sub">{loc.name} · {LOAD_KIND_LABEL[l.kind]}</p>
      </div>
    </div>

    <h2 class="label">{EQ.settings(loc.name)}</h2>
    <section class="card list">
      <Switch label={EQ.withWeightsSwitch} hint={l.kind === 'none' ? EQ.withWeightsOff : undefined} checked={l.kind !== 'none'} onchange={(on) => askKind(on ? 'fixed' : 'none')} />
      {#if l.kind !== 'none'}
        <LinkRow title={EQ.kind} value={LOAD_KIND_LABEL[l.kind]} onclick={() => ((error = ''), (sheet = 'kind'))} />
      {/if}
    </section>

    {#if l.kind === 'none'}
      <section class="card">
        <Stepper label={GEAR.pieces} value={gear.count} step={1} min={1} max={20} onchange={(count) => put({ ...gear, count })} />
      </section>
    {:else if l.kind === 'fixed'}
      <WeightList title={GEAR.weights} items={l.items} defaultCount={1} onchange={setItems} />
    {:else if l.kind === 'bands'}
      <BandList items={l.items} combine={l.combine !== false} onchange={setBands} oncombine={setCombine} />
    {:else}
      <section class="card">
        <button class="line" onclick={() => (sheet = 'base')}>
          <span class="name"><b>{GEAR.base}</b><small>{GEAR.baseHint}</small></span>
          <b>{kg(l.base)}</b>
        </button>
        <div class="field">
          <span class="name"><b>{GEAR.source}</b></span>
          <Segmented label={GEAR.source} options={sources} value={sourceValue(l)} onchange={setSource} />
        </div>
      </section>
      <!-- Ohne Satz am Ort gelten eigene Scheiben sofort, auch ohne Liste (B-048). -->
      {#if l.own || !loc.sets.length}
        <WeightList title={GEAR.source} items={l.own ?? []} defaultCount={l.kind === 'plates' ? 2 : 1} onchange={setItems} />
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
      </section>
    {/if}
    {#if gear.bodyweight}
      <p class="preview">
        {#if preview && body}<b>{GEAR.preview(kg(body.kg))}</b><br />{preview}{:else}{GEAR.previewNoBody}{/if}
      </p>
    {/if}

    <section class="card">
      <h3>{GEAR.calc}</h3>
      {#if l.kind !== 'none'}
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
      {/if}
      {#if l.kind === 'stack'}
        <Switch label={GEAR.portable} hint={GEAR.portableHint} checked={gear.portable} onchange={(portable) => put({ ...gear, portable })} />
      {/if}
      <Switch label={GEAR.withBody} hint={gear.bodyweight ? GEAR.withBodyOn : GEAR.withBodyOff} checked={!!gear.bodyweight} onchange={setBody} />
      {#if gear.bodyweight}
        {@const bw = gear.bodyweight}
        <Stepper label={GEAR.share} unit="%" value={bw.share} step={5} min={5} max={100} onchange={(share) => put({ ...gear, bodyweight: { ...bw, share } })} />
        {#if l.kind !== 'none'}
          <div class="line">
            <b>{GEAR.direction}</b>
            <Segmented
              label={GEAR.direction}
              options={[
                { value: 'adds', label: GEAR.adds },
                { value: 'assists', label: GEAR.assists },
              ]}
              value={bw.direction}
              onchange={(direction) => put({ ...gear, bodyweight: { ...bw, direction } })}
            />
          </div>
        {/if}
      {/if}
    </section>
    {#if canFit(gear) || isOwn}
      <section class="card list">
        {#if canFit(gear)}<LinkRow title={EQ.fits} value={fitsLabel(gear)} onclick={() => (sheet = 'fits')} />{/if}
        {#if isOwn}
          <LinkRow title={EQ.icon} onclick={() => (sheet = 'icon')}>
            {#snippet lead()}<GearIcon icon={gear.icon} />{/snippet}
          </LinkRow>
          <LinkRow title={EQ.name} value={gearName(gear)} onclick={() => (sheet = 'name')} />
        {/if}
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
      await equipment.saveGear(locId, { ...gear, name: t.trim() });
      sheet = undefined;
    }}
    onclose={close}
  />
{:else if gear && sheet === 'fits'}
  <Sheet title={EQ.fits} onclose={close}>
    <FitsPicker selected={fitsOf(gear)} locked={lockedFit} ontoggle={toggleFit} />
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
  h2,
  h3 {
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
  .preview {
    margin: 0;
    padding: 12px 14px;
    border-radius: 16px;
    background: var(--acc-soft);
    color: var(--acc-ink);
    font-size: 14px;
    line-height: 1.4;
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
