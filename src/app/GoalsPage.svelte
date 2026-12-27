<script lang="ts">
import { addDays, isoWeek, weekDays, weekStart } from '../core/calendar/dates';
import { copyGoals, emptyGoals, type PatternGoal, type WeekGoals } from '../core/calendar/goals';
import { PATTERN_FAMILIES, type PatternFamily } from '../core/library/exercise';
import { sameContent } from '../core/same';
import { CAL, FAMILY_LABEL, failure, GOALS } from '../i18n/de';
import { goals } from './goals.svelte';
import { router } from './router.svelte';
import EditBar from './ui/EditBar.svelte';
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
let error = $state('');

// Erst wenn die gespeicherten Ziele da sind: Ein leerer Entwurf würde sie beim Speichern überschreiben (B-200).
$effect(() => {
  if (draft === undefined && goals.status === 'ready') draft = opened = goals.get(week) ?? emptyGoals(week);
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
  if (!draft) return;
  const { atp: _old, ...rest } = draft;
  const t = text.trim().slice(0, 60);
  draft = t ? { ...rest, atp: t } : rest;
}

async function save() {
  if (!draft || invalid.length) return;
  try {
    await goals.save(draft);
    back();
  } catch (e) {
    error = failure(GOALS.saveError, e);
  }
}
</script>

<main class="page">
  <EditBar title={GOALS.title} changed={!sameContent(draft, opened)} busy={!draft} oncancel={back} onsave={save} />
  <div class="head">
    <div>
      <h2 class="title">{CAL.title(isoWeek(date).week)}</h2>
      <p class="page-sub">{CAL.range(days[0] ?? date, days[6] ?? date)}</p>
    </div>
    <button class="pill outline copy" disabled={!prev} onclick={() => prev && (draft = copyGoals(prev, week))}>{GOALS.copy}</button>
  </div>
  {#if error}<p class="error" role="alert">{error}</p>{/if}

  {#if !draft}
    <p class="card note">…</p>
  {:else}
    <label class="field">
      <span>{GOALS.atp}</span>
      <input type="text" maxlength="60" placeholder={GOALS.atpPlaceholder} value={draft.atp ?? ''} oninput={(e) => setAtp(e.currentTarget.value)} />
    </label>

    <section class="card">
      <Stepper label={GOALS.units} unit={GOALS.prev(prev?.units)} value={draft.units ?? 0} step={1} min={0} max={21} onchange={(v) => setNumber('units', v)} />
      <Stepper label={GOALS.minutes} unit={GOALS.prev(prev?.minutes)} value={draft.minutes ?? 0} step={5} min={0} max={1500} onchange={(v) => setNumber('minutes', v)} />
    </section>

    <section class="card">
      <div class="chead"><h2>{GOALS.patterns}</h2><span>{GOALS.patternsHint}</span></div>
      {#each PATTERN_FAMILIES as f (f)}
        {const g = $derived(draft.patterns[f])}
        <div class="prow">
          <div class="step">
            <Stepper label={FAMILY_LABEL[f]} icon={f} value={g?.units ?? 0} step={1} min={0} max={14} onchange={(units) => setPattern(f, { units, ...(g?.reps !== undefined ? { reps: g.reps } : {}) })} />
          </div>
          <input
            class="reps"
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
      {/each}
    </section>
  {/if}
</main>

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
  .field {
    display: flex;
    flex-direction: column;
    gap: 6px;
    font-size: 13px;
    font-weight: 700;
    color: var(--ink2);
  }
  input {
    min-height: 48px;
    padding: 0 18px;
    border-radius: 999px;
    border: 1.5px solid var(--line2);
    background: var(--surf);
    color: var(--ink);
    font: inherit;
    font-size: 16px;
    font-weight: 650;
  }
  input:focus {
    outline: none;
    border-color: var(--acc-ink);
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
  h2 {
    margin: 0;
    font-size: 16px;
    font-weight: 750;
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
