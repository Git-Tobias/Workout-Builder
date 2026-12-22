<script lang="ts">
import { type ExtraType, extraGear, extraGearsAt, extraKind, extraLoad, extraLoads, extrasAt } from '../../core/equipment/extra';
import { loadsOf } from '../../core/equipment/loads';
import { gearFor, type Location } from '../../core/equipment/location';
import {
  type Exercise,
  extrasOf,
  hasRanges,
  hasWeights,
  isUnilateral,
  measureOfKind,
  measuresOf,
  targetKindsOf,
} from '../../core/library/exercise';
import { fromPace, paceStepper, paceUnit, toPace } from '../../core/rules/pace';
import { type Range, rangeForReps } from '../../core/rules/ranges';
import { tempoAt } from '../../core/rules/tempo';
import type { Entry, Measure, Module, TempoKind, WorkRange } from '../../core/timer/model';
import { withTotal } from '../../core/workout/body';
import { entryLoad, extraOf, targetKg, typicalReps } from '../../core/workout/edit';
import {
  ED,
  EX,
  EXTRA_LABEL,
  entryDoseLabel,
  equipLabelAt,
  gearName,
  kg,
  kgLabel,
  MEASURE_LABEL,
  num,
  PACE,
  roundReason,
  SIDE_FLOW_LABEL,
  TEMPO_KIND_LABEL,
} from '../../i18n/de';
import Segmented from '../ui/Segmented.svelte';
import Sheet from '../ui/Sheet.svelte';
import Stepper from '../ui/Stepper.svelte';

// Ein Eintrag im Modul (Entwurf S-Eintrag, P-Warnung): Dosis, Messart, Arbeitsgewicht, Seiten.
interface Props {
  entry: Entry;
  module: Module;
  exercise: Exercise | undefined;
  location: Location | undefined;
  /** Aktuelles Körpergewicht aus dem Profil für die BW-Gesamtlast (E-158). */
  bodyweight: number | undefined;
  isFirst: boolean;
  isLast: boolean;
  onchange: (e: Entry) => void;
  onmove: (by: -1 | 1) => void;
  onduplicate: () => void;
  onremove: () => void;
  onclose: () => void;
}
let {
  entry: e,
  module: m,
  exercise: ex,
  location,
  bodyweight,
  isFirst,
  isLast,
  onchange,
  onmove,
  onduplicate,
  onremove,
  onclose,
}: Props = $props();

const WORK_RANGES: readonly WorkRange[] = ['Heavy', 'Moderate', 'Light', 'Volume'];
const STEP: Record<Measure, number> = { reps: 1, seconds: 5, calories: 1, meters: 10 };
const DEFAULT: Record<Measure, number> = { reps: 10, seconds: 30, calories: 15, meters: 200 };

type Mode = 'schema' | 'factor' | 'fixed' | 'max';
const mode = $derived<Mode>(e.dose.mode === 'schema' ? (e.dose.factor === 1 ? 'schema' : 'factor') : e.dose.mode);
const hasSchema = $derived(!!m.schema?.length);
const modes = $derived(
  (hasSchema ? (['schema', 'factor', 'fixed', 'max'] as const) : (['fixed', 'max'] as const)).map((k) => ({
    value: k,
    label: ED.doseModes[k],
  })),
);

function setMode(k: Mode) {
  const dose =
    k === 'schema'
      ? { mode: 'schema' as const, factor: 1 }
      : k === 'factor'
        ? { mode: 'schema' as const, factor: 2 }
        : k === 'max'
          ? { mode: 'max' as const }
          : { mode: 'fixed' as const, value: DEFAULT[e.measure] };
  onchange({ ...e, dose });
}

/** Einheiten der Tempi der Übung und immer Zeit (E-160); eine ältere Wahl bleibt sichtbar. */
const measures = $derived.by(() => {
  if (!ex) return [];
  const list = measuresOf(ex);
  const all = list.includes(e.measure) ? list : [e.measure, ...list];
  return all.length > 1 ? all.map((x) => ({ value: x, label: MEASURE_LABEL[x] })) : [];
});

