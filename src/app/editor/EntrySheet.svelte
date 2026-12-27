<script lang="ts">
import {
  type ExtraType,
  extraGear,
  extraGearsAt,
  extraKind,
  extraLoad,
  extraLoads,
  extrasAt,
  signedLoads,
} from '../../core/equipment/extra';
import { loadsOf } from '../../core/equipment/loads';
import { gearFor, type Location } from '../../core/equipment/location';
import {
  type Exercise,
  extrasOf,
  hasRanges,
  hasWeights,
  isUnilateral,
  MAX_KG,
  measureOfKind,
  measuresOf,
  oneRmOf,
  targetKindsOf,
} from '../../core/library/exercise';
import { fromPace, paceStepper, paceUnit, toPace } from '../../core/rules/pace';
import { type Range, rangeForReps } from '../../core/rules/ranges';
import { tempoAt } from '../../core/rules/tempo';
import { allowsInsert, insertOf, roundCount } from '../../core/timer/dose';
import type { Entry, Measure, Module, TempoKind, WorkRange } from '../../core/timer/model';
import { keepRange } from '../../core/workout/body';
import {
  AMOUNT_STEP,
  asInsert,
  DEFAULT_VALUE,
  defaultDose,
  entryLoad,
  extraOf,
  fitDose,
  isOpenRpe,
  loadAt,
  loadsOver,
  rampSize,
  rampStart,
  restedSet,
  rpeKg,
  rpeLoad,
  sideTurns,
  targetKg,
  typicalReps,
  withRpe,
} from '../../core/workout/edit';
import { MIN_INSERT_SEC } from '../../core/workout/schema';
import {
  ED,
  EX,
  EXTRA_LABEL,
  entryDoseLabel,
  equipLabelAt,
  GOAL,
  gearName,
  goalHint,
  INSERT,
  kgLabel,
  loadLabel,
  MEASURE_LABEL,
  num,
  PACE,
  restedLabel,
  roundReason,
  SIDE_FLOW_LABEL,
  sequence,
  setsTime,
  TEMPO_KIND_LABEL,
} from '../../i18n/de';
import RpeHelp from '../help/RpeHelp.svelte';
import Icon from '../ui/Icon.svelte';
import NumberField from '../ui/NumberField.svelte';
import Preview from '../ui/Preview.svelte';
import RpeCells from '../ui/RpeCells.svelte';
import Segmented from '../ui/Segmented.svelte';
import Sheet from '../ui/Sheet.svelte';
import StepButton from '../ui/StepButton.svelte';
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
const DOSE_MIN: Record<Measure, number> = { reps: 1, seconds: 5, calories: 1, meters: 1 };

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
          : e.dose.mode === 'schema'
            ? // Eigene Menge statt Schema: die mittlere Menge als Start.
              fitDose(e, m, { ...m, schema: [] }).dose
            : { mode: 'fixed' as const, value: DEFAULT_VALUE[e.measure] };
  onchange({ ...e, dose });
}

// —— Einschub (E-264): höchstens einer je Modul ——
const canInsert = $derived(allowsInsert(m.format.kind) && (!!e.insert || !insertOf(m)));
const WHEN = (['round', 'insert'] as const).map((value) => ({ value, label: INSERT.when[value] }));
function setWhen(when: 'round' | 'insert') {
  const { insert: _, ...rest } = e;
  onchange(when === 'insert' ? asInsert(rest, m) : rest);
}

/** Einheiten der Tempi der Übung und immer Zeit (E-160); eine ältere Wahl bleibt sichtbar. */
const measures = $derived.by(() => {
  if (!ex) return [];
  const list = measuresOf(ex);
  const all = list.includes(e.measure) ? list : [e.measure, ...list];
  return all.length > 1 ? all.map((x) => ({ value: x, label: MEASURE_LABEL[x] })) : [];
});

/** Notiz nur für dieses Workout (E-049); leer gibt es keine. */
function setNote(text: string) {
  const { note: _, ...rest } = e;
  onchange(text.trim() ? { ...rest, note: text } : rest);
}

