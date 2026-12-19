<script lang="ts">
import { type GearDef, hasEntries, loadAt } from '../core/equipment/catalog';
import { EQUIPMENT, type Equipment } from '../core/library/exercise';
import { EQ, EQUIPMENT_LABEL, EX, GEAR, gearName, placeGearSummary } from '../i18n/de';
import { equipment } from './equipment.svelte';
import { KINDS } from './gear-kinds';
import IconGrid from './IconGrid.svelte';
import { router } from './router.svelte';
import BackBar from './ui/BackBar.svelte';
import ConfirmSheet from './ui/ConfirmSheet.svelte';
import GearIcon from './ui/GearIcon.svelte';
import InputSheet from './ui/InputSheet.svelte';
import LinkRow from './ui/LinkRow.svelte';
import Segmented from './ui/Segmented.svelte';
import Sheet from './ui/Sheet.svelte';
import Stepper from './ui/Stepper.svelte';
import Switch from './ui/Switch.svelte';

// Ein Equipment im Katalog (E-151): Einstellungen für alle Orte, darunter je Ort, was dort vorhanden ist.
// Jede Änderung wird sofort gespeichert; „Fertig“ führt nur zurück.
interface Props {
  id: string;
}
let { id }: Props = $props();

const def = $derived(equipment.def(id));
const at = $derived(equipment.placesWith(id));
const isOwn = $derived(!!def && !def.builtin);

let sheet = $state<'icon' | 'name' | 'fits' | 'remove' | undefined>();
let pendingKind = $state<GearDef['kind'] | undefined>();
let error = $state('');
const back = () => router.back({ tab: 'profil', view: 'equipment' });
const close = () => {
  sheet = undefined;
  pendingKind = undefined;
  error = '';
};

async function run(f: () => Promise<void>) {
  error = '';
  try {
    await f();
  } catch (e) {
    error = `${EX.saveError} ${String(e)}`;
  }
}

const put = (next: GearDef) => run(() => equipment.saveDef(next));

/** Ist ein Blatt offen, steht `error` im Blatt, sonst auf der Seite (P-19, B-044). */
const inSheet = $derived(!!sheet || !!pendingKind);

/** Wechsel der Gewichtsart verwirft eingetragene Gewichte: dann erst nachfragen. */
function askKind(kind: GearDef['kind']) {
  if (!def || kind === def.kind) return;
  if (at.some((p) => hasEntries(p.entry, def))) pendingKind = kind;
  else run(() => equipment.setKind(def, kind));
}

function setBody(on: boolean) {
  if (!def) return;
  const { bodyweight: _, ...rest } = def;
  put(on ? { ...rest, bodyweight: { share: 100, direction: 'adds' } } : rest);
}

const readName = (t: string) => (t.trim() && t.trim().length <= 40 ? { ok: true as const } : { ok: false as const, error: EQ.nameInvalid });
const FITS = [{ value: 'custom' as const, label: EQ.fitsNone }, ...EQUIPMENT.map((e) => ({ value: e, label: EQUIPMENT_LABEL[e] }))];
const fitsLabel = (d: GearDef) => (d.type === 'custom' ? EQ.fitsNone : (FITS.find((f) => f.value === d.type)?.label ?? gearName(d)));
</script>

