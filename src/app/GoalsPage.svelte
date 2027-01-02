<script lang="ts">
import { untrack } from 'svelte';
import { addDays, isoWeek, weekStart } from '../core/calendar/dates';
import { type GoalKey, tooMany } from '../core/calendar/goal-table';
import { hasGoals, unitsOf } from '../core/calendar/goals';
import { nameParts } from '../core/calendar/meso';
import { PATTERN_FAMILIES } from '../core/library/exercise';
import { pausedFamilies } from '../core/library/pause';
import { CAL, GOALS } from '../i18n/de';
import GoalEntry from './GoalEntry.svelte';
import GoalTable, { type Column } from './GoalTable.svelte';
import { GoalDraft, restingIn } from './goal-draft.svelte';
import { goals } from './goals.svelte';
import MesoSheet from './MesoSheet.svelte';
import PauseOverview from './PauseOverview.svelte';
import { sharesOf } from './progress.svelte';
import { router } from './router.svelte';
import { Saving } from './saving.svelte';
import { currentDay } from './today.svelte';
import EditBar from './ui/EditBar.svelte';
import Icon from './ui/Icon.svelte';
import PrevNext from './ui/PrevNext.svelte';
import { wide } from './wide.svelte';

// Wochenziele von Hand für mehrere Wochen (E-083, E-119, E-325): oben die Tabelle, in der man auswählt, unten fest die Eingabe
// dafür. Gespeichert werden alle geänderten Wochen zusammen.
interface Props {
  date: string;
}
let { date }: Props = $props();

const draft = new GoalDraft();
const saving = new Saving();
const count = $derived(wide.on ? 8 : 4);
let first = $state(untrack(() => weekStart(date)));
/** Was in jeder Woche gemacht und geplant ist: hängt nicht am Entwurf, ein Tipp auf eine Zahl zählt also nichts neu. */
const shown = $derived(
  Array.from({ length: count }, (_, i) => {
    const week = addDays(first, 7 * i);
    return { week, shares: sharesOf(week) };
  }),
);
const columns = $derived(
  shown.map(({ week, shares }): Column => {
    const goals = draft.of(week);
    const paused = pausedFamilies(restingIn(week));
    return { week, goals, shares, paused, name: nameParts(goals.atp), tooMany: tooMany({ ...goals, paused }) };
  }),
);

/** Gewählt: eine Zeile (`key`), eine Woche (`week`) oder mit beiden ein Feld. Ein Mesozyklus (sein erster Montag) begrenzt die Zeilen. */
let key = $state<GoalKey | 'all' | undefined>('units');
let week = $state<string | undefined>();
let block = $state<string | undefined>();
/** Benachbarte Wochen desselben Mesozyklus liegen unter einem Band. */
const bands = $derived(
  columns.reduce<{ readonly name: string | undefined; readonly weeks: string[] }[]>((all, c) => {
    const last = all.at(-1);
    if (last?.name && last.name === c.name.meso) last.weeks.push(c.week);
    else all.push({ name: c.name.meso, weeks: [c.week] });
    return all;
  }, []),
);
const weeks = $derived(week ? [week] : (bands.find((b) => b.weeks[0] === block)?.weeks ?? columns.map((c) => c.week)));
const keys = $derived<readonly GoalKey[]>(key === 'all' ? PATTERN_FAMILIES : key ? [key] : []);
/** Gewählte Spalten, die dastehen: Für eine Woche, die man nicht sieht, gibt es keine Eingabe (B-333). */
const at = $derived(key || week ? columns.filter((c) => weeks.includes(c.week)) : []);
const chosen = (c: Column, k: GoalKey) => weeks.includes(c.week) && (key ? keys.includes(k) : !!week);

function pick(k: typeof key, w: string | undefined) {
  const again = key === k && week === w;
  key = again ? undefined : k;
  week = again ? undefined : w;
}
function pickBlock(start: string | undefined) {
  block = block === start ? undefined : start;
  week = undefined;
  key ??= 'units';
}
function turn(by: 1 | -1) {
  first = addDays(first, 7 * count * by);
  block = undefined;
}

const hints = $derived(
  columns.flatMap((c) =>
    c.tooMany.length
      ? [
          GOALS.tooMany(
            isoWeek(c.week).week,
            c.goals.units ?? 0,
            c.tooMany.map((f) => GOALS.times(unitsOf(c.goals.patterns[f]), f)),
          ),
        ]
      : [],
  ),
);

/** Woche, ab der „Mesozyklus anlegen“ benennt. */
let naming = $state<string | undefined>();
let overview = $state(false);

const last = $derived(addDays(first, 7 * (count - 1)));
const back = () => router.back({ tab: 'kalender', view: 'woche', date });
const save = () =>
  saving.once(async () => {
    await draft.save();
    back();
  }, GOALS.saveError);
</script>

<main class={['page broad', { entering: at.length }]}>
  <EditBar title={GOALS.title} changed={draft.changed.length > 0} busy={goals.status !== 'ready'} oncancel={back} onsave={save} />
  <div class="head">
    <div>
      <h2>{GOALS.weeks(isoWeek(first).week, isoWeek(last).week)}</h2>
      <p class="page-sub">{CAL.range(first, addDays(last, 6))}</p>
    </div>
    {#if draft.canUndo}<button class="undo" aria-label={GOALS.undo} onclick={() => draft.undo()}><Icon name="undo" size={24} /></button>{/if}
    <PrevNext prevLabel={GOALS.earlier(count)} nextLabel={GOALS.later(count)} onprev={() => turn(-1)} onnext={() => turn(1)} />
  </div>
  {#if saving.error}<p class="error" role="alert">{saving.error}</p>{/if}

  {#if goals.status !== 'ready'}
    <p class="card note">…</p>
  {:else}
    <GoalTable {columns} {bands} {chosen} {key} {week} {block} thisWeek={weekStart(currentDay.iso)} onpick={pick} onblock={pickBlock} />
    {#if hints.length}<p class="callout">{#each hints as h (h)}<span>{h}</span>{/each}</p>{/if}
    {#if at.length}
      {const before = $derived(week ? draft.of(addDays(week, -7)) : undefined)}
      <GoalEntry
        columns={at}
        {key}
        {keys}
        before={hasGoals(before) ? before : undefined}
        after={week ? columns.map((c) => c.week).filter((w) => w > (week ?? '')) : []}
        onchange={(f, into = weeks, again) => draft.change(into, f, again)}
        onrename={(text) => week && draft.rename(week, text)}
        onmeso={() => (naming = week)}
        onpauses={() => (overview = true)}
      />
    {/if}
  {/if}
</main>

{#if naming}<MesoSheet from={naming} onnamed={(names) => draft.forgetNames(names.keys())} onclose={() => (naming = undefined)} />{/if}
{#if overview}<PauseOverview onclose={() => (overview = false)} />{/if}

<style>
  main {
    min-height: 100svh;
    padding-bottom: 40px;
  }
  /* Die Eingabe steht am unteren Rand und bringt ihren Abstand selbst mit. */
  .entering {
    padding-bottom: 0;
  }
  .head {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .head > div:first-child {
    flex: 1;
    min-width: 0;
  }
  .undo {
    width: 48px;
    height: 48px;
    padding: 0;
    display: grid;
    place-items: center;
    border-radius: 50%;
  }
  .callout span {
    display: block;
  }
</style>