/** Ziel-Tempo (E-160): genau eins der Tempi der Übung, die nicht Wdh sind; vorbelegt aus dem Steckbrief. */
const targets = $derived(targetKindsOf(ex, e.target?.kind));
function setTarget(k: TempoKind | 'none') {
  const { target: _, ...rest } = e;
  if (k === 'none' || !ex) return onchange(rest);
  const range = entryRange?.toLowerCase() as Range | undefined;
  // Es gilt nur ein Ziel, das zuletzt gewählte (E-211).
  onchange({ ...withRpe(rest, undefined, ex, m, location), target: { kind: k, per10: tempoAt(ex, measureOfKind(k), range) } });
}

const setRpe = (rpe: number | undefined) => onchange(withLabel(withRpe(e, rpe, ex, m, location, bodyweight)));
/** „Nach RPE“ gibt es nur, wenn es etwas zu rechnen gibt (E-211). */
const byRpe = $derived.by(() => {
  const reps = typicalReps(e, m);
  const oneRm = ex && oneRmOf(ex)?.kg;
  if (!ex || !oneRm || reps === undefined) return undefined;
  const load = rpeLoad(ex, e, m, location, bodyweight);
  if (isOpenRpe(load)) return undefined;
  const average = e.dose.mode === 'schema' && new Set(m.schema).size > 1;
  return { load, hint: GOAL.from(oneRm, reps, average, roundCount(m) !== 1) };
});
const noLoad = $derived(!e.load || isOpenRpe(e.load));
/** 1RM, Ziel-RPE und Wdh sind da, aber zu viele am Stück für eine Rechnung. */
const tooMany = $derived(
  !!ex && hasWeights(ex) && !!ex.oneRm && noLoad && e.rpe !== undefined && typicalReps(e, m) !== undefined && rpeKg(ex, e, m) === undefined,
);

const rested = $derived(restedSet(e, m, ex));

/** Stück gleichzeitig: Anzahl des Eintrags vor dem Steckbrief (B-081). */
const count = $derived(e.load?.count ?? ex?.equipmentCount ?? 1);
const gear = $derived(location && ex ? gearFor(location, ex, count) : undefined);
const extra = $derived(extraOf(e.load));
/** Zusatz, der laut Steckbrief zur Übung passt (E-157); leer = kein Zusatz und keine BW-Arbeitsgewichte im Blatt. */
const allowed = $derived(ex ? extrasOf(ex) : []);
const ranged = $derived(!!ex && hasRanges(ex));
const entryRange = $derived(ranged ? e.load?.range : undefined);
/** Gewichte am Ort für das Gerät der Übung bzw. den Zusatz (E-156); ohne Ort in 2,5-kg-Schritten. */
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

/** Neue Beschriftung samt Zusatz, damit Zeile, Bereitlegen und Timer dasselbe zeigen. */
function withLabel(entry: Entry): Entry {
  if (!ex) return entry;
  const { equipment: _, ...rest } = entry;
  const label = equipLabelAt(ex, location, entry.load);
  return label ? { ...rest, equipment: label } : rest;
}

/** Equipment der gewählten Art am Ort wählen (E-163); das Ziel bleibt, gerundet auf dieses Equipment. */
function setExtraGear(id: string) {
  if (!extraChosen) return;
  const { load: _, ...rest } = e;
  const range = entryRange;
  onchange(
    withLabel({
      ...rest,
      load: keepRange({ ...(range ? { range } : {}), ...extraLoad(location, extraChosen, targetKg(e.load), id) }, e.load),
    }),
  );
}

/** Der Bereich bleibt beim Wechsel stehen; „Ohne“ mit Bereich = nur BW (E-157). */
function setExtra(t: ExtraType | 'none') {
  const { load: _, ...rest } = e;
  const range = entryRange;
  if (t === 'none') {
    onchange(withLabel(range ? { ...rest, load: { range, kind: 'bodyweight' } } : rest));
    return;
  }
  const kgNow = e.load?.kind === extraKind(t) ? targetKg(e.load) : undefined;
  onchange(withLabel({ ...rest, load: keepRange({ ...(range ? { range } : {}), ...extraLoad(location, t, kgNow) }, e.load) }));
}

