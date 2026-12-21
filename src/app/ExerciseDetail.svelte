<script lang="ts">
import { autoGear, enough, fits, type Gear, gearFor, type Location, NO_GEAR } from '../core/equipment/location';
import { isChanged } from '../core/library/edit';
import { START_EXERCISES } from '../core/library/start-exercises';
import {
  EX,
  exerciseEquipLabel,
  GEAR,
  gearName,
  LIB,
  num,
  PATTERN_LABEL,
  placeGearSummary,
  SIDE_FLOW_LABEL,
  TEMPO_KIND_LABEL,
} from '../i18n/de';
import { equipment } from './equipment.svelte';
import LoadCard from './LoadCard.svelte';
import { library } from './library.svelte';
import { router } from './router.svelte';
import BackBar from './ui/BackBar.svelte';
import ChoiceSheet from './ui/ChoiceSheet.svelte';
import GearIcon from './ui/GearIcon.svelte';
import LinkRow from './ui/LinkRow.svelte';
import Switch from './ui/Switch.svelte';

// Steckbrief ansehen (Doku 12, Entwurf BI-Steckbrief). Arbeitsgewichte, Verlauf und „In Workouts“ folgen in M2.3/M2.5.
interface Props {
  id: string;
}
let { id }: Props = $props();

const e = $derived(library.get(id));
const standard = $derived(START_EXERCISES.find((s) => s.id === id));
const changed = $derived(e ? isChanged(e, standard) : false);
const places = $derived(equipment.data.locations);

/** Zeile „Je Ort“ (E-154): Equipment, das die Übung dort nutzt, und ob es eine eigene Wahl ist. */
function placeRow(loc: Location) {
  if (!e) return { sub: '', warn: false };
  const choice = e.gearAt?.[loc.id];
  if (choice === NO_GEAR) return { sub: GEAR.none, warn: false };
  const g = gearFor(loc, e);
  if (!g) return { sub: GEAR.nothing, warn: true };
  const text = `${gearName(g)} · ${placeGearSummary(g, loc)}`;
  const own = choice !== undefined && g.id === choice;
  const short = shortage(g, e.equipmentCount);
  if (short) return { sub: `${text} · ${short}`, warn: true, icon: g.icon };
  return { sub: own ? text : `${text} · ${GEAR.auto}`, warn: false, icon: g.icon };
}

/** Reicht die Anzahl gleichzeitig nicht: „nur 1 Stück“ bzw. bei Einzeln „keine 2 gleichen“ (E-166). */
function shortage(g: Gear, n: number): string | undefined {
  if (enough(g, n)) return undefined;
  return g.load.kind === 'fixed' ? GEAR.noSame(n) : GEAR.onlyPieces(g.count);
}

let picking = $state<Location | undefined>();
let pickError = $state('');
const pickChoices = $derived.by(() => {
  const loc = picking;
  const need = e?.equipment;
  if (!loc || !need) return [];
  const auto = autoGear(loc, need, e?.equipmentCount ?? 1);
  return [
    { id: '', name: GEAR.autoTitle, sub: auto ? GEAR.autoPick(gearName(auto)) : GEAR.autoNone, warn: !auto },
    // Nur, was als Art der Übung nutzbar ist, nie Zusatz-Equipment (E-157).
    ...loc.gear.filter((g) => fits(g, need)).map((g) => ({ id: g.id, name: gearName(g), sub: placeGearSummary(g, loc) })),
    { id: NO_GEAR, name: GEAR.none, sub: GEAR.noneHint },
  ];
});

async function pickGear(choice: string) {
  const loc = picking;
  if (!e || !loc) return;
  const { [loc.id]: _, ...rest } = e.gearAt ?? {};
  const next = choice ? { ...rest, [loc.id]: choice } : rest;
  const { gearAt: __, ...base } = e;
  pickError = '';
  try {
    await library.save(Object.keys(next).length ? { ...base, gearAt: next } : base);
    picking = undefined;
  } catch (err) {
    pickError = `${EX.saveError} ${String(err)}`;
  }
}

const sub = $derived.by(() => {
  if (!e) return '';
  const parts = [exerciseEquipLabel(e)];
  parts.push(e.unilateral && e.sides ? `${EX.unilateral}, ${SIDE_FLOW_LABEL[e.sides]}` : EX.bilateral);
  if (e.source === 'own') parts.push(EX.own);
  else if (changed) parts.push(EX.changed);
  return parts.join(' · ');
});

let error = $state('');
async function toggleMine() {
  try {
    error = '';
    await library.toggleMine(id);
  } catch (err) {
    error = `${EX.saveError} ${String(err)}`;
  }
}
</script>