<main class="page">
  <BackBar backLabel={EX.back} onback={back} action={def ? { label: GEAR.done, onclick: back } : undefined} />
  {#if !def}
    <div class="card note">
      <p>{equipment.status === 'ready' ? EQ.notFound : '…'}</p>
      {#if equipment.status === 'ready'}<button class="pill outline" onclick={back}>{EQ.toList}</button>{/if}
    </div>
  {:else}
    <div class="head">
      <span class="sym"><GearIcon icon={def.icon} size={28} /></span>
      <div>
        <h1>{gearName(def)}</h1>
        <p class="page-sub">{isOwn ? EQ.own : EQ.builtin} · {EQ.fitsSub(fitsLabel(def))}</p>
      </div>
    </div>

    <h2 class="label">{EQ.settings}</h2>
    <section class="card">
      <Switch label={EQ.withWeightsSwitch} hint={def.kind === 'none' ? EQ.withWeightsOff : undefined} checked={def.kind !== 'none'} onchange={(on) => askKind(on ? 'fixed' : 'none')} />
      {#if def.kind !== 'none'}
        <Segmented label={EQ.kind} options={KINDS} value={def.kind} onchange={askKind} />
      {/if}
    </section>

    <section class="card">
      <h3>{GEAR.calc}</h3>
      {#if def.kind !== 'none'}
        <div class="line">
          <b>{GEAR.rounding}</b>
          <Segmented
            label={GEAR.rounding}
            options={[
              { value: 'down', label: GEAR.roundingDown },
              { value: 'nearest', label: GEAR.roundingNearest },
            ]}
            value={def.rounding}
            onchange={(rounding) => put({ ...def, rounding })}
          />
        </div>
      {/if}
      {#if def.kind === 'stack'}
        <Switch label={GEAR.portable} hint={GEAR.portableHint} checked={def.portable} onchange={(portable) => put({ ...def, portable })} />
      {/if}
      <Switch label={GEAR.withBody} hint={def.bodyweight ? GEAR.withBodyOn : GEAR.withBodyOff} checked={!!def.bodyweight} onchange={setBody} />
      {#if def.bodyweight}
        {@const bw = def.bodyweight}
        <Stepper label={GEAR.share} unit="%" value={bw.share} step={5} min={5} max={100} onchange={(share) => put({ ...def, bodyweight: { ...bw, share } })} />
        {#if def.kind !== 'none'}
          <div class="line">
            <b>{GEAR.direction}</b>
            <Segmented
              label={GEAR.direction}
              options={[
                { value: 'adds', label: GEAR.adds },
                { value: 'assists', label: GEAR.assists },
              ]}
              value={bw.direction}
              onchange={(direction) => put({ ...def, bodyweight: { ...bw, direction } })}
            />
          </div>
        {/if}
      {/if}
    </section>

    <section class="card list">
      <LinkRow title={EQ.icon} onclick={() => (sheet = 'icon')}>
        {#snippet lead()}<GearIcon icon={def.icon} />{/snippet}
      </LinkRow>
      <LinkRow title={EQ.name} value={gearName(def)} onclick={() => (sheet = 'name')} />
      {#if isOwn}<LinkRow title={EQ.fits} value={fitsLabel(def)} onclick={() => (sheet = 'fits')} />{/if}
      <Switch label={EQ.hide} hint={EQ.hideHint} checked={def.hidden} onchange={(hidden) => put({ ...def, hidden })} />
    </section>

    <h2 class="label">{EQ.perPlace}</h2>
    {#if at.length}
      <section class="card list">
        {#each at as p (p.place.id)}
          <LinkRow
            title={p.place.name}
            sub={placeGearSummary(loadAt(p.entry, def), p.entry.count)}
            onclick={() => router.go({ tab: 'profil', view: 'geraet', id: p.place.id, gear: def.id })}
          />
        {/each}
      </section>
    {:else}
      <p class="card note">{EQ.nowhereHint}</p>
    {/if}
    {#if error && !inSheet}<p class="error" role="alert">{error}</p>{/if}
    {#if isOwn}<button class="remove" onclick={() => (sheet = 'remove')}>{EQ.remove}</button>{/if}
  {/if}
</main>

{#if def && sheet === 'icon'}
  <Sheet title={EQ.icon} onclose={close}>
    <IconGrid
      value={def.icon}
      onchange={(icon) => run(async () => {
        await equipment.saveDef({ ...def, icon });
        sheet = undefined;
      })}
    />
    {#if error}<p class="error" role="alert">{error}</p>{/if}
  </Sheet>
{:else if def && sheet === 'name'}
  <InputSheet
    title={EQ.name}
    label={EQ.name}
    value={gearName(def)}
    read={readName}
    onsave={async (t) => {
      await equipment.saveDef({ ...def, name: t.trim() });
      sheet = undefined;
    }}
    onclose={close}
  />
{:else if def && sheet === 'fits'}
  <Sheet title={EQ.fits} onclose={close}>
    <div class="choices">
      {#each FITS as f (f.value)}
        <button
          class="chip"
          aria-pressed={def.type === f.value}
          onclick={() => run(async () => {
            await equipment.saveDef({ ...def, type: f.value as Equipment | 'custom' });
            sheet = undefined;
          })}>{f.label}</button
        >
      {/each}
    </div>
    {#if error}<p class="error" role="alert">{error}</p>{/if}
  </Sheet>
{:else if def && sheet === 'remove'}
  <ConfirmSheet
    title={EQ.remove}
    text={EQ.removeAsk(gearName(def))}
    confirmLabel={EQ.remove}
    {error}
    onconfirm={() => run(async () => {
      await equipment.removeDef(def.id);
      sheet = undefined;
      // Nicht „zurück“: Der Weg kann über das gelöschte Equipment am Ort führen (P-13, B-040).
      router.replace({ tab: 'profil', view: 'equipment' });
    })}
    onclose={close}
  />
{:else if def && pendingKind}
  {@const kind = pendingKind}
  <ConfirmSheet
    title={EQ.kindChange}
    text={EQ.kindAsk(at.filter((p) => hasEntries(p.entry, def)).map((p) => p.place.name).join(', '))}
    confirmLabel={EQ.kindChange}
    {error}
    onconfirm={() => run(async () => {
      await equipment.setKind(def, kind);
      pendingKind = undefined;
    })}
    onclose={close}
  />
{/if}

<style>
  .head {
    display: flex;
    align-items: center;
    gap: 12px;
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
  .head div {
    min-width: 0;
  }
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
  .label {
    margin: 8px 0 -4px 4px;
    font-size: 13px;
    font-weight: 750;
    color: var(--ink2);
    text-transform: uppercase;
    letter-spacing: 0.4px;
  }
  .card {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .card.list {
    gap: 0;
  }
  h3 {
    margin: 0;
    font-size: 18px;
    font-weight: 750;
  }
  .line {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    min-height: 56px;
    font-size: 16px;
  }
  .line b {
    font-weight: 750;
  }
  .line :global(.seg) {
    flex: 0 1 220px;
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
  .choices {
    display: flex;
    flex-wrap: wrap;
    gap: 16px 8px;
    padding: 8px 0;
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
