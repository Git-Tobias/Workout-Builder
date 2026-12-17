<script lang="ts">
import { onDestroy } from 'svelte';
import { newId } from '../../adapters/ids';
import type { Exercise } from '../../core/library/exercise';
import { formatClock } from '../../core/timer/format';
import type { Entry, Module, Workout } from '../../core/timer/model';
import { balance, moduleSecAt, needs, workoutSec } from '../../core/workout/balance';
import { canShareCap, entryFrom, mapEntry, mapModule, move, newModule, problems } from '../../core/workout/edit';
import type { StoredWorkout } from '../../core/workout/schema';
import {
  BR,
  ED,
  EX,
  entryDoseLabel,
  exerciseEquipLabel,
  FAMILY_LABEL,
  FORMAT_KIND_LABEL,
  formatLabel,
  kgLabel,
  minutes,
  num,
  shortTitle,
} from '../../i18n/de';
import ExerciseList from '../ExerciseList.svelte';
import { equipment } from '../equipment.svelte';
import { library } from '../library.svelte';
import { router } from '../router.svelte';
import Sheet from '../ui/Sheet.svelte';
import { workouts } from '../workouts.svelte';
import BalanceList from './BalanceList.svelte';
import EntrySheet from './EntrySheet.svelte';
import ModuleSheet from './ModuleSheet.svelte';
import ReadyList from './ReadyList.svelte';

// Workout bauen (Doku 15, Entwurf S-Editor): Module von oben nach unten, Übungen darin, Bilanz oben.
// Jede Änderung landet sofort als Entwurf in der Datenbank (Autosave) und lässt sich rückgängig machen.
interface Props {
  id: string;
  onstart: (w: Workout) => void;
}
let { id, onstart }: Props = $props();

let doc = $state.raw<StoredWorkout | undefined>();
let past = $state.raw<StoredWorkout[]>([]);
let future = $state.raw<StoredWorkout[]>([]);
let error = $state('');
let showProblems = $state(false);
type Open =
  { kind: 'module'; id: string } | { kind: 'entry'; module: string; id: string } | { kind: 'pick'; module: string } | { kind: 'balance' };
let open = $state<Open | undefined>();

// Einmal laden, sobald die Workouts da sind; danach gilt der Stand hier (die Datenbank folgt).
$effect(() => {
  if (!doc && workouts.status === 'ready') doc = workouts.get(id);
});

const byId = $derived(new Map(library.exercises.map((e) => [e.id, e])));
const place = $derived(equipment.active);
const total = $derived(doc ? workoutSec(doc, byId) : 0);
const totals = $derived(doc ? balance(doc, byId) : []);
const missing = $derived(doc ? problems(doc) : []);

let timer: ReturnType<typeof setTimeout> | undefined;
function persist(w: StoredWorkout) {
  clearTimeout(timer);
  timer = setTimeout(() => {
    workouts.save(w).catch((e: unknown) => {
      error = `${EX.saveError} ${String(e)}`;
    });
  }, 300);
}
onDestroy(() => {
  clearTimeout(timer);
  if (doc) workouts.save(doc).catch((e: unknown) => console.error('Workout ließ sich nicht sichern:', e));
});

function change(next: StoredWorkout) {
  if (!doc) return;
  past = [...past.slice(-49), doc];
  future = [];
  doc = { ...next, updatedAt: Date.now() };
  persist(doc);
}

function undo() {
  const prev = past.at(-1);
  if (!prev || !doc) return;
  future = [doc, ...future];
  past = past.slice(0, -1);
  doc = prev;
  persist(prev);
}

function redo() {
  const [next, ...rest] = future;
  if (!next || !doc) return;
  past = [...past, doc];
  future = rest;
  doc = next;
  persist(next);
}

const setModule = (m: Module) => doc && change(mapModule(doc, m.id, () => m));
const setEntry = (moduleId: string, e: Entry) => doc && change(mapEntry(doc, moduleId, e.id, () => e));

function moveModule(i: number, by: -1 | 1) {
  if (doc) change({ ...doc, modules: move(doc.modules, i, by) });
}

