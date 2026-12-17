<script lang="ts">
import { loadsOf, range, totalLoad } from '../core/equipment/loads';
import { type Gear, LOAD_KINDS, type Load, type LoadKind, loadFor, type WeightCount } from '../core/equipment/location';
import { parseDecimal } from '../core/rules/nuzzo';
import { EX, GEAR, gearName, kg, LOAD_KIND_LABEL, num, PLACES, W } from '../i18n/de';
import { equipment } from './equipment.svelte';
import { PLATES_ID, router } from './router.svelte';
import BackBar from './ui/BackBar.svelte';
import ConfirmSheet from './ui/ConfirmSheet.svelte';
import InputSheet from './ui/InputSheet.svelte';
import LinkRow from './ui/LinkRow.svelte';
import Segmented from './ui/Segmented.svelte';
import Stepper from './ui/Stepper.svelte';
import Switch from './ui/Switch.svelte';
import WeightList from './WeightList.svelte';

// Ein Gerät am Ort (Entwürfe O-Geraet, O-Barbell, O-Weste; Doku 14, E-101): Gewichtsart → Gewichte → Rechnen.
// Jede Änderung wird sofort gespeichert; „Fertig“ führt nur zurück.
interface Props {
  locId: string;
  gearId: string;
}
let { locId, gearId }: Props = $props();

const loc = $derived(equipment.location(locId));
const isPlates = $derived(gearId === PLATES_ID);
const gear = $derived(loc?.gear.find((g) => g.id === gearId));
const loads = $derived(loc && gear ? loadsOf(gear, loc) : []);
const span = $derived(range(loads));
const body = $derived(equipment.bodyweight);

/** Geräte, die nur vorhanden sind (Rower …), haben keine Gewichtsart; eigene Geräte dürfen alles. */
const KINDLESS = new Set([
  'pullupBar',
  'rings',
  'jumpRope',
  'box',
  'climbingRope',
  'ghd',
  'parallettes',
  'rower',
  'airbike',
  'skiErg',
  'bikeErg',
]);
const KINDS = LOAD_KINDS.filter((k) => k !== 'none').map((k) => ({ value: k, label: LOAD_KIND_LABEL[k] }));
const showKinds = $derived(!!gear && !KINDLESS.has(gear.type) && (gear.type !== 'custom' || gear.load.kind !== 'none'));

let sheet = $state<'base' | 'name' | 'remove' | undefined>();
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

const put = (next: Gear) => run(() => equipment.saveGear(locId, next));
const setLoad = (load: Load) => gear && put({ ...gear, load });

function setKind(k: LoadKind) {
  if (gear) setLoad(loadFor(k, gear.type));
}

function setItems(items: WeightCount[]) {
  const l = gear?.load;
  if (l?.kind === 'fixed' || l?.kind === 'bands') setLoad({ ...l, items });
  else if (l?.kind === 'plates' || l?.kind === 'stack') setLoad({ ...l, own: items });
}

function setSource(own: boolean) {
  const l = gear?.load;
  if (l?.kind !== 'plates' && l?.kind !== 'stack') return;
  const { own: _, ...rest } = l;
  setLoad(own ? { ...rest, own: [] } : rest);
}

function setBody(on: boolean) {
  if (!gear) return;
  const { bodyweight: _, ...rest } = gear;
  put(on ? { ...rest, bodyweight: { share: 100, direction: 'adds' } } : rest);
}

const readKg = (t: string) => {
  const v = parseDecimal(t);
  return v !== undefined && v <= 500 ? { ok: true as const } : { ok: false as const, error: W.invalid };
};
const readName = (t: string) =>
  t.trim() && t.trim().length <= 40 ? { ok: true as const } : { ok: false as const, error: PLACES.nameInvalid };

/** Vorschau der Gesamtlast mit Körpergewicht: leichteste bis schwerste Last (ohne Gerät nur der Körperanteil). */
const preview = $derived.by(() => {
  if (!gear?.bodyweight || !body) return undefined;
  const bw = gear.bodyweight;
  const ends = span ? [span.min, span.max] : [0];
  const totals = [...new Set(ends.map((x) => totalLoad(x, body.kg, bw)))].sort((a, b) => a - b);
  return totals.map(kg).join(' bis ');
});
</script>

