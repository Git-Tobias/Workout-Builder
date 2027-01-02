<script lang="ts">
import { loadOf } from '../core/calendar/volume';
import { roundCount } from '../core/timer/dose';
import type { ModuleResult } from '../core/timer/engine';
import { formatClock } from '../core/timer/format';
import type { Workout } from '../core/timer/model';
import { doneEntries } from '../core/workout/balance';
import { backTo, changesBetween } from '../core/workout/changes';
import { onlyEasy } from '../core/workout/edit';
import { bestIds, easyResults, grossOf, type HistoryEntry, mainResult, scoreOf, workedIn } from '../core/workout/history';
import { lapsIn } from '../core/workout/laps';
import { hasMore, ratedRows } from '../core/workout/review';
import { measuredMs } from '../core/workout/worked';
import { CAL, DA, ED, EX, HL, kgLabels, LOG, moduleHead, num, PATTERN_LABEL, PROG, scaleLabel, scoreLabel, WL } from '../i18n/de';
import DoneList from './DoneList.svelte';
import { equipment } from './equipment.svelte';
import EasyHelp from './help/EasyHelp.svelte';
import { historyLog } from './history.svelte';
import Laps from './Laps.svelte';
import { library } from './library.svelte';
import { notice } from './notice.svelte';
import { router } from './router.svelte';
import BackBar from './ui/BackBar.svelte';
import Facts, { type Fact } from './ui/Facts.svelte';
import Icon from './ui/Icon.svelte';
import Parts from './ui/Parts.svelte';
import StarsView from './ui/StarsView.svelte';
import { undo } from './undo.svelte';
import WorkoutHistory from './WorkoutHistory.svelte';
import { workouts as own } from './workouts.svelte';

// Ein gemachtes Workout ansehen (E-180): Ergebnis, Bewertung und alle Male. Gelesen wird nur der Schnappschuss,
// spätere Änderungen an Workout oder Übungen ändern hier nichts.
interface Props {
  id: string;
  samples: readonly Workout[];
}
let { id, samples }: Props = $props();

const entry = $derived(historyLog.get(id));
const main = $derived(entry && mainResult(entry));
const rest = $derived(entry?.results.filter((r) => r !== main && (moduleOf(r)?.format.kind ?? 'rest') !== 'rest') ?? []);
const best = $derived(!!entry && bestIds(historyLog.list.filter((e) => e.workoutId === entry.workoutId)).has(entry.id));
const place = $derived(equipment.location(entry?.workout.place)?.name);
const rated = $derived(entry?.review ? ratedRows(entry.workout, entry.results, entry.review) : []);
const review = $derived(entry?.review);
/** Eigene RPE von Warm-up und Cool-down (E-280). */
const easy = $derived(
  entry
    ? easyResults(entry.workout, entry.results).flatMap(({ module, result: { moduleIndex: index } }) => {
        const rpe = entry.review?.easyRpe?.[index];
        return rpe === undefined ? [] : [{ index, head: moduleHead(module), rpe }];
      })
    : [],
);
/** Was sich seitdem geändert hat und zurückgehen kann (E-297). */
const since = $derived.by(() => {
  const mine = entry && own.get(entry.workoutId);
  const back = mine && backTo(mine, entry.workout);
  return back ? HL.changes(changesBetween(back, mine)) : '';
});
async function takeBack(e: HistoryEntry) {
  try {
    const before = await historyLog.takeBack(e);
    undo.offer(HL.takenBack(e.date, !!e.workout.today), () => historyLog.restore(before));
  } catch (err) {
    notice.report(WL.saveError, err);
  }
}
const known = $derived(!!entry && (!!own.get(entry.workoutId) || samples.some((s) => s.id === entry.workoutId)));

const moduleOf = (r: ModuleResult) => entry?.workout.modules[r.moduleIndex];
const clock = (ms: number) => formatClock(ms, false);
/** Ergebnis eines Moduls; ohne eigenes Ergebnis (EMOM, Intervalle) seine Zeit. */
function label(r: ModuleResult): string {
  const s = entry && scoreOf(entry, r);
  if (s) return scoreLabel(s);
  if (!entry?.logged) return clock(measuredMs(r));
  // Nachgetragenes kennt keine Zeiten; AMRAP-Runden sind geschätzt (E-215).
  const m = moduleOf(r);
  return m && roundCount(m) === undefined ? HL.aboutRounds(r.rounds) : '';
}
const lib = $derived(library.byId);
function done(r: ModuleResult) {
  const m = moduleOf(r);
  return entry && m ? doneEntries(m, lib, workedIn(entry, r.moduleIndex)) : [];
}
/** Mit Gesamt-RPE steht daneben, was daraus und aus der Zeit wird (E-208). */
function facts(e: HistoryEntry): Fact[] {
  const rpe = e.review?.sessionRpe;
  const load = onlyEasy(e.workout) ? undefined : loadOf(e);
  return [
    { label: HL.gross, value: clock(grossOf(e)) },
    ...(rpe === undefined || load === undefined
      ? []
      : [
          { label: DA.sessionRpe, value: num(rpe) },
          { label: PROG.load, value: num(load) },
        ]),
  ];
}
/** Zu einer eingetragenen Zeit passen die gemessenen Runden nicht mehr (E-257). */
const laps = (r: ModuleResult) => {
  const m = moduleOf(r);
  return m && entry && entry.review?.times?.[r.moduleIndex] === undefined ? lapsIn(m, r, workedIn(entry, r.moduleIndex).rounds) : undefined;
};
</script>

