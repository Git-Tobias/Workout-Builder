<script lang="ts">
import { daysBetween } from '../core/calendar/dates';
import { counted } from '../core/calendar/week';
import { type Exercise, hasHowTo } from '../core/library/exercise';
import { roundRest } from '../core/timer/dose';
import type { Load, Module, Workout } from '../core/timer/model';
import { estimatedRounds, moduleSecAt, needs, workoutFamilies, workoutSec } from '../core/workout/balance';
import { changesBetween } from '../core/workout/changes';
import { gapsOf, onlyEasy, problems, withLibrary } from '../core/workout/edit';
import { sameWorkout } from '../core/workout/plan';
import { offerLoads } from '../core/workout/review';
import { LEVERS, REST_DAYS, varied } from '../core/workout/variant';
import {
  BR,
  boardDose,
  COLL,
  countedNames,
  ED,
  EX,
  equipLabelAt,
  failure,
  gapLines,
  gearParts,
  goalLabel,
  INSERT,
  loadLabel,
  moduleHead,
  PAUSE,
  placeSummary,
  sideAmount,
  WAY,
} from '../i18n/de';
import { adjustWorkout } from './adjust';
import CollectionSheet from './CollectionSheet.svelte';
import { collections, fixedName } from './collections.svelte';
import ReadyList from './editor/ReadyList.svelte';
import { equipment } from './equipment.svelte';
import HowToSheet from './HowToSheet.svelte';
import EasyHelp from './help/EasyHelp.svelte';
import EstimateHelp from './help/EstimateHelp.svelte';
import { historyLog } from './history.svelte';
import { library } from './library.svelte';
import { nameOf, pauses } from './pauses.svelte';
import { plans } from './plans.svelte';
import ReplanSheet from './ReplanSheet.svelte';
import { router, shows } from './router.svelte';
import { Saving } from './saving.svelte';
import { currentDay } from './today.svelte';
import BackBar from './ui/BackBar.svelte';
import ChoiceSheet from './ui/ChoiceSheet.svelte';
import Icon from './ui/Icon.svelte';
import LinkRow from './ui/LinkRow.svelte';
import LoadText from './ui/LoadText.svelte';
import Parts from './ui/Parts.svelte';
import WorkoutHistory from './WorkoutHistory.svelte';
import { workouts as own } from './workouts.svelte';

// Briefing vor dem Start und Skizze wie am Whiteboard (E-103, E-125, Entwurf P-Briefing): Ablauf, Zeiten,
// Bereitlegen zum Abhaken. Eine Ansicht für beides; „Anpassen“ führt in den Editor.
interface Props {
  id: string;
  samples: readonly Workout[];
  /** planId, wenn aus einem geplanten Workout gestartet wird (E-142). */
  onstart: (w: Workout, planId?: string) => void;
}
let { id, samples, onstart }: Props = $props();

