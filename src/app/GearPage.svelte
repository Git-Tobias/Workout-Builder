<script lang="ts">
import { builtinId, loadAt, type PlaceGear } from '../core/equipment/catalog';
import { loadsOf, range, totalLoad } from '../core/equipment/loads';
import type { Load, WeightCount } from '../core/equipment/location';
import { parseDecimal } from '../core/rules/nuzzo';
import { EX, GEAR, gearName, kg, LOAD_KIND_LABEL, num, PLACES, W } from '../i18n/de';
import { equipment } from './equipment.svelte';
import { router } from './router.svelte';
import BackBar from './ui/BackBar.svelte';
import ConfirmSheet from './ui/ConfirmSheet.svelte';
import GearIcon from './ui/GearIcon.svelte';
import InputSheet from './ui/InputSheet.svelte';
import LinkRow from './ui/LinkRow.svelte';
import Segmented from './ui/Segmented.svelte';
import Stepper from './ui/Stepper.svelte';
import WeightList from './WeightList.svelte';

// Equipment am Ort (E-151; Entwürfe O-Geraet, O-Barbell, O-Weste): nur was hier vorhanden ist, Gewichte → Möglich.
// Gewichtsart und Rechnen stehen beim Equipment selbst. Jede Änderung wird sofort gespeichert; „Fertig“ führt nur zurück.
interface Props {
  locId: string;
  gearId: string;
}
let { locId, gearId }: Props = $props();

const place = $derived(equipment.place(locId));
const loc = $derived(equipment.location(locId));
const def = $derived(equipment.def(gearId));
const entry = $derived(place?.gear.find((g) => g.gear === gearId));
const load = $derived(entry && def ? loadAt(entry, def) : undefined);
const isPlates = $derived(def?.type === 'plates');
/** Für „Möglich“ das aufgelöste Gerät (mit den Hantelscheiben des Ortes). */
const gear = $derived(loc?.gear.find((g) => g.id === gearId));
const loads = $derived(loc && gear ? loadsOf(gear, loc) : []);
const span = $derived(isPlates ? undefined : range(loads));
const body = $derived(equipment.bodyweight);
const platesDef = $derived(equipment.def(builtinId('plates')));
const hasPlates = $derived(!!place?.gear.some((g) => equipment.def(g.gear)?.type === 'plates'));

let sheet = $state<'base' | 'remove' | undefined>();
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

const put = (next: PlaceGear) => run(() => equipment.savePlaceGear(locId, next));
const setLoad = (l: Load) => entry && put({ ...entry, load: l });

function setItems(items: WeightCount[]) {
  if (load?.kind === 'fixed' || load?.kind === 'bands') setLoad({ ...load, items });
  else if (load?.kind === 'plates' || load?.kind === 'stack') setLoad({ ...load, own: items });
}

function setSource(own: boolean) {
  if (load?.kind !== 'plates' && load?.kind !== 'stack') return;
  const { own: _, ...rest } = load;
  setLoad(own ? { ...rest, own: [] } : rest);
}

const readKg = (t: string) => {
  const v = parseDecimal(t);
  return v !== undefined && v <= 500 ? { ok: true as const } : { ok: false as const, error: W.invalid };
};

/** Vorschau der Gesamtlast mit Körpergewicht: leichteste bis schwerste Last (ohne Gewichte nur der Körperanteil). */
const preview = $derived.by(() => {
  if (!def?.bodyweight || !body) return undefined;
  const bw = def.bodyweight;
  const ends = span ? [span.min, span.max] : [0];
  const totals = ends.map((x) => totalLoad(x, body.kg, bw)).sort((a, b) => a - b);
  return GEAR.span(kg(totals[0] ?? 0), kg(totals.at(-1) ?? 0));
});
</script>

