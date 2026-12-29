<script lang="ts">
import { addDays, isoWeek, weekDays, weekStart } from '../core/calendar/dates';
import { copyGoals, emptyGoals, hasGoals, type PatternGoal, type WeekGoals } from '../core/calendar/goals';
import { PATTERN_FAMILIES, type PatternFamily, patternsOf } from '../core/library/exercise';
import { familyPause, pausedOn } from '../core/library/pause';
import { sameContent } from '../core/same';
import { CAL, FAMILY_LABEL, GOALS, MESO, PATTERN_LABEL, PAUSE } from '../i18n/de';
import { goals } from './goals.svelte';
import MesoSheet from './MesoSheet.svelte';
import PauseOverview from './PauseOverview.svelte';
import { nameOf } from './pauses.svelte';
import { router } from './router.svelte';
import { Saving } from './saving.svelte';
import { settings } from './settings.svelte';
import { currentDay } from './today.svelte';
import EditBar from './ui/EditBar.svelte';
import Icon from './ui/Icon.svelte';
import { afterPress } from './ui/press';
import Stepper from './ui/Stepper.svelte';

// Wochenziele von Hand (Entwurf W-Ziele, E-083, E-088, E-119, E-144): ATP-Name, Einheiten und Minuten,
// je Muster Einheiten mit optionalem Wdh-Ziel. „Vorwoche kopieren“ übernimmt alles.
interface Props {
  date: string;
}
let { date }: Props = $props();

const week = $derived(weekStart(date));
const days = $derived(weekDays(date));
const prev = $derived(goals.get(addDays(week, -7)));
let draft = $state<WeekGoals | undefined>();
/** Der Stand beim Öffnen, für „Gibt es Ungespeichertes?“. */
let opened = $state.raw<WeekGoals | undefined>();
const saving = new Saving();
/** Was am Sonntag pausiert ist, hat diese Woche kein Ziel (E-286); das eingetragene bleibt im Entwurf. */
const resting = $derived(pausedOn(days[6] ?? date, settings.data.pauses));
const isPaused = (f: PatternFamily) => familyPause(f, resting).whole;
let overview = $state(false);

const withAtp = ({ atp: _old, ...rest }: WeekGoals, atp: string | undefined): WeekGoals => (atp ? { ...rest, atp } : rest);

// Erst wenn die gespeicherten Ziele da sind: Ein leerer Entwurf würde sie beim Speichern überschreiben (B-200).
// Danach folgt er nur dem Namen, den „Mesozyklus anlegen“ und sein „Rückgängig“ von außen ändern (B-306).
$effect(() => {
  if (goals.status !== 'ready') return;
  const saved = goals.get(week);
  if (!draft || !opened) draft = opened = saved ?? emptyGoals(week);
  else if (saved?.atp !== opened.atp) {
    draft = withAtp(draft, saved?.atp);
    opened = withAtp(opened, saved?.atp);
  }
});

const back = () => router.back({ tab: 'kalender', view: 'woche', date });

function setPattern(f: PatternFamily, g: PatternGoal | undefined) {
  if (!draft) return;
  const patterns = { ...draft.patterns };
  if (g && (g.units > 0 || g.reps !== undefined)) patterns[f] = g;
  else delete patterns[f];
  draft = { ...draft, patterns };
}

/** Felder mit ungültigem Wdh-Ziel: Hinweis darunter, Speichern wartet (nichts bleibt still liegen, P-01). */
let invalid = $state<readonly PatternFamily[]>([]);

/** Wdh-Ziel aus dem Feld: ganze Zahl 1–5000, leer = kein Ziel. */
function setReps(f: PatternFamily, text: string) {
  const units = draft?.patterns[f]?.units ?? 0;
  const t = text.trim();
  const n = Number(t);
  const ok = t === '' || (Number.isInteger(n) && n > 0 && n <= 5000);
  invalid = ok ? invalid.filter((x) => x !== f) : [...new Set([...invalid, f])];
  if (ok) setPattern(f, t === '' ? { units } : { units, reps: n });
}

function setNumber(key: 'units' | 'minutes', v: number) {
  if (!draft) return;
  const { [key]: _old, ...rest } = draft;
  draft = v > 0 ? { ...rest, [key]: v } : rest;
}

function setAtp(text: string) {
  if (draft) draft = withAtp(draft, text.trim().slice(0, 60));
}

let naming = $state(false);
/** Gilt auch, wenn die Woche schon so hieß und nur das Feld geändert war (B-309). */
function onnamed(names: ReadonlyMap<string, string>) {
  const name = names.get(week);
  if (name) setAtp(name);
}

/** Ein ungültiges Wdh-Ziel verschwindet mit seinem Feld, wenn das Muster gerade pausiert wurde. */
function closeOverview() {
  overview = false;
  invalid = invalid.filter((f) => !isPaused(f));
}

async function save() {
  const goal = draft;
  if (!goal || invalid.some((f) => !isPaused(f))) return;
  await saving.once(async () => {
    await goals.save(goal);
    back();
  }, GOALS.saveError);
}
</script>