function removeModule(mid: string) {
  if (!doc) return;
  open = undefined;
  change({ ...doc, modules: doc.modules.filter((m) => m.id !== mid) });
}

function addModule() {
  if (!doc) return;
  const m = newModule(newId());
  change({ ...doc, modules: [...doc.modules, m] });
  open = { kind: 'module', id: m.id };
}

function addEntry(mid: string, ex: Exercise) {
  if (!doc) return;
  change(
    mapModule(doc, mid, (m) => ({
      ...m,
      entries: [...m.entries, entryFrom(ex, newId(), m, place, ex.equipment ? exerciseEquipLabel(ex) : undefined)],
    })),
  );
  open = undefined;
}

function entryOp(mid: string, eid: string, op: 'up' | 'down' | 'dup' | 'remove') {
  if (!doc) return;
  change(
    mapModule(doc, mid, (m) => {
      const i = m.entries.findIndex((e) => e.id === eid);
      if (op === 'up' || op === 'down') return { ...m, entries: move(m.entries, i, op === 'up' ? -1 : 1) };
      if (op === 'remove') return { ...m, entries: m.entries.filter((e) => e.id !== eid) };
      const copy = { ...(m.entries[i] as Entry), id: newId() };
      return { ...m, entries: [...m.entries.slice(0, i + 1), copy, ...m.entries.slice(i + 1)] };
    }),
  );
  if (op === 'remove') open = undefined;
}

async function save() {
  if (!doc) return;
  clearTimeout(timer);
  try {
    doc = { ...doc, status: 'saved', updatedAt: Date.now() };
    await workouts.save(doc);
    router.back({ tab: 'bibliothek', view: 'workouts' });
  } catch (e) {
    error = `${EX.saveError} ${String(e)}`;
  }
}

async function start() {
  if (!doc) return;
  if (missing.length) {
    showProblems = true;
    return;
  }
  // Erst sichern, damit das Briefing den aktuellen Stand liest.
  clearTimeout(timer);
  try {
    await workouts.save(doc);
    onstart(doc);
  } catch (e) {
    error = `${EX.saveError} ${String(e)}`;
  }
}

const openModule = $derived.by(() => {
  if (!open || open.kind === 'balance' || !doc) return undefined;
  const mid = open.kind === 'module' ? open.id : open.module;
  return doc.modules.find((m) => m.id === mid);
});
const openEntry = $derived.by(() => {
  if (open?.kind !== 'entry') return undefined;
  const eid = open.id;
  return openModule?.entries.find((e) => e.id === eid);
});
const moduleIndex = $derived(openModule && doc ? doc.modules.indexOf(openModule) : -1);

/** Textfelder wachsen mit ihrem Inhalt (auch beim Rückgängig); `read` nennt den Wert, dem sie folgen. */
const grow = (read: () => unknown) => (el: HTMLTextAreaElement) => {
  $effect(() => {
    read();
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  });
};

function chips(e: Entry, m: Module): string[] {
  const out = [entryDoseLabel(e, m)];
  const load = e.load && kgLabel(e.load);
  if (load) out.push(load);
  if (e.load?.range) out.push(e.load.range);
  return out;
}

/** Groß im Modulkopf das Format; Cap und Runden stehen rechts (Entwurf S-Editor). */
const headLabel = (m: Module) => (m.format.kind === 'forTime' ? FORMAT_KIND_LABEL.forTime : formatLabel(m.format));

function moduleMeta(m: Module, i: number): string {
  const f = m.format;
  if (!doc) return '';
  const s = moduleSecAt(doc, i, byId);
  if (f.kind !== 'forTime') return s === undefined ? '' : minutes(s);
  const rounds = m.schema?.length || f.rounds;
  return [
    f.capSec ? `Cap ${formatClock(f.capSec * 1000, false)}` : '',
    `${rounds} ${rounds === 1 ? 'Runde' : 'Runden'}`,
    s === undefined ? '' : `≈ ${minutes(s)}`,
  ]
    .filter(Boolean)
    .join(' · ');
}
</script>