<main class="page">
  <BackBar
    backLabel={EX.back}
    onback={() => router.back({ tab: 'bibliothek', view: 'uebungen' })}
    action={e ? { label: EX.edit, onclick: () => router.go({ tab: 'bibliothek', view: 'bearbeiten', id }) } : undefined}
  />

  {#if library.status !== 'ready'}
    <p class="card note">…</p>
  {:else if !e}
    <div class="card note">
      <p>{EX.notFound}</p>
      <button class="pill outline" onclick={() => router.go({ tab: 'bibliothek', view: 'uebungen' })}>{EX.toList}</button>
    </div>
  {:else}
    <h1>{e.name}</h1>
    <p class="sub">{sub}</p>
    {#if e.primary || e.secondary.length}
      <ul class="pats" aria-label={EX.primary}>
        {#if e.primary}<li class="primary">{PATTERN_LABEL[e.primary]}</li>{/if}
        {#each e.secondary as s (s.pattern)}<li>{PATTERN_LABEL[s.pattern]} × {num(s.factor)}</li>{/each}
      </ul>
    {/if}

    <section class="card">
      <Switch label={EX.mine} checked={e.mine} onchange={toggleMine} />
      {#if error}<p class="error" role="alert">{error}</p>{/if}
    </section>

    <LoadCard exercise={e} />

    {#if e.equipment}
      <section class="card">
        <h2>{GEAR.perPlace}</h2>
        {#if !places.length}
          <p class="muted">{GEAR.noPlaces}</p>
        {:else}
          {#each places as loc (loc.id)}
            {@const row = placeRow(loc)}
            <LinkRow title={loc.name} sub={row.sub} warn={row.warn} onclick={() => ((pickError = ''), (picking = loc))}>
              {#snippet lead()}<GearIcon icon={row.icon ?? 'generic'} />{/snippet}
            </LinkRow>
          {/each}
        {/if}
      </section>
    {/if}

    {#if e.cue}
      <section class="card">
        <h2 class="small">{EX.cue}</h2>
        <p>{e.cue}</p>
      </section>
    {/if}

    <section class="card">
      <h2>{EX.details}</h2>
      <dl>
        <div>
          <dt>{EX.tempi}</dt>
          <dd>{e.tempi.length ? e.tempi.map((k, i) => (i === 0 ? `${TEMPO_KIND_LABEL[k]} · ${EX.standardMeasure}` : TEMPO_KIND_LABEL[k])).join(', ') : EX.onlyTime}</dd>
        </div>
        <div>
          <dt>{EX.equipment}</dt>
          <dd>{e.equipment ? exerciseEquipLabel(e) : '–'}</dd>
        </div>
        {#if e.unilateral && e.sides}<div><dt>{EX.sideFlow}</dt><dd>{SIDE_FLOW_LABEL[e.sides]}</dd></div>{/if}
        {#if e.aliases?.length}<div><dt>{EX.aliases}</dt><dd>{e.aliases.join(', ')}</dd></div>{/if}
      </dl>
    </section>
    <p class="more">{EX.more}</p>
  {/if}
</main>

{#if picking && e}
  <ChoiceSheet
    title={GEAR.pickTitle(picking.name)}
    choices={pickChoices}
    value={pickChoices.find((c) => c.id === e.gearAt?.[picking?.id ?? ''])?.id ?? ''}
    onchoose={pickGear}
    onclose={() => (picking = undefined)}
    hint={GEAR.pickHint(e.name)}
    error={pickError}
  />
{/if}

<style>
  h1 {
    margin: 0;
    font-size: 30px;
    font-weight: 800;
    line-height: 1.1;
  }
  .sub {
    margin: -4px 0 0;
    font-size: 14px;
    color: var(--ink2);
  }
  .pats {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .pats li {
    min-height: 32px;
    display: flex;
    align-items: center;
    padding: 0 12px;
    border-radius: 999px;
    background: var(--chip);
    font-size: 14px;
    font-weight: 650;
  }
  .pats .primary {
    background: var(--acc);
    color: var(--on-acc);
  }
  h2 {
    margin: 0 0 4px;
    font-size: 18px;
    font-weight: 750;
  }
  h2.small {
    font-size: 13px;
    font-weight: 650;
    color: var(--ink2);
  }
  .card p {
    margin: 0;
    font-size: 16px;
    line-height: 1.4;
  }
  dl {
    margin: 0;
  }
  dl div {
    display: flex;
    justify-content: space-between;
    gap: 16px;
    min-height: 48px;
    align-items: center;
    border-bottom: 1px solid var(--line);
  }
  dl div:last-child {
    border-bottom: 0;
  }
  dt {
    font-size: 14px;
    color: var(--ink2);
  }
  dd {
    margin: 0;
    font-size: 16px;
    font-weight: 700;
    text-align: right;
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
  .muted {
    font-size: 14px;
    color: var(--ink2);
  }
  .more {
    margin: 0;
    font-size: 13px;
    color: var(--ink2);
  }
</style>
