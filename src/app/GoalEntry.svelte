<script lang="ts">
import { tick } from 'svelte';
import { addDays, isoWeek } from '../core/calendar/dates';
import {
  copyGoals,
  easier,
  type GoalKey,
  goalIn,
  isPattern,
  maxOf,
  spread,
  stepOf,
  stepped,
  withGoal,
  withReps,
} from '../core/calendar/goal-table';
import { emptyGoals, GOAL_MAX, hasGoals, type WeekGoals } from '../core/calendar/goals';
import { PATTERN_FAMILIES, patternsOf } from '../core/library/exercise';
import { familyPause } from '../core/library/pause';
import { CAL, GOALS, MESO, num, PATTERN_LABEL, PAUSE } from '../i18n/de';
import type { Column } from './GoalTable.svelte';
import { restingIn } from './goal-draft.svelte';
import { nameOf } from './pauses.svelte';
import { currentDay } from './today.svelte';
import Icon from './ui/Icon.svelte';
import { calm } from './ui/motion';
import NumberField from './ui/NumberField.svelte';
import StepButton from './ui/StepButton.svelte';

// Eingabe für das, was in der Tabelle gewählt ist (E-325): ein Wert in einer oder mehreren Wochen, sonst eine ganze Woche.
interface Props {
  /** Die gewählten Wochen, mindestens eine. */
  columns: readonly Column[];
  /** Ohne ihn geht es um die ganze Woche. */
  key: GoalKey | 'all' | undefined;
  keys: readonly GoalKey[];
  /** Die Woche davor, wenn sie Ziele hat. */
  before: WeekGoals | undefined;
  /** Wochen rechts von der gewählten. */
  after: readonly string[];
  /** `again`: gehört noch zum Schritt davor. */
  onchange: (f: (g: WeekGoals) => WeekGoals, into?: readonly string[], again?: boolean) => void;
  onrename: (text: string) => void;
  onmeso: () => void;
  onpauses: () => void;
}
let { columns, key, keys, before, after, onchange, onrename, onmeso, onpauses }: Props = $props();

const kwOf = (week: string) => isoWeek(week).week;
const first = $derived(columns[0]?.goals ?? emptyGoals(''));
const to = $derived(columns.at(-1)?.week ?? first.week);

const QUICK = { units: [1, 2, 3, 4, 5, 6], minutes: [60, 75, 90, 120, 150, 180], pattern: [0, 1, 2, 3, 4, 5] };
const one = $derived(keys[0] ?? 'units');
const quick = $derived(QUICK[isPattern(one) ? 'pattern' : one]);

/** Die gewählten Felder ohne pausierte. */
const values = $derived(columns.flatMap((c) => keys.flatMap((k) => (isPattern(k) && c.paused.includes(k) ? [] : [goalIn(c.goals, k)]))));
const lowest = $derived(Math.min(...values));
const highest = $derived(Math.max(...values));
const same = $derived(lowest === highest ? lowest : undefined);
const change = (f: (g: WeekGoals, k: GoalKey) => WeekGoals, again = false) => onchange((g) => keys.reduce(f, g), undefined, again);
const set = (v: number) => change((g, k) => withGoal(g, k, v));

/** Nur ein einzelnes Muster hat ein Wdh-Ziel und einen Grund, warum es pausiert ist. */
const pattern = $derived(key && key !== 'all' && isPattern(key) ? key : undefined);
const reps = $derived(
  pattern ? [...new Set(columns.filter((c) => !c.paused.includes(pattern)).map((c) => c.goals.patterns[pattern]?.reps ?? 0))] : [],
);
const pause = $derived.by(() => {
  if (!pattern) return undefined;
  const all = columns.map((c) => familyPause(pattern, restingIn(c.week)));
  const found = all.find((p) => p.whole) ?? all.find((p) => p.pauses.length);
  const why = found?.pauses[0];
  if (!why) return undefined;
  if (found.whole) return PAUSE.goal(why, currentDay.iso);
  const left = patternsOf(pattern).find((p) => p !== why.id);
  return PAUSE.only(left ? PATTERN_LABEL[left] : '', nameOf(why));
});

/** Die Eingabe verdeckt nie, wofür sie gilt: Felder und feste Meldungen halten Abstand von ihrer Höhe. */
let height = $state(0);
$effect(() => {
  const { style } = document.documentElement;
  style.setProperty('--below', `${height + 16}px`);
  return () => style.removeProperty('--below');
});
$effect(() => {
  if (!key || !height) return;
  void tick().then(() =>
    document.querySelector('main .cell.on')?.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' }),
  );
});
</script>