/** Ziel-Tempo (E-160): genau eins der Tempi der Übung, die nicht Wdh sind; vorbelegt aus dem Steckbrief. */
const targets = $derived(targetKindsOf(ex, e.target?.kind));
function setTarget(k: TempoKind | 'none') {
  const { target: _, ...rest } = e;
  if (k === 'none' || !ex) return onchange(rest);
  const range = entryRange?.toLowerCase() as Range | undefined;
  onchange({ ...rest, target: { kind: k, per10: tempoAt(ex, measureOfKind(k), range) } });
}

/** Gewichte am Ort für das Gerät der Übung bzw. den Zusatz (E-156); ohne Ort in 2,5-kg-Schritten. */
/** Stück gleichzeitig: Anzahl des Eintrags vor dem Steckbrief (B-081). */
const count = $derived(e.load?.count ?? ex?.equipmentCount ?? 1);
const gear = $derived(location && ex ? gearFor(location, ex, count) : undefined);
const extra = $derived(extraOf(e.load));
/** Zusatz, der laut Steckbrief zur Übung passt (E-157); leer = kein Zusatz und keine BW-Arbeitsgewichte im Blatt. */
const allowed = $derived(ex ? extrasOf(ex) : []);
const ranged = $derived(!!ex && hasRanges(ex));
const entryRange = $derived(ranged ? e.load?.range : undefined);
const loads = $derived(
  location && extra ? extraLoads(location, extra, e.load, allowed) : location && gear ? loadsOf(gear, location, count) : [],
);

// Zusatz bei Körpergewichtsübungen (E-163): ein Chip je passender Art, am Ort nur die vorhandenen.
const extraChips = $derived(location ? extrasAt(location, allowed).map((s) => s.type) : allowed);
/** Zusatz, den der Eintrag nutzt: am Ort Art und Equipment; fehlt er am Ort, keiner (nur BW). */
const slot = $derived(location && extra ? extraGear(location, extra, e.load, allowed) : undefined);
/** Gewählte Art: am Ort die genutzte, ohne Ort die gespeicherte bzw. die erste passende dieser Wirkung. */
const extraChosen = $derived.by(() => {
  if (!extra) return undefined;
  if (location) return slot?.type;
  return e.load?.via ?? allowed.find((t) => extraKind(t) === extra);
});
/** Mehrere Equipments der gewählten Art am Ort: zweite Zeile zur Wahl (E-163). */
const extraGears = $derived(location && slot ? extraGearsAt(location, slot.type) : []);
/** Begründung, wenn die Last am Ort vom Ziel abweicht oder der Zusatz dort fehlt (E-162, E-163). */
const reason = $derived(ex ? roundReason(ex, location, e.load) : undefined);

/**
 * Neue Beschriftung samt Zusatz, damit Zeile, Bereitlegen und Timer dasselbe zeigen; nach einer Änderung des Zusatzes
 * dazu die Gesamtlast mit dem Körpergewicht von heute, damit der Zusatz später dem Körpergewicht folgt (E-158).
 */
function withLabel(entry: Entry, retotal = true): Entry {
  if (!ex) return entry;
  const next = retotal && entry.load ? { ...entry, load: withTotal(ex, entry.load, bodyweight) } : entry;
  const { equipment: _, ...rest } = next;
  const label = equipLabelAt(ex, location, next.load);
  return label ? { ...rest, equipment: label } : rest;
}

/** Der Bereich bleibt beim Wechsel stehen; „Ohne“ mit Bereich = nur BW (E-157). */
/** Equipment der gewählten Art am Ort wählen (E-163); das Ziel bleibt, gerundet auf dieses Equipment. */
function setExtraGear(id: string) {
  if (!extraChosen) return;
  const { load: _, ...rest } = e;
  const range = entryRange;
  onchange(withLabel({ ...rest, load: { ...(range ? { range } : {}), ...extraLoad(location, extraChosen, targetKg(e.load), id) } }));
}

