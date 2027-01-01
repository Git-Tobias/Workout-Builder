<script lang="ts">
import { now } from '../adapters/clock';
import { newId } from '../adapters/ids';
import { dayItems } from '../core/calendar/week';
import type { Pattern } from '../core/library/exercise';
import { sameContent } from '../core/same';
import type { Workout } from '../core/timer/model';
import { workoutSec } from '../core/workout/balance';
import { onlyEasy, withLibrary } from '../core/workout/edit';
import { loggedFree, loggedGaps, loggedResults, loggedWorkout } from '../core/workout/logged';
import type { PlannedWorkout } from '../core/workout/plan';
import { draftOf, guessesOf, reviewOf } from '../core/workout/review';
import { ED, equipLabelAt, HL, LOG, WL } from '../i18n/de';
import { equipment } from './equipment.svelte';
import { historyLog } from './history.svelte';
import LogFields from './LogFields.svelte';
import { library } from './library.svelte';
import { plans } from './plans.svelte';
import ReviewForm from './ReviewForm.svelte';
import { router } from './router.svelte';
import { Saving } from './saving.svelte';
import { currentDay } from './today.svelte';
import EditBar from './ui/EditBar.svelte';
import PickField from './ui/PickField.svelte';
import Segmented from './ui/Segmented.svelte';
import Sheet from './ui/Sheet.svelte';
import WorkoutList from './WorkoutList.svelte';
import { workouts as own } from './workouts.svelte';

// Nachtragen (E-215): Training, das nicht über den Timer lief, für einen heutigen oder vergangenen Tag. Entweder ein Workout,
// dann kommen Muster und Mengen von dort, oder freies Training mit Name und Mustern.
interface Props {
  date: string;
  /** Das verpasste Workout, unter dem man „Nachtragen“ angetippt hat (E-313). */
  plan: string | undefined;
  /** Macht ein Workout so fertig, wie der Timer es bekommt; sonst sähe ein nachgetragenes Mal anders aus. */
  prepare: (w: Workout) => Workout;
}
let { date, plan, prepare }: Props = $props();

const day = $derived(date > currentDay.iso ? currentDay.iso : date);
const open = $derived(dayItems(day, plans.list, historyLog.list).flatMap((it) => (it.kind === 'planned' ? [it.plan] : [])));
const saved = $derived(own.list.filter((w) => w.status === 'saved'));

let kind = $state<'workout' | 'free'>('workout');
let choosing = $state(false);
/** Gewähltes Workout; ohne Wahl das aus der Adresse, sonst nur heute das einzige, das noch offen geplant ist. */
let chosen = $state.raw<{ readonly workout: Workout; readonly planId: string | undefined } | undefined>();
const only = $derived(plan || day !== currentDay.iso || open.length > 1 ? open.find((p) => p.id === plan) : open[0]);
const picked = $derived.by(() => {
  const from = chosen ?? (only && { workout: only.workout, planId: only.id });
  if (!from) return undefined;
  // Mit dem Stand von heute aus Steckbrief und Profil, wie im Briefing (E-189, B-168).
  const { workout: w, planId } = from;
  return {
    workout: prepare(withLibrary(w, library.exercises, equipment.location(w.place), equipLabelAt, equipment.bodyweight?.kg)),
    planId,
  };
});

let name = $state('');
let patterns = $state<readonly Pattern[]>([]);
let minutes = $state<number | undefined>();
let draft = $state(draftOf());
/** Was fehlt, steht erst nach dem ersten „Speichern“ da und verschwindet mit dem Eintragen. */
let tried = $state(false);
const saving = new Saving();

/** Eingetragenes, nicht die Wahl des Workouts: Die ist mit einem Tipp wieder da. */
const changed = $derived(!sameContent({ name, patterns, minutes, draft }, { name: '', patterns: [], draft: draftOf() }));