<main class="page">
  <BackBar backLabel={EX.back} onback={back} action={loc && (gear || isPlates) ? { label: GEAR.done, onclick: back } : undefined} />
  {#if loc && isPlates}
    <h1>{PLACES.plates}</h1>
    <p class="page-sub">{loc.name}</p>
    <WeightList
      title={GEAR.weights}
      items={loc.plates}
      defaultCount={2}
      hint={PLACES.platesHint}
      onchange={(plates) => run(() => equipment.save({ ...loc, plates }))}
    />
  {:else if !loc || !gear}
    <div class="card note">
      <p>{equipment.status === 'ready' ? GEAR.notFound : '…'}</p>
    </div>
  {:else}
    {@const l = gear.load}
    <h1>{gearName(gear)}</h1>
    <p class="page-sub">{loc.name} · {gear.type === 'custom' ? GEAR.own : GEAR.builtin}</p>

    {#if gear.type === 'custom' || showKinds}
      <section class="card">
        <h2>{GEAR.kind}</h2>
        <!-- Eigene Geräte können auch ohne Gewicht sein (Schlitten, Matte); fünf Optionen passen nicht in eine Reihe (P-12). -->
        {#if gear.type === 'custom'}
          <Switch label={GEAR.withWeights} checked={l.kind !== 'none'} onchange={(on) => setKind(on ? 'fixed' : 'none')} />
        {/if}
        {#if showKinds}
          <Segmented label={GEAR.kind} options={KINDS} value={l.kind} onchange={setKind} />
        {/if}
      </section>
    {/if}

    {#if l.kind === 'none'}
      <section class="card">
        <Stepper label={GEAR.pieces} value={gear.count} step={1} min={1} max={20} onchange={(count) => put({ ...gear, count })} />
      </section>
    {:else if l.kind === 'fixed' || l.kind === 'bands'}
      <WeightList title={l.kind === 'bands' ? GEAR.bands : GEAR.weights} items={l.items} onchange={setItems} />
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
      </section>
    {/if}

    <section class="card">
      <h2>{GEAR.calc}</h2>
      {#if l.kind !== 'none'}
        <div class="line">
          <span class="name"><b>{GEAR.rounding}</b></span>
          <Segmented
            label={GEAR.rounding}
            options={[
              { value: 'down', label: GEAR.roundingDown },
              { value: 'nearest', label: GEAR.roundingNearest },
            ]}
            value={gear.rounding}
            onchange={(rounding) => put({ ...gear, rounding })}
          />
        </div>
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
            <span class="name"><b>{GEAR.direction}</b></span>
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
        <p class="preview">
          {#if preview && body}<b>{GEAR.preview(kg(body.kg))}</b><br />{preview}{:else}{GEAR.previewNoBody}{/if}
        </p>
      {/if}
    </section>

    <section class="card">
      <LinkRow title={GEAR.name} value={gearName(gear)} onclick={() => (sheet = 'name')} />
    </section>
    {#if error}<p class="error" role="alert">{error}</p>{/if}
    <button class="remove" onclick={() => (sheet = 'remove')}>{GEAR.remove}</button>
  {/if}
</main>

{#if gear && sheet === 'base' && (gear.load.kind === 'plates' || gear.load.kind === 'stack')}
  {@const l = gear.load}
  <InputSheet
    title={GEAR.base[l.kind]}
    label={GEAR.base[l.kind]}
    hint={`kg, ${GEAR.baseHint}`}
    value={num(l.base)}
    numeric
    read={readKg}
    onsave={async (t) => {
      await equipment.saveGear(locId, { ...gear, load: { ...l, base: parseDecimal(t) ?? 0 } });
      sheet = undefined;
    }}
    onclose={() => (sheet = undefined)}
  />
{:else if gear && sheet === 'name'}
  <InputSheet
    title={GEAR.name}
    label={GEAR.name}
    value={gearName(gear)}
    read={readName}
    onsave={async (t) => {
      await equipment.saveGear(locId, { ...gear, name: t.trim() });
      sheet = undefined;
    }}
    onclose={() => (sheet = undefined)}
  />
{:else if gear && sheet === 'remove'}
  <ConfirmSheet
    title={GEAR.remove}
    text={GEAR.removeAsk(gearName(gear))}
    confirmLabel={GEAR.remove}
    onconfirm={() => run(async () => {
      await equipment.removeGear(locId, gearId);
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
  .error {
    margin: 0;
    color: var(--err);
    font-size: 14px;
  }
</style>