<section class="goal-entry" aria-label={GOALS.entry} bind:clientHeight={height}>
  <div class="top">
    <h2 aria-live="polite">{#if key}{GOALS.row(key)}<small>{GOALS.weeks(kwOf(first.week), kwOf(to))}</small>{:else}{CAL.title(kwOf(first.week))}<small>{CAL.range(first.week, addDays(first.week, 6))}</small>{/if}</h2>
    {#if key && values.length}
      <span class="step">
        <StepButton label={GOALS.row(key)} dir="less" disabled={!highest} onclick={(again) => change((g, k) => stepped(g, k, -1), again)} />
        <NumberField label={GOALS.row(key)} value={same} empty={GOALS.mixed(lowest, highest)} min={0} max={maxOf(one)} whole size={highest > 999 ? 'wide' : undefined} onchange={set} />
        <StepButton label={GOALS.row(key)} dir="more" disabled={lowest >= maxOf(one)} onclick={(again) => change((g, k) => stepped(g, k, 1), again)} />
      </span>
    {/if}
  </div>
  {#if key}
    {#if values.length}
      <div class="quick" role="group" aria-label={GOALS.row(key)}>
        {#each quick as q (q)}<button aria-pressed={same === q} onclick={() => set(q)}>{num(q)}</button>{/each}
      </div>
      {#if pattern}
        <div class="more">
          <label><span>{GOALS.reps}</span>
            <NumberField
              label={GOALS.reps}
              value={reps.length === 1 ? reps[0] || undefined : undefined}
              empty={reps.length > 1 ? GOALS.mixedReps : '–'}
              min={0}
              max={GOAL_MAX.reps}
              whole
              onchange={(v) => onchange((g) => withReps(g, pattern, v))}
              onclear={() => onchange((g) => withReps(g, pattern, 0))}
            />
          </label>
          <button class="chip act" onclick={() => onchange((g) => spread(g, pattern, PATTERN_FAMILIES))}>{GOALS.toAll}</button>
        </div>
      {/if}
    {/if}
    {#if pause}<button class="why" onclick={onpauses}><Icon name="pause" size={16} />{pause}<Icon name="right" size={16} /></button>{/if}
  {:else}
    <div class="name">
      <h3 id="goal-atp">{GOALS.atp}</h3>
      <button class="chip act" onclick={onmeso}>{MESO.title}</button>
      {#key first.week}
        <input class="box" aria-labelledby="goal-atp" type="text" maxlength={GOAL_MAX.atp} placeholder={GOALS.atpPlaceholder} value={first.atp ?? ''} oninput={(e) => onrename(e.currentTarget.value)} />
      {/key}
    </div>
    <div class="more">
      {#if before}
        {const kw = $derived(kwOf(before.week))}
        <button class="chip act" onclick={() => onchange((g) => copyGoals(before, g))}>{GOALS.like(kw)}</button>
        <button class="chip act" onclick={() => onchange((g) => copyGoals(easier(before), g))}>{GOALS.easier(kw)}</button>
      {/if}
      {#if hasGoals(first)}
        {#if after[0]}<button class="chip act" onclick={() => onchange((g) => copyGoals(first, g), after)}>{GOALS.toWeeks(kwOf(after[0]), kwOf(after.at(-1) ?? ''))}</button>{/if}
        <button class="chip act" onclick={() => onchange((g) => copyGoals(emptyGoals(g.week), g))}>{GOALS.clear}</button>
      {/if}
    </div>
  {/if}
</section>

<style>
  .goal-entry {
    position: sticky;
    bottom: 0;
    z-index: 4;
    margin: auto -20px 0;
    padding: 12px 20px calc(16px + env(safe-area-inset-bottom));
    display: flex;
    flex-direction: column;
    gap: 12px;
    background: var(--surf);
    border-top: 1px solid var(--line);
    border-radius: 28px 28px 0 0;
    box-shadow: 0 -8px 24px rgb(0 0 0 / 0.08);
  }
  .top,
  .step,
  label {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .top {
    justify-content: space-between;
    min-height: 48px;
  }
  h2 {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .quick {
    display: grid;
    grid-auto-flow: column;
    grid-auto-columns: 1fr;
    gap: 6px;
  }
  .quick button {
    min-height: 48px;
    padding: 0;
    border-radius: 999px;
    background: var(--chip);
    font-size: 16px;
    font-weight: 750;
  }
  .quick button[aria-pressed="true"] {
    background: var(--acc);
    color: var(--on-acc);
  }
  .more {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 16px 8px;
  }
  .name {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  .name input {
    width: 100%;
  }
  .name + .more {
    justify-content: flex-start;
    padding: 4px 0;
  }
  label {
    font-size: 14px;
    font-weight: 700;
    color: var(--ink2);
  }
  .more :global(input) {
    width: 92px;
  }
  .more :global(input::placeholder) {
    font-size: 14px;
  }
  .why {
    min-height: 48px;
    padding: 0;
    display: flex;
    align-items: center;
    gap: 4px;
    font-size: 13px;
    font-weight: 650;
    color: var(--acc-ink);
  }
  @media (min-width: 1100px) {
    .goal-entry {
      margin-inline: 0;
      padding-inline: calc(50% - 260px);
    }
  }
</style>