<main class="page">
  <BackBar backLabel={EX.back} onback={back} action={place && def && entry ? { label: GEAR.done, onclick: back } : undefined} />
  {#if !place || !def || !entry || !load}
    <div class="card note">
      <p>{equipment.status === 'ready' ? GEAR.notFound : '…'}</p>
    </div>
  {:else}
    {@const l = load}
    <div class="head">
      <span class="sym"><GearIcon icon={def.icon} size={28} /></span>
      <div>
        <h1>{gearName(def)}</h1>
        <p class="page-sub">{place.name} · {LOAD_KIND_LABEL[l.kind]}</p>
      </div>
    </div>

    {#if l.kind === 'none'}
      <section class="card">
        <Stepper label={GEAR.pieces} value={entry.count} step={1} min={1} max={20} onchange={(count) => put({ ...entry, count })} />
      </section>
    {:else if l.kind === 'fixed' || l.kind === 'bands'}
      <WeightList
        title={l.kind === 'bands' ? GEAR.bands : GEAR.weights}
        items={l.items}
        defaultCount={isPlates ? 2 : 1}
        hint={isPlates ? PLACES.platesHint : undefined}
        onchange={setItems}
      />
    {:else}
      <section class="card">
        <button class="line" onclick={() => (sheet = 'base')}>
          <span class="name"><b>{GEAR.base[l.kind]}</b><small>{GEAR.baseHint}</small></span>
          <b>{kg(l.base)}</b>
        </button>
        <div class="line">
          <span class="name"><b>{l.kind === 'plates' ? GEAR.source : GEAR.inserts}</b></span>
          <Segmented
            label={GEAR.source}
            options={[
              { value: 'loc', label: GEAR.sourceLocation },
              { value: 'own', label: GEAR.sourceOwn },
            ]}
            value={l.own ? 'own' : 'loc'}
            onchange={(v) => setSource(v === 'own')}
          />
        </div>
      </section>
      {#if l.own}
        <WeightList title={l.kind === 'plates' ? GEAR.source : GEAR.inserts} items={l.own} defaultCount={l.kind === 'plates' ? 2 : 1} onchange={setItems} />
      {:else if !hasPlates && platesDef}
        <div class="card warn">
          <p>{GEAR.platesMissing}</p>
          <button class="pill outline" onclick={() => run(() => equipment.addToPlace(locId, platesDef))}>{GEAR.platesAdd}</button>
        </div>
      {/if}
    {/if}

    {#if l.kind !== 'none' && !isPlates}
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
      </section>
    {/if}
    {#if def.bodyweight}
      <p class="preview">
        {#if preview && body}<b>{GEAR.preview(kg(body.kg))}</b><br />{preview}{:else}{GEAR.previewNoBody}{/if}
      </p>
    {/if}

    <section class="card list">
      <LinkRow title={GEAR.settingsLink} onclick={() => router.go({ tab: 'profil', view: 'equip', id: def.id })} />
    </section>
    {#if error}<p class="error" role="alert">{error}</p>{/if}
    <button class="remove" onclick={() => (sheet = 'remove')}>{GEAR.remove}</button>
  {/if}
</main>

{#if entry && sheet === 'base' && (load?.kind === 'plates' || load?.kind === 'stack')}
  {@const l = load}
  <InputSheet
    title={GEAR.base[l.kind]}
    label={GEAR.base[l.kind]}
    hint={`kg, ${GEAR.baseHint}`}
    value={num(l.base)}
    numeric
    read={readKg}
    onsave={async (t) => {
      await equipment.savePlaceGear(locId, { ...entry, load: { ...l, base: parseDecimal(t) ?? 0 } });
      sheet = undefined;
    }}
    onclose={() => (sheet = undefined)}
  />
{:else if def && sheet === 'remove'}
  <ConfirmSheet
    title={GEAR.remove}
    text={GEAR.removeAsk(gearName(def))}
    confirmLabel={GEAR.remove}
    onconfirm={() => run(async () => {
      await equipment.removeFromPlace(locId, gearId);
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