const free = $derived(kind === 'free');
/** Freies Training und „noch nichts gewählt“: keine Module, also keine Karten dazu. */
const NOTHING: Workout = { id: '', name: '', modules: [] };
const workout = $derived(free || !picked ? NOTHING : picked.workout);
const results = $derived(loggedResults(workout, library.byId));
const gaps = $derived(loggedGaps({ free, name, minutes, rpe: draft.sessionRpe, workout }, !!picked));
const message = $derived(saving.error || (tried && gaps.length ? LOG.missing(gaps) : ''));

function choose(workout: Workout, plan: PlannedWorkout | undefined) {
  chosen = { workout, planId: plan?.id };
  // Angepasstes gehört zum Workout davor.
  const { sessionRpe, stars, fun, stimulus, flow, again, note } = draft;
  draft = { ...draftOf(), sessionRpe, stars, fun, stimulus, flow, again, note };
  choosing = false;
}

/** Mittags am vergangenen Tag: Die genaue Uhrzeit kennt niemand mehr. Mehrere bleiben in der Reihenfolge, in der man sie nachträgt (B-229). */
const endedAt = () =>
  day === currentDay.iso ? now() : new Date(`${day}T12:00`).getTime() + historyLog.list.filter((e) => e.date === day).length;

async function save() {
  tried = true;
  // Eine RPE, die man vor dem Wechsel zu einem Warm-up eingetippt hat, steht dort nicht mehr (E-338).
  const review = reviewOf(
    onlyEasy(workout) ? { ...draft, sessionRpe: undefined } : draft,
    undefined,
    guessesOf(workout, library.byId),
    true,
  );
  if (gaps.length || !review || minutes === undefined) return;
  const input = { id: newId(), date: day, endedAt: endedAt(), minutes, review };
  const entry = free ? loggedFree(input, name, patterns) : loggedWorkout(input, workout, results, picked?.planId);
  await saving.once(async () => {
    await historyLog.add(entry);
    back();
  }, WL.saveError);
}

const back = () => router.back({ tab: 'kalender', view: 'woche', date: day });
</script>

<main class="page">
  <EditBar title={LOG.title} {changed} busy={saving.busy} oncancel={back} onsave={save} />
  <p class="page-sub">{HL.day(day)}</p>
  {#if message}<p class="error" role="alert" {@attach (el) => el.scrollIntoView({ block: 'center' })}>{message}</p>{/if}

  <Segmented
    label={LOG.kind}
    options={[
      { value: 'workout', label: LOG.workout },
      { value: 'free', label: LOG.free },
    ]}
    value={kind}
    onchange={(k) => (kind = k)}
  />
  {#if !free}
    <section class="card">
      <PickField label={LOG.workout} hideLabel value={picked ? picked.workout.name || ED.untitled : LOG.choose} onclick={() => (choosing = true)} />
    </section>
  {/if}

  <LogFields
    {free}
    bind:name
    bind:patterns
    bind:minutes
    {workout}
    {results}
    bind:draft
    hint={workout.modules.length ? LOG.estimate(ED.estimate(workoutSec(workout, library.byId))) : undefined}
  />
  <ReviewForm {workout} {results} logged bind:draft />
</main>

{#if choosing}
  <Sheet title={LOG.chooseTitle} onclose={() => (choosing = false)}>
    {#if open.length}
      <h3>{LOG.plannedFor}</h3>
      <ul class="card list">
        {#each open as p (p.id)}
          <li><button class="plan" onclick={() => choose(p.workout, p)}>{p.workout.name || ED.untitled}</button></li>
        {/each}
      </ul>
    {/if}
    <WorkoutList own={saved} onstart={(w) => choose(w, open.find((p) => p.workout.id === w.id))} />
  </Sheet>
{/if}

<style>
  .page-sub {
    text-align: center;
  }
  .list {
    margin: 0;
    padding: 0 16px;
    list-style: none;
    background: var(--bg);
  }
  .plan {
    width: 100%;
    min-height: 56px;
    text-align: left;
    font-size: 16px;
    font-weight: 750;
  }
</style>