<main class="page with-actionbar">
  <header class="bar">
    <button class="icon" aria-label={EX.back} onclick={() => router.back({ tab: 'bibliothek', view: 'workouts' })}>
      <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"
        ><path d="m15 5-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" /></svg
      >
    </button>
    <span class="bartitle">{ED.title}</span>
    <span class="tools">
      <button class="icon" aria-label={ED.undo} disabled={!past.length} onclick={undo}>
        <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 7 4 12l5 5M4 12h10a6 6 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" transform="translate(0 -3)" /></svg>
      </button>
      <button class="icon" aria-label={ED.redo} disabled={!future.length} onclick={redo}>
        <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="m15 7 5 5-5 5M20 12H10a6 6 0 0 0 0 12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" transform="translate(0 -3)" /></svg>
      </button>
      <button class="link" onclick={save} disabled={!doc}>{ED.save}</button>
    </span>
  </header>

  {#if !doc}
    <p class="card note">{workouts.status === 'ready' ? ED.notFound : '…'}</p>
  {:else}
    <!-- Lange Namen brechen um wie im Entwurf; die Höhe wächst mit dem Text. -->
    <textarea
      class="name"
      rows="1"
      aria-label={ED.name}
      placeholder={ED.namePlaceholder}
      maxlength="80"
      value={doc.name}
      {@attach grow(() => doc?.name)}
      oninput={(e) => doc && change({ ...doc, name: e.currentTarget.value.replace(/\n/g, ' ') })}
      onkeydown={(e) => e.key === 'Enter' && e.preventDefault()}
    ></textarea>
    <p class="meta">
      <button class="placechip" onclick={() => router.go({ tab: 'profil', view: 'orte' })}>{place?.name ?? ED.noPlace}</button>
      <span>{ED.modules(doc.modules.length)} · {doc.status === 'saved' ? ED.saved : ED.draftSaved}</span>
    </p>
    <button class="stats" aria-label={ED.balanceOpen} onclick={() => (open = { kind: 'balance' })}>
      <span class="time">{ED.estimate(total)}</span>
      {#each totals.slice(0, 4) as t (t.family)}<span>{FAMILY_LABEL[t.family]} {num(t.total)}</span>{/each}
    </button>

    {#if showProblems && missing.length}
      <div class="warn" role="alert">
        <b>{ED.problemsTitle}</b>
        <ul>{#each missing as p, i (i)}<li>{ED.problem[p.kind]}</li>{/each}</ul>
      </div>
    {/if}

    {#each doc.modules as m, i (m.id)}
      {#if i > 0 && doc.modules[i - 1]?.transition.kind !== 'direct'}
        {@const t = doc.modules[i - 1]?.transition}
        {#if t && t.kind !== 'direct'}<p class="transition">{BR.afterwards(t)}</p>{/if}
      {/if}
      <section class="card module" class:bad={showProblems && missing.some((p) => 'moduleId' in p && p.moduleId === m.id)}>
        <button class="mhead" onclick={() => (open = { kind: 'module', id: m.id })}>
          <span class="mtext">
            <small>{m.role}{m.title && m.title !== shortTitle(m.format) ? ` · ${m.title}` : ''}</small>
            <b>{headLabel(m)}</b>
          </span>
          <span class="mmeta">{moduleMeta(m, i)}</span>
        </button>
        {#if m.schema?.length}<p class="schema"><span>{ED.schema}</span><b>{m.schema.join('-')}</b></p>{/if}
        {#if m.format.kind !== 'rest'}
          {#each m.entries as e (e.id)}
            <button class="entry" onclick={() => (open = { kind: 'entry', module: m.id, id: e.id })}>
              <span class="ename">{e.name}{#if e.equipment}<small>{` · ${e.equipment}`}</small>{/if}</span>
              <span class="echips">{#each chips(e, m) as c, ci (ci)}<span class="echip">{c}</span>{/each}</span>
            </button>
          {:else}
            <p class="empty">{ED.empty}</p>
          {/each}
          <button class="add" onclick={() => (open = { kind: 'pick', module: m.id })}>
            <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" /></svg>
            {ED.addEntry}
          </button>
        {/if}
      </section>
    {/each}
    <label class="card notecard">
      <span>{ED.note}</span>
      <textarea
        rows="2"
        maxlength="1000"
        placeholder={ED.notePlaceholder}
        value={doc.description ?? ''}
        {@attach grow(() => doc?.description)}
        oninput={(e) => {
          if (!doc) return;
          const { description: _, ...rest } = doc;
          const text = e.currentTarget.value;
          change(text.trim() ? { ...rest, description: text } : rest);
        }}
      ></textarea>
    </label>
    {#if error}<p class="error" role="alert">{error}</p>{/if}

    <div class="actionbar">
      <button class="pill outline" onclick={addModule}>
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" /></svg>
        {ED.addModule}
      </button>
      <button class="pill solid" onclick={start}>
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor" /></svg>
        {ED.start}
      </button>
    </div>
  {/if}
</main>

{#if doc && open?.kind === 'module' && openModule}
  <ModuleSheet
    module={openModule}
    canShareCap={canShareCap(doc, moduleIndex)}
    isFirst={moduleIndex === 0}
    isLast={moduleIndex === doc.modules.length - 1}
    onchange={setModule}
    onmove={(by) => moveModule(moduleIndex, by)}
    onremove={() => openModule && removeModule(openModule.id)}
    onclose={() => (open = undefined)}
  />
{:else if open?.kind === 'entry' && openModule && openEntry}
  {@const mid = openModule.id}
  {@const eid = openEntry.id}
  {@const idx = openModule.entries.indexOf(openEntry)}
  <EntrySheet
    entry={openEntry}
    module={openModule}
    exercise={openEntry.exerciseId ? byId.get(openEntry.exerciseId) : undefined}
    location={place}
    isFirst={idx === 0}
    isLast={idx === openModule.entries.length - 1}
    onchange={(e) => setEntry(mid, e)}
    onmove={(by) => entryOp(mid, eid, by < 0 ? 'up' : 'down')}
    onduplicate={() => entryOp(mid, eid, 'dup')}
    onremove={() => entryOp(mid, eid, 'remove')}
    onclose={() => (open = undefined)}
  />
{:else if doc && open?.kind === 'balance'}
  {@const list = needs(doc)}
  <Sheet title={ED.balance} onclose={() => (open = undefined)}>
    <p class="sheethint">{ED.balanceHint}</p>
    <BalanceList {totals} />
    {#if list.length}
      <h3 class="sheetsub">{BR.ready}</h3>
      <ReadyList needs={list} workout={doc} />
    {/if}
  </Sheet>
{:else if open?.kind === 'pick' && openModule}
  {@const mid = openModule.id}
  <Sheet title={ED.pickTitle} onclose={() => (open = undefined)}>
    <ExerciseList exercises={library.exercises} onpick={(ex) => addEntry(mid, ex)} />
  </Sheet>
{/if}

<style>
  .bar {
    display: grid;
    grid-template-columns: 48px 1fr auto;
    align-items: center;
    min-height: 48px;
    margin: -12px -8px 0;
  }
  .bartitle {
    font-size: 16px;
    font-weight: 750;
    text-align: center;
  }
  /* Bei schmalen Handys trägt die Zeile nicht alles; der Titel ist dort entbehrlich (P-12). */
  @media (max-width: 379px) {
    .bartitle {
      visibility: hidden;
    }
  }
  .tools {
    display: flex;
    align-items: center;
  }
  .icon {
    width: 48px;
    height: 48px;
    padding: 0;
    display: grid;
    place-items: center;
    border-radius: 50%;
  }
  .icon:disabled,
  .link:disabled {
    opacity: 0.35;
  }
  .link {
    min-height: 48px;
    padding: 0 8px;
    font-size: 16px;
    font-weight: 750;
    color: var(--acc-ink);
  }
  .name {
    resize: none;
    overflow: hidden;
    font: inherit;
    font-size: 30px;
    font-weight: 800;
    line-height: 1.1;
    color: var(--ink);
    background: none;
    border: 0;
    border-bottom: 2px solid transparent;
    padding: 4px 0;
    min-width: 0;
  }
  .name:focus {
    outline: 0;
    border-bottom-color: var(--acc-ink);
  }
  .name::placeholder {
    color: var(--ink2);
  }
  .meta {
    display: flex;
    align-items: center;
    gap: 8px;
    margin: -4px 0 0;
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
  .stats {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    padding: 0;
    text-align: left;
  }
  .stats span {
    min-height: 32px;
    display: flex;
    align-items: center;
    padding: 0 12px;
    border-radius: 999px;
    background: var(--chip);
    font-size: 13px;
    font-weight: 700;
  }
  .stats .time {
    background: var(--acc);
    color: var(--on-acc);
  }
  .module {
    display: flex;
    flex-direction: column;
    padding-top: 8px;
    padding-bottom: 8px;
  }
  .module.bad {
    outline: 2px solid var(--warn-fg);
  }
  .mhead {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    min-height: 56px;
    padding: 0;
    text-align: left;
  }
  .mtext {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }
  .mtext small {
    font-size: 13px;
    font-weight: 650;
    color: var(--ink2);
  }
  .mtext b {
    font-size: 18px;
    font-weight: 800;
  }
  .mmeta {
    font-size: 13px;
    color: var(--ink2);
    text-align: right;
  }
  .schema {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin: 0 0 8px;
    padding: 10px 14px;
    border-radius: 14px;
    background: var(--chip);
    font-size: 13px;
    color: var(--ink2);
  }
  .schema b {
    font-size: 18px;
    font-weight: 800;
    color: var(--ink);
  }
  .entry {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 6px;
    min-height: 64px;
    padding: 10px 0;
    border-top: 1px solid var(--line);
    text-align: left;
  }
  .ename {
    font-size: 16px;
    font-weight: 750;
  }
  .ename small {
    font-size: 13px;
    font-weight: 500;
    color: var(--ink2);
  }
  .echips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .echip {
    padding: 4px 10px;
    border-radius: 999px;
    background: var(--chip);
    font-size: 13px;
    font-weight: 650;
  }
  .empty {
    margin: 0;
    padding: 8px 0;
    border-top: 1px solid var(--line);
    font-size: 13px;
    color: var(--ink2);
  }
  .add {
    align-self: flex-start;
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 48px;
    padding: 0;
    font-size: 16px;
    font-weight: 750;
    color: var(--acc-ink);
  }
  .transition {
    margin: -4px 0;
    text-align: center;
    font-size: 13px;
    font-weight: 650;
    color: var(--ink2);
  }
  .warn {
    padding: 12px 14px;
    border-radius: 16px;
    background: var(--warn-bg);
    color: var(--warn-fg);
    font-size: 14px;
  }
  .warn ul {
    margin: 6px 0 0;
    padding-left: 18px;
  }
  .note {
    margin: 0;
    font-size: 14px;
    color: var(--ink2);
  }
  .notecard {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .notecard span {
    font-size: 13px;
    font-weight: 700;
    color: var(--ink2);
  }
  .notecard textarea {
    resize: none;
    overflow: hidden;
    font: inherit;
    font-size: 16px;
    line-height: 1.45;
    color: var(--ink);
    background: none;
    border: 0;
    padding: 0;
  }
  .notecard textarea:focus {
    outline: 0;
  }
  .notecard:focus-within {
    outline: 2px solid var(--acc-ink);
  }
  .notecard textarea::placeholder {
    color: var(--ink2);
  }
  .sheethint {
    margin: 0;
    font-size: 13px;
    color: var(--ink2);
  }
  .sheetsub {
    margin: 8px 0 0;
    font-size: 16px;
    font-weight: 800;
  }
  .error {
    margin: 0;
    color: var(--err);
    font-size: 14px;
  }
</style>