const stored = $derived(own.get(id));
// Geplante Workouts sind Kopien für einen Tag (E-061); ihre Adresse ist die Kennung des Plans.
const planned = $derived(stored ? undefined : plans.get(id));
const base = $derived<Workout | undefined>(stored ?? planned?.workout ?? samples.find((s) => s.id === id));
const original = $derived(planned && (own.get(planned.workout.id) ?? samples.find((s) => s.id === planned.workout.id)));
/** Mit dem Stand von heute aus Steckbrief und Profil (E-188, E-189), gerundet am Ort. */
const current = (x: Workout) => withLibrary(x, library.exercises, equipment.location(x.place), equipLabelAt, equipment.bodyweight?.kg);
const adapted = $derived(!!planned && !!original && !sameWorkout(current(planned.workout), current(original)));
const lib = $derived(library.byId);
// Ort nur für diesen Start (E-154): '' = kein Ort, undefined = Ort des Workouts. Lasten rechnen sofort neu.
let override = $state<string | undefined>();
const loc = $derived(equipment.location(override ?? base?.place));
// Beispiele kennen ihre Übungen nur beim Namen: erst verknüpfen, dann rechnen Dauer, Muster und die Lasten am Ort
// mit dem Steckbrief (B-047).
const here = (x: Workout) => withLibrary(x, library.exercises, loc, equipLabelAt, equipment.bodyweight?.kg);
const usual = $derived(base && here(base));
/** Tage seit dem letzten Workout, egal welchem; ein Plan für später sagt noch nichts (E-298). */
const idle = $derived.by(() => {
  const last = counted(historyLog.list)
    .map((e) => e.date)
    .sort()
    .at(-1);
  return last && !(planned && planned.date > currentDay.iso) ? daysBetween(last, currentDay.iso) : 0;
});
const rested = $derived(idle >= REST_DAYS);
/** Heute leichter oder schwerer (E-298): jeder Weg, auf dem sich hier etwas ändert. Gewählt ist zuerst keiner. */
const ways = $derived.by(() => {
  const from = usual;
  if (!from) return [];
  const context = { lib, rested, loadsFor: (ex: Exercise, load: Load) => offerLoads(ex, load, loc, equipment.bodyweight?.kg) };
  return [false, true].flatMap((up) =>
    LEVERS.flatMap((lever) => {
      const to = varied(from, lever, up, context);
      return to ? [{ id: `${lever} ${up}`, name: WAY.name[lever][up ? 1 : 0], to: here(to), list: changesBetween(from, to).list }] : [];
    }),
  );
});
let wayId = $state('');
const way = $derived(ways.find((x) => x.id === wayId));
const w = $derived(way?.to ?? usual);
let placing = $state(false);
/** Übung, deren Ausführung offen ist (E-305). */
let showing = $state('');
const shown = $derived(lib.get(showing));
let varying = $state(false);
let replanning = $state(false);
let sorting = $state(false);
/** Sammlungen gehören zum Workout, nicht zur Kopie eines Tages; ohne Original gibt es nichts einzuordnen. */
const sorted = $derived(planned ? original : base);
const inCollections = $derived(
  sorted && [fixedName(sorted.id), ...collections.list.filter((c) => c.workouts.includes(sorted.id)).map((c) => c.name)],
);
const placeChoices = $derived([
  { id: '', name: ED.placeNone, sub: ED.placeNoneSub },
  ...equipment.data.locations.map((l) => ({ id: l.id, name: l.name, sub: placeSummary(l) })),
]);
const total = $derived(w ? workoutSec(w, lib) : 0);
const wayChoices = $derived.by(() => {
  const from = usual ? workoutSec(usual, lib) : 0;
  const rows = ways.map(({ id, name, to, list }) => ({ id, name, sub: WAY.sub({ from, to: workoutSec(to, lib) }, list) }));
  return [{ id: '', name: WAY.same }, ...rows];
});
const families = $derived(w ? countedNames(w, workoutFamilies(w, lib), 4) : '');
const about = $derived([ED.estimate(total), families].filter(Boolean).join(' · '));
const ready = $derived(w ? needs(w, lib, (e) => gearParts(e, lib.get(e.exerciseId ?? ''), loc)) : []);
const gaps = $derived(w && loc ? gapLines(gapsOf(w, lib, loc), loc) : []);
/** Was am Tag des Plans pausiert ist (E-286), je Pause eine Zeile mit den Übungen, die sie betrifft. */
const paused = $derived.by(() => {
  const today = currentDay.iso;
  const day = planned && planned.date > today ? planned.date : today;
  const used = [...new Set(w?.modules.flatMap((m) => m.entries.flatMap((e) => lib.get(e.exerciseId ?? '') ?? [])))];
  const over = new Set(used.flatMap((e) => pauses.of(e, day) ?? []));
  return [...over].map((p) => {
    const names = used.filter((e) => pauses.of(e, day) === p).map((e) => e.name);
    return PAUSE.inWorkout(nameOf(p), p, names, today);
  });
});
let done = $state(new Set<number>());
const saving = new Saving();

const planRoute = (planId: string) => ({ tab: 'start', view: 'anpassen', id: planId }) as const;
const editRoute = (wid: string) => ({ tab: 'bibliothek', view: 'bauen', id: wid }) as const;

function toggle(i: number) {
  const next = new Set(done);
  if (!next.delete(i)) next.add(i);
  done = next;
}

function vary(id: string) {
  wayId = id;
  varying = false;
  // Mit anderen Gewichten liegt noch nichts bereit.
  done = new Set();
}

async function adjust() {
  if (planned) {
    router.go(planRoute(planned.id));
    return;
  }
  if (base) await saving.once(() => adjustWorkout(base));
}

function start() {
  if (!w) return;
  // Unvollständige eigene Workouts zeigt der Editor mit dem, was fehlt (Doku 15).
  if (stored && problems(stored).length) router.go(editRoute(stored.id), 'rejected');
  else if (planned && problems(planned.workout).length) router.go(planRoute(planned.id), 'rejected');
  else onstart(w, planned?.id);
}

/** Was nach der Last kommt; die Last selbst zeigt LoadText samt Rundung (E-162). */
const after = (m: Module, e: Module['entries'][number]) =>
  [
    goalLabel(e, m),
    sideAmount(e),
    e.insert ? INSERT.every(e.insert) : e.dose.mode === 'fixed' && m.schema?.length ? BR.perRound : '',
  ].filter(Boolean);