function setExtra(t: ExtraType | 'none') {
  const { load: _, ...rest } = e;
  const range = entryRange;
  if (t === 'none') {
    onchange(withLabel(range ? { ...rest, load: { range, kind: 'bodyweight' } } : rest));
    return;
  }
  const kgNow = e.load?.kind === extraKind(t) ? targetKg(e.load) : undefined;
  onchange(withLabel({ ...rest, load: { ...(range ? { range } : {}), ...extraLoad(location, t, kgNow) } }));
}

function stepKg(by: -1 | 1) {
  const cur = e.load?.kg ?? 0;
  let next: number | undefined;
  if (loads.length) next = by > 0 ? loads.find((x) => x > cur + 1e-6) : [...loads].reverse().find((x) => x < cur - 1e-6);
  else next = Math.max(0, cur + by * 2.5) || undefined;
  if (next === undefined) return;
  // Ein gewähltes Gewicht ist das neue Ziel (E-162).
  const { want: _, ...load } = e.load ?? {};
  const changed = { ...e, load: { ...load, kg: next } };
  onchange(extra ? withLabel(changed) : changed);
}

function setRange(r: WorkRange | 'none') {
  if (r === 'none') {
    const { load: _, ...rest } = e;
    onchange(ex && !hasWeights(ex) ? withLabel(rest) : rest);
  } else if (ex) {
    const next = { ...e, load: entryLoad(ex, r, location, bodyweight) };
    // Die Gesamtlast kommt hier aus dem Steckbrief und bleibt, auch wenn der Zusatz am Ort gerundet ist.
    onchange(hasWeights(ex) ? next : withLabel(next, false));
  }
}

function bilateral() {
  const { sides: _, ...rest } = e;
  onchange(rest);
}

// Hinweis, wenn Wdh und Bereich nicht zusammenpassen (E-103): nie eine Sperre, nur ein Vorschlag.
const mismatch = $derived.by(() => {
  const reps = typicalReps(e, m);
  const chosen = e.load?.range;
  if (reps === undefined || !chosen || !ex) return undefined;
  const fitsKey = rangeForReps(reps);
  const fits = (fitsKey.charAt(0).toUpperCase() + fitsKey.slice(1)) as WorkRange;
  if (fits === chosen) return undefined;
  return { reps: num(Math.round(reps)), fits, chosen, load: entryLoad(ex, fits, location, bodyweight) };
});
</script>