<main class="page">
  <EditBar title={GOALS.title} changed={!sameContent(draft, opened)} busy={!draft} oncancel={back} onsave={save} />
  <div class="head">
    <div>
      <h2 class="title">{CAL.title(isoWeek(date).week)}</h2>
      <p class="page-sub">{CAL.range(days[0] ?? date, days[6] ?? date)}</p>
    </div>
    <button class="pill outline copy" disabled={!draft || !hasGoals(prev)} onclick={() => draft && prev && (draft = copyGoals(prev, draft))}>{GOALS.copy}</button>
  </div>
  {#if saving.error}<p class="error" role="alert">{saving.error}</p>{/if}

  {#if !draft}
    <p class="card note">…</p>
  {:else}
    <label class="field">
      <span>{GOALS.atp}</span>
      <input class="box" type="text" maxlength="60" placeholder={GOALS.atpPlaceholder} value={draft.atp ?? ''} oninput={(e) => setAtp(e.currentTarget.value)} />
    </label>
    <button class="chip act meso" onclick={() => (naming = true)}>{MESO.title}</button>

    <section class="card">
      <Stepper label={GOALS.units} unit={GOALS.prev(prev?.units)} value={draft.units ?? 0} step={1} min={0} max={21} onchange={(v) => setNumber('units', v)} />
      <Stepper label={GOALS.minutes} unit={GOALS.prev(prev?.minutes)} value={draft.minutes ?? 0} step={5} min={0} max={1500} onchange={(v) => setNumber('minutes', v)} />
    </section>

    <section class="card">
      <div class="chead"><h2>{GOALS.patterns}</h2><span>{GOALS.patternsHint}</span></div>
      {#each PATTERN_FAMILIES as f (f)}
        {const g = $derived(draft.patterns[f])}
        {const pause = $derived(familyPause(f, resting))}
        {const first = $derived(pause.pauses[0])}
        {#if pause.whole && first}
        <button class="resting" onclick={() => (overview = true)}>
          <span class="who"><Icon name={f} /><b>{FAMILY_LABEL[f]}</b></span>
          <span class="why"><Icon name="pause" size={16} />{PAUSE.goal(first, currentDay.iso)}<Icon name="right" size={16} /></span>
        </button>
        {:else}
        <div class="prow">
          <div class="step">
            <Stepper label={FAMILY_LABEL[f]} icon={f} value={g?.units ?? 0} step={1} min={0} max={14} onchange={(units) => setPattern(f, { units, ...(g?.reps !== undefined ? { reps: g.reps } : {}) })} />
          </div>
          <input
            class="box reps"
            type="text"
            inputmode="numeric"
            placeholder={GOALS.reps}
            aria-label={GOALS.repsLabel(FAMILY_LABEL[f])}
            value={g?.reps ?? ''}
            aria-invalid={invalid.includes(f)}
            onchange={({ currentTarget }) => afterPress(() => setReps(f, currentTarget.value))}
          />
        </div>
        {#if invalid.includes(f)}<p class="error" role="alert">{GOALS.repsInvalid}</p>{/if}
        {#if first}
          {const left = $derived(patternsOf(f).find((p) => p !== first.id))}
          <button class="why only" onclick={() => (overview = true)}>
            <Icon name="pause" size={16} />{PAUSE.only(left ? PATTERN_LABEL[left] : '', nameOf(first))}<Icon name="right" size={16} />
          </button>
        {/if}
        {/if}
      {/each}
    </section>
  {/if}
</main>

{#if naming}<MesoSheet from={week} {onnamed} onclose={() => (naming = false)} />{/if}
{#if overview}<PauseOverview onclose={closeOverview} />{/if}

<style>
  .head {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 12px;
  }
  .title {
    margin: 0;
    font-size: 22px;
    font-weight: 800;
  }
  .copy {
    min-height: 48px;
    padding: 0 16px;
    font-size: 14px;
  }
  .meso {
    align-self: flex-start;
  }
  .card {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .chead {
    display: flex;
    flex-direction: column;
  }
  .chead span {
    font-size: 12px;
    color: var(--ink2);
  }
  .prow {
    display: grid;
    grid-template-columns: 1fr 64px;
    gap: 12px;
    align-items: center;
  }
  .resting {
    min-height: 48px;
    padding: 0;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    color: var(--ink2);
  }
  .who,
  .why {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .who b {
    font-size: 16px;
    font-weight: 700;
  }
  .why {
    gap: 4px;
    font-size: 13px;
    font-weight: 650;
    text-align: left;
    color: var(--acc-ink);
  }
  .only {
    min-height: 48px;
    margin: -12px 0 -4px;
    padding: 0 0 0 28px;
  }
  .step {
    min-width: 0;
  }
  .reps {
    min-height: 40px;
    padding: 0 4px;
    text-align: center;
    font-size: 14px;
  }
  /* Symbol, Name, Zähler und Wdh-Ziel passen am Handy nur eng in eine Zeile (P-12). */
  .step :global(.row) {
    gap: 8px;
  }
  .step :global(.ctl) {
    gap: 4px;
  }
  .step :global(.ctl input) {
    width: 48px;
  }
</style>