<main class="page broad">
  <BackBar
    backLabel={EX.back}
    title={entry?.workout.name || ED.untitled}
    sub={entry && HL.day(entry.date)}
    onback={() => router.back(entry ? { tab: 'kalender', view: 'verlauf', date: entry.date } : { tab: 'kalender', view: 'woche' })}
    action={entry ? { label: EX.edit, onclick: () => router.go({ tab: 'kalender', view: 'bewerten', id }) } : undefined}
  />
  {#if !entry}
    <p class="card hint">{historyLog.status === 'ready' ? HL.gone : '…'}</p>
  {:else}
    <div>
      <h1>{entry.workout.name || ED.untitled}</h1>
      <div class="titled"><p class="page-sub">{[HL.day(entry.date), place ?? '', entry.logged ? HL.logged : '', onlyEasy(entry.workout) ? CAL.notCounted : '', scaleLabel(review?.scale, entry.workout.today)].filter(Boolean).join(' · ')}</p>{#if onlyEasy(entry.workout)}<EasyHelp />{/if}</div>
    </div>

    <div class="cols">
      <div>
        <section class="card">
          {#if entry.patterns}
            <h2 class="label">{CAL.patterns}</h2>
            <p class="free">{entry.patterns.map((p) => PATTERN_LABEL[p]).join(' · ') || LOG.noPatterns}</p>
          {/if}
          {#if main}
            {const m = $derived(moduleOf(main))}
            {#if m}<h2 class="label"><Parts text={moduleHead(m)} /></h2>{/if}
            {#if label(main)}<p class="big">{label(main)}</p>{/if}
            {#if best}<p class="best">{HL.bestSoFar}</p>{/if}
            {@render lapRow(main)}
          {/if}
          {#each rest as r (r.moduleIndex)}
            {const m = $derived(moduleOf(r))}
            <div class="module">
              <div class="line"><h2 class="label">{#if m}<Parts text={moduleHead(m)} />{/if}</h2><b>{label(r)}</b></div>
              {@render lapRow(r)}
            </div>
          {/each}
        </section>

        <Facts items={facts(entry)} />

        <section class="card">
          <div class="line"><h2>{HL.review}</h2>{#if review?.stars}<StarsView value={review.stars} big />{/if}</div>
          {#if !review || (entry.logged && !review.stars && !rated.length && !easy.length && !hasMore(review))}<p class="hint">{HL.noReview}</p>{/if}
          {#each easy as x (x.index)}
            <div class="line ex"><b class="head"><Parts text={x.head} /></b><b>{HL.easyRpe(x.rpe)}</b></div>
          {/each}
          {#each rated as r (r.key)}
            <div class="line ex">
              <span class="col"><b>{r.name}</b><small>{[r.range ?? '', kgLabels([r.load, ...(r.also ?? [])])].filter(Boolean).join(' · ')}</small></span>
              <span class="col right"><b>{HL.rpe(r.rpe)}</b>{#if r.verdict}<small>{DA.verdict[r.verdict]}</small>{/if}</span>
            </div>
          {/each}
          {#each [[DA.fun, review?.fun], [DA.stimulus, review?.stimulus], [DA.flow, review?.flow]] as const as [name, value] (name)}
            {#if value !== undefined}<div class="line ex"><b>{name}</b><StarsView {value} /></div>{/if}
          {/each}
          {#if review?.again !== undefined}<div class="line ex"><b>{DA.again}</b><b>{review.again ? DA.yes : DA.no}</b></div>{/if}
          {#if review?.note}<p class="note">{review.note}</p>{/if}
        </section>

      </div>
      <div>
        {#if !entry.patterns}<WorkoutHistory workoutId={entry.workoutId} current={entry.id} />{/if}

        {#if since}
          <section class="card">
            <h2>{HL.since(!!entry.workout.today)}</h2>
            <p class="hint"><Parts text={since} /></p>
            <button class="pill outline" onclick={() => takeBack(entry)}>{HL.takeBack(!!entry.workout.today)}</button>
          </section>
        {/if}

        {#if known}
          <button class="pill solid" onclick={() => router.go({ tab: 'start', view: 'briefing', id: entry.workoutId })}>
            <Icon name="play" />
            {HL.again}
          </button>
        {/if}
      </div>
    </div>
  {/if}
</main>

{#snippet lapRow(r: ModuleResult)}
  {const list = $derived(laps(r))}
  {#if list}<Laps {...list} />{/if}
  {#if done(r).length}<DoneList rows={done(r)} />{/if}
{/snippet}

<style>
  h1 {
    margin: 0 0 4px;
  }
  section.card {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .big {
    margin: 0;
    font-size: 40px;
    font-weight: 800;
    font-stretch: 75%;
    line-height: 1;
  }
  .free {
    margin: 0;
    font-size: 16px;
    font-weight: 750;
  }
  .best {
    margin: 0;
    font-size: 14px;
    font-weight: 750;
    color: var(--acc-ink);
  }
  .line {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
  }
  .line b {
    white-space: nowrap;
    font-size: 16px;
    font-weight: 750;
  }
  .line .head {
    white-space: normal;
  }
  .module,
  .ex {
    padding-top: 12px;
    border-top: 1px solid var(--line);
  }
  .module:first-child {
    padding-top: 0;
    border-top: 0;
  }
  .module {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .col {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }
  .right {
    flex: none;
    align-items: flex-end;
  }
  .note {
    padding: 12px 16px;
    border-radius: var(--r-inner);
    background: var(--chip);
    line-height: 1.4;
    white-space: pre-line;
    overflow-wrap: anywhere;
    user-select: text;
    -webkit-user-select: text;
  }
</style>