<Sheet title={e.name} {onclose}>
  <p class="sub">{m.role}{m.schema?.length ? ` · ${m.schema.join('-')}` : ''}</p>

  {#if measures.length}
    <div class="line">
      <span class="label">{ED.measure}</span>
      <Segmented
        label={ED.measure}
        options={measures}
        value={e.measure}
        onchange={(measure) => onchange({ ...e, measure, dose: e.dose.mode === 'fixed' ? { mode: 'fixed', value: DEFAULT[measure] } : e.dose })}
      />
    </div>
  {/if}

  <Segmented label={ED.dose} options={modes} value={hasSchema || mode === 'fixed' || mode === 'max' ? mode : 'fixed'} onchange={setMode} />
  {#if e.dose.mode === 'fixed'}
    {@const d = e.dose}
    <Stepper
      label={ED.value}
      unit={MEASURE_LABEL[e.measure]}
      value={d.value}
      step={STEP[e.measure]}
      min={STEP[e.measure]}
      max={10000}
      onchange={(value) => onchange({ ...e, dose: { mode: 'fixed', value } })}
    />
  {:else if e.dose.mode === 'schema' && mode === 'factor'}
    <Stepper label={ED.factor} value={e.dose.factor} step={0.5} min={0.5} max={10} onchange={(factor) => onchange({ ...e, dose: { mode: 'schema', factor } })} />
  {/if}
  <!-- Beim Schema die ausgerechneten Mengen; eine feste Zahl zeigt schon der Zähler (E-174). -->
  {#if e.dose.mode === 'schema'}<p class="preview">{entryDoseLabel(e, m)}</p>{/if}

  {#if targets.length}
    <div class="group" role="group" aria-label={ED.target}>
      <span class="label">{ED.target}</span>
      <div class="chips">
        <button class="chip" aria-pressed={!e.target} onclick={() => setTarget('none')}>{ED.targetNone}</button>
        {#each targets as k (k)}
          <button class="chip" aria-pressed={e.target?.kind === k} onclick={() => setTarget(k)}>{TEMPO_KIND_LABEL[k]}</button>
        {/each}
      </div>
    </div>
    {#if e.target}
      {@const t = e.target}
      {@const u = paceUnit(t.kind)}
      <Stepper
        label={ED.targetValue}
        unit={PACE.unit(u, measureOfKind(t.kind))}
        value={toPace(u, t.per10)}
        {...paceStepper(u, measureOfKind(t.kind))}
        format={(v) => PACE.value(u, v)}
        onchange={(v) => onchange({ ...e, target: { kind: t.kind, per10: fromPace(u, v) } })}
      />
    {/if}
  {/if}

  {#if ranged}
    <div class="group" role="group" aria-label={ED.load}>
      <span class="label">{ED.load}</span>
      <div class="chips">
        <!-- Der Standard zuerst, wie bei Ziel-Tempo und Zusatz; bei Körpergewicht heißt er BW (E-174). -->
        <button class="chip" aria-pressed={!e.load} onclick={() => setRange('none')}>{ex && hasWeights(ex) ? ED.loadNone : ED.loadBody}</button>
        {#each WORK_RANGES as r (r)}
          <button class="chip" aria-pressed={e.load?.range === r} onclick={() => setRange(r)}>{r}</button>
        {/each}
      </div>
    </div>
    {#if e.load && ex && hasWeights(ex)}
      <div class="line" role="group" aria-label={ED.kg}>
        <span class="label">{ED.kg}{#if (e.load.count ?? 1) > 1}<small> × {e.load.count}</small>{/if}</span>
        <span class="ctl">
          <button class="pm" aria-label="{ED.kg} weniger" onclick={() => stepKg(-1)}>−</button>
          <output>{e.load.kg === undefined ? '–' : kg(e.load.kg)}</output>
          <button class="pm" aria-label="{ED.kg} mehr" onclick={() => stepKg(1)}>+</button>
        </span>
      </div>
      {#if reason}<p class="hint">{reason}</p>{/if}
    {/if}
    {#if mismatch}
      <div class="warn" role="status">
        <p>{ED.rangeMismatch(mismatch.reps, mismatch.fits, mismatch.chosen)}</p>
        <button class="pill take" onclick={() => mismatch && setRange(mismatch.fits)}>
          {ED.takeRange(mismatch.fits, kgLabel(mismatch.load))}
        </button>
      </div>
    {/if}
  {/if}

  {#if allowed.length || extra}
    <div class="group" role="group" aria-label={ED.extra}>
      <span class="label">{ED.extra}</span>
      <div class="chips">
        <button class="chip" aria-pressed={!extra} onclick={() => setExtra('none')}>{ED.extraNone}</button>
        {#each extraChips as t (t)}
          <button class="chip" aria-pressed={extraChosen === t} onclick={() => setExtra(t)}>{EXTRA_LABEL[t]}</button>
        {/each}
      </div>
    </div>
    {#if extraGears.length > 1}
      <div class="group" role="group" aria-label={ED.extraGear}>
        <span class="label">{ED.extraGear}</span>
        <div class="chips">
          {#each extraGears as g (g.id)}
            <button class="chip" aria-pressed={slot?.gear.id === g.id} onclick={() => setExtraGear(g.id)}>{gearName(g)}</button>
          {/each}
        </div>
      </div>
    {/if}
    {#if extra && e.load && (!location || slot)}
      <div class="line" role="group" aria-label={ED.extraKg(extra)}>
        <span class="label">{ED.extraKg(extra)}</span>
        <span class="ctl">
          <button class="pm" aria-label="{ED.extraKg(extra)} weniger" onclick={() => stepKg(-1)}>−</button>
          <output>{kgLabel(e.load) ?? '–'}</output>
          <button class="pm" aria-label="{ED.extraKg(extra)} mehr" onclick={() => stepKg(1)}>+</button>
        </span>
      </div>
      {#if reason}<p class="hint">{reason}</p>{/if}
    {:else if reason}
      <p class="hint">{reason}</p>
    {/if}
  {/if}

  <!-- Der Regler „Einseitig“ der Übung schaltet die Wahl frei (E-169); ein gespeicherter Ablauf bleibt änderbar und entfernbar. -->
  {#if (ex && isUnilateral(ex)) || e.sides}
    <div class="group" role="group" aria-label={ED.sides}>
      <span class="label">{ED.sides}</span>
      <div class="chips">
        {#each ['sequential', 'alternating', 'perRound'] as const as s (s)}
          <button class="chip" aria-pressed={e.sides === s} onclick={() => onchange({ ...e, sides: s })}>{SIDE_FLOW_LABEL[s]}</button>
        {/each}
        {#if !ex || !isUnilateral(ex)}
          <button class="chip" aria-pressed={!e.sides} onclick={bilateral}>{EX.bilateral}</button>
        {/if}
      </div>
    </div>
  {/if}

  <div class="actions">
    <button class="pill outline" disabled={isFirst} onclick={() => onmove(-1)} aria-label={ED.up}>↑</button>
    <button class="pill outline" disabled={isLast} onclick={() => onmove(1)} aria-label={ED.down}>↓</button>
    <button class="pill outline" onclick={onduplicate}>{ED.duplicate}</button>
    <button class="pill outline danger" onclick={onremove}>{ED.remove}</button>
  </div>
  <button class="pill solid" onclick={onclose}>{ED.done}</button>
</Sheet>

<style>
  .sub {
    margin: -8px 0 0;
    font-size: 13px;
    color: var(--ink2);
  }
  .label {
    font-size: 14px;
    font-weight: 650;
    color: var(--ink2);
  }
  .group {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 16px 8px;
    padding: 4px 0;
  }
  .line {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    min-height: 56px;
  }
  .line :global(.seg) {
    flex: 0 1 240px;
  }
  .preview {
    margin: 0;
    padding: 12px 14px;
    border-radius: 16px;
    background: var(--acc-soft);
    color: var(--acc-ink);
    font-size: 18px;
    font-weight: 750;
    text-align: center;
  }
  .ctl {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  output {
    min-width: 72px;
    text-align: center;
    font-size: 18px;
    font-weight: 750;
  }
  .pm {
    position: relative;
    width: 32px;
    height: 32px;
    padding: 0;
    border-radius: 50%;
    background: var(--chip);
    font-size: 22px;
    font-weight: 700;
    line-height: 1;
  }
  .pm::after {
    content: "";
    position: absolute;
    inset: -8px;
  }
  .hint {
    margin: 0;
    font-size: 13px;
    color: var(--ink2);
  }
  .warn {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 12px 14px;
    border-radius: 16px;
    background: var(--warn-bg);
    color: var(--warn-fg);
  }
  .warn p {
    margin: 0;
    font-size: 14px;
    font-weight: 650;
  }
  .take {
    min-height: 48px;
    align-self: flex-start;
    padding: 0 16px;
    border: 2px solid currentColor;
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .actions .pill {
    min-width: 56px;
    padding: 0 16px;
  }
  .actions .danger {
    color: var(--err);
  }
  .pill:disabled {
    opacity: 0.35;
  }
</style>