/** Nächstes Gewicht, am Ort das nächste vorhandene; an der Grenze keins. */
function nextKg(by: -1 | 1): number | undefined {
  const cur = e.load?.kg ?? 0;
  if (loads.length) return by > 0 ? loads.find((x) => x > cur + 1e-6) : loads.findLast((x) => x < cur - 1e-6);
  const next = (by > 0 ? Math.floor(cur / 2.5 + 1e-6) + 1 : Math.ceil(cur / 2.5 - 1e-6) - 1) * 2.5;
  return next > 0 && next <= MAX_KG ? next : undefined;
}

function stepKg(by: -1 | 1) {
  const next = nextKg(by);
  if (next === undefined) return;
  // Ein gewähltes Gewicht ist das neue Ziel (E-162); Zusatz von Hand folgt nicht mehr dem Körpergewicht (E-176).
  const { want: _, ...load } = e.load ?? {};
  const changed = { ...e, load: keepRange({ ...load, kg: next }, e.load) };
  onchange(extra ? withLabel(changed) : changed);
}

/** Eingetipptes Gewicht ist das Ziel, am Ort gerundet wie jedes andere (E-162). */
function setKg(v: number) {
  if (!ex || !(v > 0)) return;
  const changed = { ...e, load: keepRange(loadAt(ex, location, e.load ?? {}, v), e.load) };
  onchange(extra ? withLabel(changed) : changed);
}

function setRange(r: WorkRange | 'none') {
  if (r === 'none') {
    const { load: _, ...rest } = e;
    onchange(ex && !hasWeights(ex) ? withLabel(rest) : rest);
  } else if (ex) {
    const next = { ...e, load: entryLoad(ex, r, location, bodyweight, e.load) };
    onchange(hasWeights(ex) ? next : withLabel(next));
  }
}

// —— Gewicht je Runde (E-262) ——
type Way = keyof typeof ED.rampWays;
const WAYS = Object.keys(ED.rampWays) as Way[];
const way = $derived<Way>(!e.ramp ? 'same' : e.ramp.by > 0 ? 'up' : 'down');
const from = $derived(ranged && !(ex && hasWeights(ex) && noLoad) ? rampStart(e.load, ex) : undefined);
const canRamp = $derived(from !== undefined && rampSize(e, m) !== 1 && !e.insert);

/** Abstand zum nächsten Gewicht am Ort in dieser Richtung, sonst 2,5 kg. */
function gapTo(w: Way): number {
  const kg = from ?? 0;
  const stops = ex && hasWeights(ex) ? loads : location ? signedLoads(location, e.load, allowed) : [];
  const next = w === 'down' ? stops.findLast((x) => x < kg - 1e-6) : stops.find((x) => x > kg + 1e-6);
  return next === undefined ? 2.5 : Math.round(Math.abs(next - kg) * 100) / 100;
}
/** Die Gewichte selbst rechnet der Editor, mit Ort, Runden und Schema. */
function setRamp(w: Way, kg = gapTo(w)) {
  const { ramp: _, ...rest } = e;
  onchange(w === 'same' ? rest : { ...rest, ramp: { by: w === 'down' ? -kg : kg, steps: [] } });
}
const rampRounded = $derived(!!location && loadsOver(e, m).some((l) => l.want !== undefined));

function bilateral() {
  const { sides: _, ...rest } = e;
  onchange(rest);
}

/** „Seite je Runde“ geht bei ungerader Zahl nicht auf (E-127): nur ein Hinweis. */
const turns = $derived(sideTurns(e, m));

// Hinweis, wenn Wdh und Bereich nicht zusammenpassen (E-103): nie eine Sperre, nur ein Vorschlag.
const mismatch = $derived.by(() => {
  const reps = typicalReps(e, m);
  const chosen = e.load?.range;
  if (reps === undefined || !chosen || !ex || e.ramp) return undefined;
  const fitsKey = rangeForReps(reps);
  const fits = (fitsKey.charAt(0).toUpperCase() + fitsKey.slice(1)) as WorkRange;
  if (fits === chosen) return undefined;
  return { reps: num(Math.round(reps)), fits, chosen, load: entryLoad(ex, fits, location, bodyweight, e.load) };
});
</script>