/** „Hauptteil ≈ 9 min“ bzw. „Hauptteil 12 min“, beim AMRAP mit geschätzten Runden. */
function timing(i: number): string | undefined {
  if (!w) return undefined;
  const m = w.modules[i];
  const sec = moduleSecAt(w, i, lib);
  if (!m || sec === undefined || m.format.kind === 'rest') return undefined;
  const r = m.format.kind === 'amrap' || m.format.kind === 'amrapUntilCap' ? estimatedRounds(w, i, lib) : undefined;
  return [`${m.role} ${ED.moduleTime(m, sec)}`, r === undefined ? '' : BR.rounds(r)].filter(Boolean).join(' · ');
}
const times = $derived(w ? w.modules.flatMap((_, i) => timing(i) ?? []) : []);
</script>

{#snippet line(m: Module, e: Module['entries'][number])}
  <b>{boardDose(e, m)}</b><span>{e.name}{#if loadLabel(e, m)}{' · '}<span class="part"><LoadText entry={e} module={m} /></span>{/if}{#each after(m, e) as x (x)}{' · '}<span class="part">{x}</span>{/each}{#if e.note}<small>{e.note}</small>{/if}</span>
{/snippet}

<main class="page broad with-actionbar">
  <BackBar
    backLabel={EX.back}
    title={w?.name || ED.untitled}
    sub={about}
    onback={() => router.back({ tab: 'start', view: 'main' })}
    action={planned ? { label: BR.replan, onclick: () => (replanning = true) } : undefined}
  />
  {#if !w}
    <p class="card note">{own.status === 'ready' && plans.status === 'ready' ? BR.notFound : '…'}</p>
  {:else}
    <div>
      {#if planned}<p class="when">{BR.plannedFor(planned.date, planned.date === currentDay.iso)}</p>{/if}
      <h1 class="name">{w.name || ED.untitled}</h1>
      {#if adapted}<p class="page-sub adapted">{ED.planDiffers}</p>{/if}
      <p class="meta">
        <button class="placechip" aria-haspopup="dialog" onclick={() => (placing = true)}>{loc?.name ?? ED.noPlace}</button>
        {#if ways.length}
          <button class={['placechip', { chosen: way }]} aria-haspopup="dialog" onclick={() => (varying = true)}>{way?.to.today ? WAY.chosen[way.to.today] : WAY.chip}</button>
        {/if}
        <span>{about}</span>
        {#if onlyEasy(w)}<EasyHelp />{/if}
      </p>
      {#if way}<p class="page-sub adapted"><Parts text={WAY.only(way.list)} /></p>
      {:else if rested && !onlyEasy(w)}<p class="callout gap" role="note">{WAY.rested(idle)}</p>{/if}
      {#each gaps as line (line)}<p class="callout gap" role="note">{line}</p>{/each}
      {#each paused as line (line)}<p class="callout gap" role="note">{line}</p>{/each}
    </div>

    <div class="cols">
      <div>
        <section class="card board">
          <div class="chead"><h2>{BR.flow}</h2></div>
          {#each w.modules as m, i (m.id)}
            {const prev = $derived(w.modules[i - 1])}
            {#if prev}
              <p class="then">{prev.transition.kind === 'direct' ? '' : BR.afterwards(prev.transition)}</p>
            {/if}
            <div class="block">
              <h3><Parts text={moduleHead(m)} /></h3>
              {#each m.entries as e (e.id)}
                {const ex = $derived(lib.get(e.exerciseId ?? ''))}
                {#if ex && hasHowTo(ex)}
                  <button class="wb" aria-haspopup="dialog" onclick={() => (showing = ex.id)}>{@render line(m, e)}<Icon name="right" /></button>
                {:else}
                  <p class="wb">{@render line(m, e)}</p>
                {/if}
              {:else}
                {#if m.format.kind !== 'rest'}<p class="hint">{BR.timerOnly}</p>{/if}
              {/each}
              {#if roundRest(m)}<p class="hint rounds">{ED.roundRestLabel(roundRest(m))}</p>{/if}
            </div>
          {/each}
        </section>

        <section class="card">
          <h2>{BR.plan}</h2>
          {#if w.description}<p class="desc">{w.description}</p>{/if}
          <div class="titled">
            <ul class="times">
              {#each times as t, i (i)}<li>{t}</li>{/each}
            </ul>
            {#if times.some((t) => t.includes('≈'))}<EstimateHelp />{/if}
          </div>
        </section>

      </div>
      <div>
        {#if ready.length}
          <section class="card">
            <div class="chead"><h2>{BR.ready}</h2><span>{BR.readyCount(done.size, ready.length)}</span></div>
            <ReadyList needs={ready} workout={w} {done} ontoggle={toggle} />
          </section>
        {/if}
        {#if inCollections}
          <section class="card list">
            <LinkRow title={COLL.title} sub={COLL.names(inCollections)} onclick={() => (sorting = true)} />
          </section>
        {/if}
        <WorkoutHistory workoutId={w.id} {...usual ? { now: usual } : {}} />
      </div>
    </div>
    {#if saving.error}<p class="error" role="alert">{saving.error}</p>{/if}

    <div class="actionbar">
      <button class="pill outline" onclick={adjust}>{BR.adjust}</button>
      <button class="pill solid" onclick={start}>
        <Icon name="play" />
        {BR.start}
      </button>
    </div>
  {/if}
</main>

{#if replanning && planned}
  <ReplanSheet
    plan={planned}
    onclose={() => (replanning = false)}
    onremoved={() => router.back({ tab: 'start', view: 'main' }, shows(id))}
  />
{/if}
{#if sorting && sorted}<CollectionSheet workoutId={sorted.id} onclose={() => (sorting = false)} />{/if}
{#if shown}<HowToSheet exercise={shown} link onclose={() => (showing = '')} />{/if}
{#if varying}
  <ChoiceSheet title={WAY.title} choices={wayChoices} value={way?.id ?? ''} onchoose={vary} onclose={() => (varying = false)} hint={WAY.hint} />
{/if}
{#if placing}
  <ChoiceSheet
    title={BR.placeTitle}
    choices={placeChoices}
    value={override ?? base?.place ?? ''}
    onchoose={(id) => ((override = id), (placing = false))}
    onclose={() => (placing = false)}
    hint={equipment.data.locations.length ? BR.placeHint : ED.placeSetup}
  />
{/if}

<style>
  .when {
    margin: 0 0 4px;
    font-size: 14px;
    font-weight: 750;
    color: var(--acc-ink);
  }
  .adapted {
    margin-top: 4px;
  }
  .gap {
    margin-top: 8px;
  }
  .meta {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
    margin: 8px 0 0;
    font-size: 13px;
    color: var(--ink2);
  }
  .placechip {
    position: relative;
    min-height: 32px;
    padding: 0 12px;
    border-radius: 999px;
    border: 1.5px solid var(--line2);
    font-size: 13px;
    font-weight: 700;
    color: var(--ink);
  }
  .chosen {
    border-color: transparent;
    background: var(--acc-soft);
    color: var(--acc-ink);
  }
  .placechip::after {
    content: "";
    position: absolute;
    inset: -8px 0;
  }
  .card {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .chead {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    font-size: 13px;
    color: var(--ink2);
  }
  .chead h2 {
    color: var(--ink);
  }
  .then {
    margin: 0;
    padding-top: 10px;
    border-top: 1px solid var(--line);
    font-size: 13px;
    font-weight: 650;
    color: var(--ink2);
  }
  .then:empty {
    padding-top: 0;
  }
  h3 {
    margin: 0 0 4px;
  }
  /* Mengen und Namen stehen über alle Module in denselben zwei Spalten; die der Mengen ist nur so breit wie nötig. */
  .board {
    display: grid;
    grid-template-columns: fit-content(45%) 1fr;
    gap: 10px;
  }
  .board > *,
  .block > * {
    grid-column: 1 / -1;
  }
  .block,
  .wb {
    display: grid;
    grid-template-columns: subgrid;
  }
  .wb {
    margin: 0;
    font-size: 16px;
    line-height: 1.5;
  }
  /* Öffnet die Ausführung (E-305): Pfeil rechts, 48 px zum Tippen, ohne dass die Zeilen auseinanderrücken. */
  button.wb {
    position: relative;
    min-height: 40px;
    align-items: center;
    padding: 0 28px 0 0;
    text-align: left;
  }
  button.wb::after {
    content: "";
    position: absolute;
    inset: -5px 0;
  }
  button.wb > :global(svg) {
    position: absolute;
    right: 0;
    top: calc(50% - 10px);
    color: var(--ink2);
  }
  /* „Ziel-RPE 7“ bricht nicht am Bindestrich. */
  .part {
    white-space: nowrap;
  }
  .wb b {
    font-weight: 800;
  }
  .wb small {
    display: block;
    font-size: 14px;
    line-height: 1.4;
    color: var(--ink2);
  }
  .desc {
    margin: 0;
    font-size: 16px;
    line-height: 1.45;
    white-space: pre-line;
  }
  .times {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .times li {
    min-height: 32px;
    display: flex;
    align-items: center;
    padding: 0 12px;
    border-radius: 999px;
    background: var(--chip);
    font-size: 13px;
    font-weight: 700;
  }
  .rounds {
    padding-top: 4px;
  }
</style>
