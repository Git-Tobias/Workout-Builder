<script lang="ts">
import { todayIso } from '../adapters/clock';
import type { Module, Workout } from '../core/timer/model';
import { estimatedRounds, moduleSecAt, needs, workoutFamilies, workoutSec } from '../core/workout/balance';
import { linkExercises, problems } from '../core/workout/edit';
import { BR, boardDose, ED, EX, FAMILY_LABEL, formatLabel, kgLabel, minutes, WL } from '../i18n/de';
import ReadyList from './editor/ReadyList.svelte';
import { equipment } from './equipment.svelte';
import { historyLog } from './history.svelte';
import { library } from './library.svelte';
import { plans } from './plans.svelte';
import { router } from './router.svelte';
import BackBar from './ui/BackBar.svelte';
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
const w = $derived<Workout | undefined>(stored ?? planned?.workout ?? samples.find((s) => s.id === id));
const lib = $derived(new Map(library.exercises.map((e) => [e.id, e])));
// Beispiele kennen ihre Übungen nur beim Namen; verknüpft rechnen Dauer und Muster mit dem Tempo aus dem Steckbrief.
const linked = $derived(w && linkExercises(w, library.exercises));
const total = $derived(linked ? workoutSec(linked, lib) : 0);
const families = $derived(linked ? workoutFamilies(linked, lib).slice(0, 4) : []);
const ready = $derived(w ? needs(w) : []);
const usage = $derived(w && historyLog.usage.get(w.id));
let done = $state(new Set<number>());
let error = $state('');

const editRoute = (wid: string) => ({ tab: 'bibliothek', view: 'bauen', id: wid }) as const;

function toggle(i: number) {
  const next = new Set(done);
  if (!next.delete(i)) next.add(i);
  done = next;
}

async function adjust() {
  if (!w) return;
  if (stored) {
    const back = router.previous;
    if (back?.tab === 'bibliothek' && back.view === 'bauen' && back.id === stored.id) router.back(editRoute(stored.id));
    else router.go(editRoute(stored.id));
    return;
  }
  try {
    const c = await own.create(linkExercises(w, library.exercises), ED.copyName(w.name));
    // Die Kopie ersetzt das Briefing des Originals: Speichern führt zurück zur Liste, nicht zum Original.
    router.replace(editRoute(c.id));
  } catch (e) {
    error = `${EX.saveError} ${String(e)}`;
  }
}

function start() {
  if (!w) return;
  // Unvollständige eigene Workouts zeigt der Editor mit dem, was fehlt (Doku 15).
  if (stored && problems(stored).length) router.go(editRoute(stored.id));
  else onstart(w, planned?.id);
}

/** Kopfzeile eines Moduls am Whiteboard: Rolle, Titel und Timer ohne Doppelung („For Time“ steckt in „For Time · Cap 15:00“), Schema. */
function head(m: Module): string {
  const f = formatLabel(m.format);
  const t = m.title.trim();
  const name = !t || f.startsWith(t) ? [f] : t.includes(f) ? [t] : [t, f];
  return [m.role, ...name, m.schema?.join('-') ?? ''].filter(Boolean).join(' · ');
}

function line(m: Module, e: Module['entries'][number]): string {
  const load = e.load && kgLabel(e.load);
  return [e.name, load ?? '', e.sides ? BR.perSide : '', e.dose.mode === 'fixed' && m.schema?.length ? BR.perRound : '']
    .filter(Boolean)
    .join(' · ');
}

/** „Hauptteil ≈ 9 min“, beim AMRAP mit geschätzten Runden. */
function timing(i: number): string | undefined {
  if (!linked) return undefined;
  const m = linked.modules[i];
  const sec = moduleSecAt(linked, i, lib);
  if (!m || sec === undefined || m.format.kind === 'rest') return undefined;
  const r = m.format.kind === 'amrap' || m.format.kind === 'amrapUntilCap' ? estimatedRounds(linked, i, lib) : undefined;
  return [`${m.role} ≈ ${minutes(sec)}`, r === undefined ? '' : BR.rounds(r)].filter(Boolean).join(' · ');
}
</script>

<main class="page with-actionbar">
  <BackBar backLabel={EX.back} onback={() => router.back({ tab: 'start', view: 'main' })} />
  {#if !w}
    <p class="card note">{own.status === 'ready' ? BR.notFound : '…'}</p>
  {:else}
    <div>
      <h1 class="name">{w.name || ED.untitled}</h1>
      <p class="meta">
        <button class="placechip" onclick={() => router.go({ tab: 'profil', view: 'orte' })}>{equipment.active?.name ?? ED.noPlace}</button>
        <span>{[ED.estimate(total), ...families.map((f) => FAMILY_LABEL[f])].join(' · ')}</span>
      </p>
      <p class="usage">{usage ? WL.usageLong(usage, todayIso()) : WL.never}</p>
    </div>

    <section class="card">
      <div class="chead"><h2>{BR.flow}</h2></div>
      {#each w.modules as m, i (m.id)}
        {@const prev = w.modules[i - 1]}
        {#if prev}
          <p class="then">{prev.transition.kind === 'direct' ? '' : BR.afterwards(prev.transition)}</p>
        {/if}
        <div class="block">
          <h3>{head(m)}</h3>
          {#each m.entries as e (e.id)}
            <p class="wb"><b>{boardDose(e, m)}</b><span>{line(m, e)}</span></p>
          {:else}
            {#if m.format.kind !== 'rest'}<p class="hint">{BR.timerOnly}</p>{/if}
          {/each}
        </div>
      {/each}
    </section>

    <section class="card">
      <h2>{BR.plan}</h2>
      {#if w.description}<p class="desc">{w.description}</p>{/if}
      <ul class="times">
        {#each w.modules as m, i (m.id)}
          {@const t = timing(i)}
          {#if t}<li>{t}</li>{/if}
        {/each}
      </ul>
      <p class="hint">{BR.planHint}</p>
    </section>

    {#if ready.length}
      <section class="card">
        <div class="chead"><h2>{BR.ready}</h2><span>{BR.readyCount(done.size, ready.length)}</span></div>
        <ReadyList needs={ready} workout={w} {done} ontoggle={toggle} />
      </section>
    {/if}
    {#if error}<p class="error" role="alert">{error}</p>{/if}

    <div class="actionbar">
      {#if planned}
        <button class="pill outline" onclick={() => router.go({ tab: 'kalender', view: 'planen', date: planned.date })}>{BR.replan}</button>
      {:else}
        <button class="pill outline" onclick={adjust}>{BR.adjust}</button>
      {/if}
      <button class="pill solid" onclick={start}>
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor" /></svg>
        {BR.start}
      </button>
    </div>
  {/if}
</main>

<style>
  .name {
    margin: 0;
    font-size: 30px;
    font-weight: 800;
    line-height: 1.1;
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
  .usage {
    margin: 6px 0 0;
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
  h2 {
    margin: 0;
    font-size: 18px;
    font-weight: 800;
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
    font-size: 13px;
    font-weight: 800;
    color: var(--ink2);
  }
  .wb {
    display: flex;
    gap: 10px;
    margin: 0;
    font-size: 16px;
    line-height: 1.5;
  }
  .wb b {
    min-width: 76px;
    font-weight: 800;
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
  .hint,
  .note {
    margin: 0;
    font-size: 13px;
    color: var(--ink2);
  }
  .error {
    margin: 0;
    color: var(--err);
    font-size: 14px;
  }
</style>