<Sheet title={e.name} {onclose}>
  <p class="sub">{m.role}{m.schema?.length ? ` · ${sequence(m.schema)}` : ''}</p>

  {#if measures.length}
    <div class="line">
      <span class="label">{ED.measure}</span>
      <Segmented
        label={ED.measure}
        options={measures}
        value={e.measure}
        onchange={(measure) => onchange({ ...e, measure, dose: e.dose.mode === 'fixed' ? defaultDose(measure, { ...m, schema: [] }) : e.dose })}
      />
    </div>
  {/if}

  {#if canInsert}
    <Segmented label={INSERT.title} options={WHEN} value={e.insert ? 'insert' : 'round'} onchange={setWhen} />
    {#if e.insert}
      <Stepper
        label={INSERT.step}
        value={e.insert.everySec}
        step={30}
        min={MIN_INSERT_SEC}
        max={3600}
        format={INSERT.clock}
        onchange={(everySec) => onchange({ ...e, insert: { everySec } })}
      />
      <p class="hint">{INSERT.hint(e.insert)}</p>
    {/if}
  {/if}

  {#if setsTime(e, m)}
    <Preview text={ED.setTime(entryDoseLabel(e, m))} />
  {:else}
  {#if !e.insert}<Segmented label={ED.dose} options={modes} value={mode} onchange={setMode} />{/if}
  {#if e.dose.mode === 'fixed'}
    {const d = $derived(e.dose)}
    <Stepper
      label={e.insert ? INSERT.value : ED.value}
      unit={MEASURE_LABEL[e.measure]}
      value={d.value}
      step={AMOUNT_STEP[e.measure]}
      min={DOSE_MIN[e.measure]}
      max={10000}
      onchange={(value) => onchange({ ...e, dose: { mode: 'fixed', value } })}
    />
  {:else if e.dose.mode === 'schema' && mode === 'factor'}
    <Stepper label={ED.factor} value={e.dose.factor} step={0.5} min={0.5} max={10} onchange={(factor) => onchange({ ...e, dose: { mode: 'schema', factor } })} />
  {/if}
  <!-- Beim Schema die ausgerechneten Mengen; eine feste Zahl zeigt schon der Zähler (E-174). -->
  {#if e.dose.mode === 'schema'}<Preview text={entryDoseLabel(e, m)} />{/if}
  {#if rested}<p class="hint">{restedLabel(rested)}</p>{/if}
  {/if}

  <div class="group">
    <div class="titled"><span class="label">{GOAL.title}</span><RpeHelp of={e.measure === 'reps' ? 'reps' : 'effort'} /></div>
    <RpeCells label={GOAL.title} value={e.rpe} onchange={setRpe} none={{ label: GOAL.none, onchoose: () => setRpe(undefined) }} />
    {#if e.rpe !== undefined}<p class="hint">{goalHint(e.rpe, e, m, ex)}</p>{/if}
  </div>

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
      {const t = $derived(e.target)}
      {const u = $derived(paceUnit(t.kind))}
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
        <button class="chip" aria-pressed={noLoad} onclick={() => setRange('none')}>{ex && hasWeights(ex) ? ED.loadNone : ED.loadBody}</button>
        {#each WORK_RANGES as r (r)}
          <button class="chip" aria-pressed={e.load?.range === r} onclick={() => setRange(r)}>{r}</button>
        {/each}
        {#if byRpe}
          <button class="chip" aria-pressed={!!e.load?.byRpe} onclick={() => byRpe && onchange(withLabel({ ...e, load: byRpe.load }))}>{GOAL.load}</button>
        {/if}
      </div>
    </div>
    {#if e.load && !noLoad && ex && hasWeights(ex)}
      <div class="line" role="group" aria-label={ED.kg}>
        <span class="label">{ED.kgUnit}{#if (e.load.count ?? 1) > 1}<small> × {e.load.count}</small>{/if}</span>
        <span class="ctl">
          <StepButton label={ED.kg} dir="less" disabled={nextKg(-1) === undefined} onclick={() => stepKg(-1)} />
          <NumberField label={ED.kg} value={e.load.kg} min={0.5} max={MAX_KG} onchange={setKg} />
          <StepButton label={ED.kg} dir="more" disabled={nextKg(1) === undefined} onclick={() => stepKg(1)} />
        </span>
      </div>
      {#if reason}<p class="hint">{reason}</p>{/if}
    {/if}
    {#if byRpe && e.load?.byRpe}<p class="hint">{byRpe.hint}</p>{:else if tooMany}<p class="hint">{GOAL.tooMany}</p>{/if}
    {#if mismatch}
      <div class="callout mismatch" role="status">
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
        <span class="label">{ED.extraKg(extra)}<small>{kgLabel(e.load) ?? '–'}</small></span>
        <span class="ctl">
          <StepButton label={ED.extraKg(extra)} dir="less" disabled={nextKg(-1) === undefined} onclick={() => stepKg(-1)} />
          <NumberField label={ED.extraKg(extra)} value={e.load.kg} min={0.5} max={MAX_KG} onchange={setKg} />
          <StepButton label={ED.extraKg(extra)} dir="more" disabled={nextKg(1) === undefined} onclick={() => stepKg(1)} />
        </span>
      </div>
      {#if reason}<p class="hint">{reason}</p>{/if}
    {:else if reason}
      <p class="hint">{reason}</p>
    {/if}
  {/if}

  {#if canRamp}
    <div class="group" role="group" aria-label={ED.ramp}>
      <span class="label">{ED.ramp}</span>
      <div class="chips">
        {#each WAYS as w (w)}
          <button class="chip" aria-pressed={way === w} onclick={() => w !== way && setRamp(w)}>{ED.rampWays[w]}</button>
        {/each}
      </div>
    </div>
    {#if e.ramp}
      {const step = $derived(gapTo(way))}
      <Stepper label={ED.rampKg} value={Math.abs(e.ramp.by)} {step} min={Math.min(0.5, step)} max={MAX_KG} onchange={(kg) => setRamp(way, kg)} />
      <Preview text={loadLabel(e, m)} />
      {#if rampRounded}<p class="hint">{ED.rampRounded(location?.name ?? '')}</p>{/if}
    {/if}
  {/if}

  <!-- Der Regler „Einseitig“ der Übung schaltet die Wahl frei (E-169); ein gespeicherter Ablauf bleibt änderbar und entfernbar. -->
  {#if (ex && isUnilateral(ex)) || e.sides}
    <div class="group" role="group" aria-label={ED.sides}>
      <span class="label">{ED.sides}</span>
      <div class="chips">
        {#each ['sequential', 'alternating', 'perRound'] as const as s (s)}
          <button class="chip" aria-pressed={e.sides === s} onclick={() => onchange({ ...e, sides: s })}>{e.insert && s === 'perRound' ? INSERT.sides : SIDE_FLOW_LABEL[s]}</button>
        {/each}
        {#if !ex || !isUnilateral(ex)}
          <button class="chip" aria-pressed={!e.sides} onclick={bilateral}>{EX.bilateral}</button>
        {/if}
      </div>
    </div>
    {#if turns !== undefined && turns % 2 === 1}<p class="callout" role="note">{ED.oddSides(turns)}</p>{/if}
  {/if}

  <label class="group label">
    <span>{ED.entryNote}<small>{ED.entryNoteHint}</small></span>
    <textarea class="box" rows="2" maxlength="140" value={e.note ?? ''} oninput={(ev) => setNote(ev.currentTarget.value)}></textarea>
  </label>

  <div class="actions">
    <button class="pill outline" disabled={isFirst} onclick={() => onmove(-1)} aria-label={ED.up}><Icon name="arrowUp" /></button>
    <button class="pill outline" disabled={isLast} onclick={() => onmove(1)} aria-label={ED.down}><Icon name="arrowDown" /></button>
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
  .ctl {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .label small {
    display: block;
    font-size: 13px;
    font-weight: 600;
  }
  .hint {
    margin: 0;
    font-size: 13px;
    color: var(--ink2);
  }
  .mismatch {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .mismatch p {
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
  textarea {
    font-weight: 500;
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .actions .pill {
    flex: 1 0 auto;
    min-width: 48px;
    padding: 0 10px;
  }
</style>
