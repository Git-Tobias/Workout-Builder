<script lang="ts">
import { onDestroy, tick } from 'svelte';
import { newId } from '../../adapters/ids';
import { type Exercise, isEndurance } from '../../core/library/exercise';
import { entryPace, secondsFor } from '../../core/rules/pace';
import { roundModule, roundRest } from '../../core/timer/dose';
import { formatClock } from '../../core/timer/format';
import type { Entry, Module, Workout } from '../../core/timer/model';
import { balance, moduleSecAt, needs, plannedSets, workoutSec } from '../../core/workout/balance';
import {
  acceptsEntries,
  atPlace,
  canShareCap,
  copyModule,
  entryFrom,
  gapsOf,
  hasRoom,
  insertEntry,
  isEasy,
  loadsOver,
  MAX_MODULES,
  mapEntry,
  mapModule,
  move,
  moveEntry,
  newModule,
  onlyEasy,
  type Problem,
  problems,
  type Slot,
  withFollowedRanges,
  withInsertLast,
  withLibrary,
} from '../../core/workout/edit';
import { type PlannedWorkout, sameWorkout, takeOver } from '../../core/workout/plan';
import { insertModule } from '../../core/workout/saved-module';
import type { StoredWorkout } from '../../core/workout/schema';
import {
  BR,
  capLabel,
  ED,
  EX,
  editorTitle,
  entryDoseLabel,
  equipLabelAt,
  failure,
  formatLabel,
  gapLines,
  gearParts,
  goalLabel,
  INSERT,
  loadLabel,
  MOD,
  ownTitle,
  PACE,
  placeSummary,
  shortSchema,
  shortTotal,
  sideAmount,
} from '../../i18n/de';
import { copyWorkout } from '../adjust';
import { CATALOG_WORKOUTS } from '../catalog';
import ExerciseList from '../ExerciseList.svelte';
import { equipment } from '../equipment.svelte';
import EstimateHelp from '../help/EstimateHelp.svelte';
import { library } from '../library.svelte';
import { notice } from '../notice.svelte';
import { plans } from '../plans.svelte';
import { router, shows } from '../router.svelte';
import { savedModules } from '../saved-modules.svelte';
import { Saving } from '../saving.svelte';
import BarTitle from '../ui/BarTitle.svelte';
import ChoiceSheet from '../ui/ChoiceSheet.svelte';
import ConfirmSheet from '../ui/ConfirmSheet.svelte';
import { holding } from '../ui/hold';
import Icon from '../ui/Icon.svelte';
import LoadText from '../ui/LoadText.svelte';
import Parts from '../ui/Parts.svelte';
import Sheet from '../ui/Sheet.svelte';
import { gone, stuck } from '../ui/stuck';
import { undo as undoBar } from '../undo.svelte';
import { wide } from '../wide.svelte';
import { workouts } from '../workouts.svelte';
import AddModuleSheet from './AddModuleSheet.svelte';
import BalanceList from './BalanceList.svelte';
import { ENTRY_DRAG, EXERCISE_DRAG } from './drag';
import EntrySheet from './EntrySheet.svelte';
import ModuleSheet from './ModuleSheet.svelte';
import ReadyList from './ReadyList.svelte';
import TextSheet from './TextSheet.svelte';
import TransitionSheet from './TransitionSheet.svelte';
import WeekFit from './WeekFit.svelte';

// Workout bauen (Doku 15, Entwurf S-Editor): Module von oben nach unten, Übungen darin, Bilanz oben.
// Jede Änderung landet sofort als Entwurf in der Datenbank (Autosave) und lässt sich rückgängig machen.
interface Props {
  id: string;
  /** `id` ist ein Plan: geändert wird nur seine Kopie für den Tag (E-183). */
  planned?: boolean;
  onstart: (w: Workout) => void;
}
let { id, planned = false, onstart }: Props = $props();

let doc = $state.raw<StoredWorkout | undefined>();
let past = $state.raw<StoredWorkout[]>([]);
let future = $state.raw<StoredWorkout[]>([]);
const saving = new Saving();
let showProblems = $state(router.hint === 'rejected');
/** Eben aus einem Beispiel kopiert und noch nicht angefasst: Zurück räumt die Kopie wieder weg (P-20). */
let untouchedCopy = router.hint === 'copy';
type Open =
  | { kind: 'module'; id: string }
  | { kind: 'transition'; id: string }
  | { kind: 'entry'; module: string; id: string }
  /** `added`: seit dem Öffnen eingefügte Übungen, der Reihe nach (E-186). */
  | { kind: 'pick'; module: string; added: readonly string[] }
  | { kind: 'balance' }
  | { kind: 'text' }
  | { kind: 'add' };
let open = $state<Open | undefined>();
/** Modul, in das Klick oder Enter in der Bibliothek einfügt (PC); zuletzt berührt, sonst das letzte mit Übungen. */
let active = $state<string | undefined>();
/** Wo eine gezogene Übung landen würde (Doku 15 „Klare Drop-Ziele“). */
let drop = $state<Slot | undefined>();

// Einmal laden, sobald die Workouts da sind; danach gilt der Stand hier (die Datenbank folgt).
$effect(() => {
  if (doc || !loaded) return;
  const w = planned ? fromPlan(plan) : workouts.get(id);
  doc = w && current(w);
});
/** Übungen verknüpft (Pläne von Beispielen kennen nur Namen, B-047), mit dem Stand von heute aus Steckbrief, Ort und Profil (E-189). */
const current = <W extends Workout>(w: W): W =>
  withLibrary(w, library.exercises, equipment.location(w.place), equipLabelAt, equipment.bodyweight?.kg);
function fromPlan(p: PlannedWorkout | undefined): StoredWorkout | undefined {
  return p && { ...p.workout, status: 'saved', updatedAt: p.createdAt, v: 1 };
}
const plan = $derived(planned ? plans.get(id) : undefined);
const loaded = $derived((planned ? plans : workouts).status === 'ready' && library.status !== 'loading' && equipment.status !== 'loading');
/** Seite davor, wenn die App keine kennt. */
const home = $derived(planned ? ({ tab: 'start', view: 'briefing', id } as const) : ({ tab: 'bibliothek', view: 'workouts' } as const));
const store = (w: StoredWorkout) => (planned ? plans.adapt(id, w) : workouts.save(w));

const ownOriginal = $derived(plan && workouts.get(plan.workout.id));
const original = $derived(ownOriginal ?? (plan && CATALOG_WORKOUTS.find((w) => w.id === plan.workout.id)));
const differs = $derived(!!doc && !!original && !sameWorkout(doc, current(original)));
const saveState = $derived.by(() => {
  if (planned) return original ? (differs ? ED.planDiffers : ED.planSame) : '';
  return doc?.status === 'saved' ? ED.saved : ED.draftSaved;
});

const byId = $derived(library.byId);
const place = $derived(equipment.location(doc?.place));
const gaps = $derived(doc && place ? gapLines(gapsOf(doc, byId, place), place) : []);
const placeChoices = $derived([
  { id: '', name: ED.placeNone, sub: ED.placeNoneSub },
  ...equipment.data.locations.map((l) => ({ id: l.id, name: l.name, sub: placeSummary(l) })),
]);
let placing = $state(false);
/** Ort des Workouts wählen (E-154): Lasten runden auf die Gewichte dort, gespeichert im Workout. */
function choosePlace(id: string) {
  if (doc) change(atPlace(doc, byId, equipment.location(id || undefined), equipLabelAt, equipment.bodyweight?.kg));
  placing = false;
}
const total = $derived(doc ? workoutSec(doc, byId) : 0);
const totals = $derived(doc ? balance(doc, byId) : []);
const sets = $derived(doc ? plannedSets(doc, byId) : undefined);
const missing = $derived(doc ? problems(doc) : []);
const ready = $derived(doc ? needs(doc, byId, (e) => gearParts(e, byId.get(e.exerciseId ?? ''), place)) : []);
const target = $derived.by(() => {
  const list = doc?.modules.filter(acceptsEntries) ?? [];
  return list.find((m) => m.id === active) ?? list.at(-1);
});

let timer: ReturnType<typeof setTimeout> | undefined;
function persist(w: StoredWorkout) {
  clearTimeout(timer);
  timer = setTimeout(() => saving.run(() => store(w)), 300);
}
/** Ein Entwurf ohne Name und ohne Übungen: Beim Verlassen verschwindet er (B-031), und zu kopieren gibt es nichts. */
const isBlank = (w: StoredWorkout) => w.status === 'draft' && !w.name.trim() && w.modules.every((m) => m.entries.length === 0);
// Beim Verlassen sichern, was mehr ist als ein leerer Entwurf.
// Fehler überleben die Seite als Meldung oben (P-19).
onDestroy(() => {
  clearTimeout(timer);
  if (!doc || deleted) return;
  const touched = past.length > 0 || future.length > 0;
  const drop = (!planned && isBlank(doc)) || (untouchedCopy && !touched);
  // Nur ansehen legt nichts fest, auch kein Arbeitsgewicht (E-188).
  if (!drop && !touched) return;
  (drop ? workouts.remove(doc.id) : store(doc)).catch((e: unknown) => notice.report(EX.saveError, e));
});

let asking = $state(false);
/** Gelöscht: beim Verlassen nichts mehr sichern (sonst stünde es wieder da). */
let deleted = false;
async function removeWorkout() {
  clearTimeout(timer);
  const ok = await saving.once(async () => {
    await workouts.remove(id);
    deleted = true;
    // Zurück auf die Seite davor, die nicht dieses Workout zeigt (P-13).
    router.back(home, shows(id));
  });
  if (!ok) asking = false;
}

/** Die Kopie steht an Stelle des Originals: Zurück führt vor dessen Editor (E-252). */
async function copy() {
  const w = doc;
  if (w) await saving.once(async () => router.replace(await copyWorkout(w)));
}

/** Ins Original kommt nur, was sich auch starten lässt. */
function askTakeOver() {
  saving.error = '';
  if (missing.length) showProblems = true;
  else asking = true;
}

async function takeOriginal() {
  if (!doc || !ownOriginal) return;
  const next = takeOver(ownOriginal, doc, Date.now());
  if (await saving.once(() => workouts.save(next))) asking = false;
}

/** Zusammengehörige Eingaben (ein Wort tippen, + + +) sind ein Schritt für Rückgängig (B-114). */
const SAME_STEP_MS = 1000;
let lastStep: { key: string | undefined; at: number; held: number | undefined } | undefined;

/**
 * Bereiche (E-323), Lasten „Nach RPE“ (E-211) und Gewichte je Runde (E-262) folgen Wdh, Schema, Timer und Ziel, egal wo man sie
 * ändert.
 */
function settled(before: StoredWorkout, changed: StoredWorkout): StoredWorkout {
  // Der Einschub steht am Ende, egal wohin eine Übung kam oder welcher Timer gilt (E-264).
  const ordered = { ...changed, modules: changed.modules.map(withInsertLast) };
  const w = withFollowedRanges(before, ordered, byId, equipment.location(ordered.place), equipLabelAt, equipment.bodyweight?.kg);
  return w.modules.some((m) => m.entries.some((e) => e.load?.byRpe || e.ramp))
    ? atPlace(w, byId, equipment.location(w.place), equipLabelAt, equipment.bodyweight?.kg)
    : w;
}

function change(changed: StoredWorkout, key?: string) {
  if (!doc) return;
  const next = settled(doc, changed);
  if (sameWorkout(doc, next)) return;
  const at = Date.now();
  // Einmal Gedrückthalten ist ein Schritt, auch wenn das erste Mal mehr als die Zahl ändert (E-340).
  const held = holding();
  const going = held !== undefined && lastStep?.held === held;
  const typing = key !== undefined && lastStep?.key === key && at - lastStep.at < SAME_STEP_MS;
  const same = (going || typing) && past.length > 0;
  lastStep = { key, at, held };
  if (!same) past = [...past.slice(-49), doc];
  future = [];
  doc = { ...next, updatedAt: Date.now() };
  persist(doc);
}

function undo() {
  const prev = past.at(-1);
  if (!prev || !doc) return;
  lastStep = undefined;
  future = [doc, ...future];
  past = past.slice(0, -1);
  doc = prev;
  persist(prev);
}

function redo() {
  const [next, ...rest] = future;
  if (!next || !doc) return;
  lastStep = undefined;
  past = [...past, doc];
  future = rest;
  doc = next;
  persist(next);
}

/** Gleich bis auf Zahlen und getippten Text: zählt beim schnellen Ändern als derselbe Schritt, eine Auswahl nie. */
const shape = (x: Module | Entry) =>
  JSON.stringify(x, (k, v) => (k === 'note' || k === 'steps' ? undefined : typeof v === 'number' || k === 'title' ? 0 : v));

function setModule(m: Module) {
  const before = doc?.modules.find((x) => x.id === m.id);
  if (!doc || !before) return;
  const next = mapModule(doc, m.id, () => m);
  change(next, shape(before) === shape(m) ? m.id : undefined);
}

function setEntry(moduleId: string, e: Entry) {
  const before = doc?.modules.find((x) => x.id === moduleId)?.entries.find((x) => x.id === e.id);
  if (!doc || !before) return;
  const next = mapEntry(doc, moduleId, e.id, () => e);
  change(next, shape(before) === shape(e) ? e.id : undefined);
}

function moveModule(i: number, by: -1 | 1) {
  if (doc) change({ ...doc, modules: move(doc.modules, i, by) });
}

function removeModule(mid: string) {
  if (!doc) return;
  open = undefined;
  change({ ...doc, modules: doc.modules.filter((m) => m.id !== mid) });
}

function duplicateModule(i: number) {
  const m = doc?.modules[i];
  if (!doc || !m) return;
  const next = copyModule(doc, m.id, newId);
  change(next);
  const copy = next.modules[i + 1];
  if (copy) open = { kind: 'module', id: copy.id };
}

const full = $derived(!!doc && doc.modules.length >= MAX_MODULES);

function addModule() {
  if (!doc || full) return;
  const m = newModule(newId());
  change({ ...doc, modules: [...doc.modules, m] });
  open = { kind: 'module', id: m.id };
}

/** Ohne gespeicherte Module gibt es nichts auszuwählen (E-285). */
function askModule() {
  if (savedModules.list.length) open = { kind: 'add' };
  else addModule();
}

let inserted: { id: string; doc: StoredWorkout } | undefined;
/** Kopie eines gespeicherten Moduls, mit den Lasten von heute an diesem Ort. */
function insertSaved(m: Module) {
  if (!doc || full) return;
  const { workout, id: copyId } = insertModule(doc, m, newId);
  change(current(workout));
  inserted = { id: copyId, doc };
  open = undefined;
  active = copyId;
  undoBar.offer(MOD.inserted(m.title), takeOut);
  tick().then(() => document.querySelector(`[data-module="${copyId}"]`)?.scrollIntoView({ block: 'center' }));
}

/** Nimmt nur das eingesetzte Modul heraus; was danach geändert wurde, bleibt. */
async function takeOut() {
  if (!inserted) return;
  if (doc === inserted.doc) undo();
  else removeModule(inserted.id);
}
onDestroy(() => undoBar.withdraw(takeOut));

/** Übung an eine Stelle setzen; ohne Stelle ans Ende des aktiven Moduls (gibt es keins, ein neues). */
function placeExercise(ex: Exercise, slot?: Slot) {
  if (!doc) return;
  let w = doc;
  let at = slot ?? (target && { moduleId: target.id, index: target.entries.length });
  if (!at) {
    const m = newModule(newId());
    w = { ...w, modules: [...w.modules, m] };
    at = { moduleId: m.id, index: 0 };
  }
  const mid = at.moduleId;
  const m = w.modules.find((x) => x.id === mid);
  if (!m) return;
  change(
    insertEntry(
      w,
      entryFrom(ex, newId(), m, place, (load) => equipLabelAt(ex, place, load), equipment.bodyweight?.kg),
      at,
    ),
  );
  active = mid;
}

function addEntry(mid: string, ex: Exercise) {
  const m = doc?.modules.find((x) => x.id === mid);
  if (!m || open?.kind !== 'pick') return;
  placeExercise(ex, { moduleId: mid, index: m.entries.length });
  const now = doc?.modules.find((x) => x.id === mid);
  open = now && hasRoom(now) ? { ...open, added: [...open.added, ex.name] } : undefined;
}

/** Nimmt die zuletzt hier eingefügte Übung zurück; die Auswahl bleibt offen. */
function undoAdded() {
  if (open?.kind !== 'pick' || !open.added.length) return;
  undo();
  open = { ...open, added: open.added.slice(0, -1) };
}

/** Stellen je Übung im Modul, für die Nummern in der Auswahl. */
function placesIn(m: Module): Map<string, number[]> {
  const out = new Map<string, number[]>();
  m.entries.forEach((e, i) => {
    if (e.exerciseId) out.set(e.exerciseId, [...(out.get(e.exerciseId) ?? []), i + 1]);
  });
  return out;
}

// —— Ziehen am PC (Doku 15): Übungen aus der Bibliothek und Einträge, auch zwischen Modulen ——

function dragEntry(ev: DragEvent, mid: string, eid: string) {
  ev.dataTransfer?.setData(ENTRY_DRAG, `${mid}/${eid}`);
  if (ev.dataTransfer) ev.dataTransfer.effectAllowed = 'move';
}

function dragOver(ev: DragEvent, m: Module, index: number) {
  ev.stopPropagation();
  const types = ev.dataTransfer?.types ?? [];
  if (!acceptsEntries(m) || !(types.includes(EXERCISE_DRAG) || types.includes(ENTRY_DRAG))) {
    drop = undefined;
    return;
  }
  ev.preventDefault();
  if (drop?.moduleId !== m.id || drop.index !== index) drop = { moduleId: m.id, index };
}

/** Obere Hälfte einer Zeile = davor, untere = danach. */
function dragOverEntry(ev: DragEvent, m: Module, i: number) {
  const r = (ev.currentTarget as HTMLElement).getBoundingClientRect();
  dragOver(ev, m, ev.clientY < r.top + r.height / 2 ? i : i + 1);
}

function dropHere(ev: DragEvent) {
  ev.preventDefault();
  ev.stopPropagation();
  const slot = drop;
  drop = undefined;
  if (!slot || !doc) return;
  const exId = ev.dataTransfer?.getData(EXERCISE_DRAG);
  const [mid, eid] = (ev.dataTransfer?.getData(ENTRY_DRAG) ?? '').split('/');
  const ex = exId ? byId.get(exId) : undefined;
  if (ex) placeExercise(ex, slot);
  else if (mid && eid) {
    const next = moveEntry(doc, mid, eid, slot);
    if (next !== doc) change(next);
    active = slot.moduleId;
  }
}

// —— Tastatur (Doku 15 „Tastatur am PC“) ——

/** Nächstes Modul davor bzw. danach, das Übungen annimmt. */
function neighbour(mi: number, by: -1 | 1): Module | undefined {
  const list = doc?.modules ?? [];
  for (let i = mi + by; i >= 0 && i < list.length; i += by) {
    const m = list[i];
    if (m && acceptsEntries(m)) return m;
  }
  return undefined;
}

/** Alt+↑/↓: eine Stelle weiter, am Rand ins Nachbarmodul. Der Fokus bleibt auf dem Eintrag. */
function nudge(mid: string, eid: string, by: -1 | 1) {
  if (!doc) return;
  const mi = doc.modules.findIndex((m) => m.id === mid);
  const m = doc.modules[mi];
  const i = m?.entries.findIndex((e) => e.id === eid) ?? -1;
  // Der Einschub steht immer am Ende (E-264).
  if (!m || i < 0 || m.entries[i]?.insert) return;
  const last = roundModule(m).entries.length - 1;
  let slot: Slot | undefined;
  if (by < 0) {
    const prev = i === 0 ? neighbour(mi, -1) : undefined;
    slot = i > 0 ? { moduleId: mid, index: i - 1 } : prev && { moduleId: prev.id, index: prev.entries.length };
  } else {
    const next = i === last ? neighbour(mi, 1) : undefined;
    slot = i < last ? { moduleId: mid, index: i + 2 } : next && { moduleId: next.id, index: 0 };
  }
  if (!slot) return;
  change(moveEntry(doc, mid, eid, slot));
  active = slot.moduleId;
  tick().then(() => document.querySelector<HTMLElement>(`[data-entry="${eid}"]`)?.focus());
}

function entryKey(ev: KeyboardEvent, mid: string, eid: string) {
  if (ev.altKey && (ev.key === 'ArrowUp' || ev.key === 'ArrowDown')) {
    ev.preventDefault();
    nudge(mid, eid, ev.key === 'ArrowUp' ? -1 : 1);
  } else if (ev.key === 'Delete' || ev.key === 'Backspace') {
    ev.preventDefault();
    entryOp(mid, eid, 'remove');
  }
}

/** Strg/Cmd+Z, Strg+Umschalt+Z bzw. Strg+Y; „/“ sucht in der Bibliothek. Nicht beim Tippen und nicht bei offenem Blatt (B-201). */
function pageKey(ev: KeyboardEvent) {
  if ((ev.target as HTMLElement | null)?.closest('input, textarea')) return;
  const mod = ev.ctrlKey || ev.metaKey;
  const key = ev.key.toLowerCase();
  if (mod && (key === 'z' || key === 'y')) {
    // Immer abfangen: Sonst nimmt der Browser selbst das zuletzt Getippte zurück, auch hinter einem Blatt.
    ev.preventDefault();
    if (router.covered) return;
    if (key === 'y' || ev.shiftKey) redo();
    else undo();
  } else if (ev.key === '/' && wide.on && !router.covered) {
    ev.preventDefault();
    document.querySelector<HTMLInputElement>('.lib input[type="search"]')?.focus();
  }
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

/** Speichern geht immer; mit Lücken bleibt es ein Entwurf, damit niemand ihn plant oder startet (Doku 15, B-115). */
async function save() {
  if (!doc) return;
  clearTimeout(timer);
  const w: StoredWorkout = { ...doc, status: missing.length ? 'draft' : 'saved', updatedAt: Date.now() };
  doc = w;
  await saving.once(async () => {
    await store(w);
    untouchedCopy = false;
    // Eine Kopie steht jetzt in der Liste; das Briefing des Originals darunter ist erledigt (B-023).
    router.back(home, (r) => r.tab === 'start' && r.view === 'briefing' && r.id !== id);
  });
}

/** Springt zu dem, was fehlt (Doku 15 „Vollständigkeits-Check“, B-116). */
function fix(p: Problem) {
  if (p.kind === 'noName') document.querySelector<HTMLElement>('textarea.name')?.focus();
  else if (p.kind === 'noModules') addModule();
  else if (p.kind === 'noEntries') open = { kind: 'pick', module: p.moduleId, added: [] };
  else open = { kind: 'module', id: p.moduleId };
}

async function start() {
  if (!doc) return;
  if (missing.length) {
    showProblems = true;
    tick().then(() => document.querySelector('.missing')?.scrollIntoView({ block: 'center' }));
    return;
  }
  // Erst sichern, damit das Briefing den aktuellen Stand liest.
  clearTimeout(timer);
  const w = doc;
  await saving.once(async () => {
    await store(w);
    untouchedCopy = false;
    onstart(planned ? { ...w, id } : w);
  });
}

const openModule = $derived.by(() => {
  if (!open || open.kind === 'balance' || open.kind === 'text' || open.kind === 'add' || !doc) return undefined;
  const mid = 'module' in open ? open.module : open.id;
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

/** Angaben nach Dosis und Last (die Last zeigt LoadText samt Rundung, E-162). */
function details(e: Entry, m: Module): string[] {
  const out: string[] = [];
  if (e.load?.range && new Set(loadsOver(e, m).map((l) => l.range)).size === 1) out.push(e.load.range);
  // Ziel (E-160, E-211) und bei Meter und Cal die geschätzte Zeit aus dem Tempo: „≈ 1:50“.
  const goal = goalLabel(e, m);
  if (goal) out.push(goal);
  if (e.insert) out.push(INSERT.every(e.insert));
  const pace = e.dose.mode === 'fixed' ? entryPace(byId.get(e.exerciseId ?? ''), e) : undefined;
  if (pace && e.dose.mode === 'fixed') out.push(PACE.estimate(formatClock(Math.round(secondsFor(e.dose.value, pace.per10)) * 1000, false)));
  return out;
}

/** Rechts im Modulkopf: geschätzte Dauer, bei For Time auch die Cap. */
function moduleMeta(m: Module, i: number): string {
  if (!doc) return '';
  const f = m.format;
  const s = moduleSecAt(doc, i, byId);
  return [s === undefined ? '' : ED.moduleTime(m, s), f.kind === 'forTime' && f.capSec ? capLabel(f.capSec) : '']
    .filter(Boolean)
    .map(unbroken)
    .join(' · ');
}
/** „Cap 45:00“ bricht nicht mitten um. */
const unbroken = (s: string) => s.replaceAll(' ', '\u00a0');
/** Der Name des Workouts ist aus dem Bild: Dann steht er in der Kopfzeile. */
let passed = $state(false);
</script>

<svelte:window onkeydown={pageKey} ondragend={() => (drop = undefined)} />

<div class={['layout', { wide: wide.on }]}>
  {#if wide.on && doc}
    <aside class="lib" aria-label={ED.library}>
      <div class="colhead"><h2>{ED.library}</h2><span>{ED.searchKey}</span></div>
      <ExerciseList exercises={library.exercises} onpick={(ex) => placeExercise(ex)} draggable />
      <p class="keys">{ED.libHint(target && `${target.role} · ${editorTitle(target)}`)}</p>
    </aside>
  {/if}
<main class={['page center', { 'with-actionbar': !wide.on }]} ondragover={() => (drop = undefined)}>
  <header class="bar topbar" {@attach stuck((page) => (passed = gone(page.querySelector('textarea.name'))))}>
    <button class="icon" aria-label={EX.back} onclick={() => router.back(home)}>
      <Icon name="left" size={24} />
    </button>
    <div class="bartitles">
      <h1 class={['bartitle', { passed }]}>{plan ? ED.planTitle(plan.date) : ED.title}</h1>
      <BarTitle title={doc?.name || ED.untitled} sub={doc ? ED.estimate(total) : undefined} on={passed} />
    </div>
    <span class="tools">
      <button class="icon" aria-label={ED.undo} disabled={!past.length} onclick={undo}>
        <Icon name="undo" size={24} />
      </button>
      <button class="icon" aria-label={ED.redo} disabled={!future.length} onclick={redo}>
        <Icon name="redo" size={24} />
      </button>
      <button class="head-link" onclick={save} disabled={!doc}>{ED.save}</button>
    </span>
  </header>

  {#if !doc}
    <p class="card note">{loaded ? ED.notFound : '…'}</p>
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
      oninput={(e) => doc && change({ ...doc, name: e.currentTarget.value.replace(/\n/g, ' ') }, 'name')}
      onkeydown={(e) => e.key === 'Enter' && e.preventDefault()}
    ></textarea>
    <p class="meta">
      <button class="placechip" aria-haspopup="dialog" onclick={() => (placing = true)}>{place?.name ?? ED.noPlace}</button>
      <span>{[ED.modules(doc.modules.length), saving.error ? '' : saveState].filter(Boolean).join(' · ')}</span>
    </p>
    {#if saving.error}<p class="error" role="alert">{saving.error}</p>{/if}
    {#each gaps as line (line)}<p class="callout" role="note">{line}</p>{/each}
    {#if !wide.on}
      <button class="stats" aria-haspopup="dialog" onclick={() => (open = { kind: 'balance' })}>
        <span class="sr">{ED.balance}</span>
        <b>{ED.estimate(total)}</b>
        <span><Parts text={totals.slice(0, 3).map(shortTotal).join(' · ')} /></span>
        <Icon name="right" />
      </button>
    {/if}

    {#if showProblems && missing.length}
      <div class="error missing" role="alert">
        <b>{ED.problemsTitle}</b>
        <ul>{#each missing as p, i (i)}<li><button class="fix" onclick={() => fix(p)}>{ED.problem[p.kind]}</button></li>{/each}</ul>
      </div>
    {/if}

    {#each doc.modules as m, i (m.id)}
      {const before = $derived(doc.modules[i - 1])}
      {#if before}
        <button
          class="transition"
          aria-haspopup="dialog"
          aria-label="{ED.transition}: {ED.transitionLabel(before.transition)}"
          onclick={() => (open = { kind: 'transition', id: before.id })}
        >
          {ED.transitionLabel(before.transition)}
          <Icon name="down" size={20} />
        </button>
      {/if}
      <section
        class={['card module', { bad: showProblems && missing.some((p) => 'moduleId' in p && p.moduleId === m.id), active: wide.on && target?.id === m.id }]}
        aria-label="{m.role} · {editorTitle(m)}"
        data-module={m.id}
        ondragover={(ev) => dragOver(ev, m, m.entries.length)}
        ondrop={dropHere}
        onfocusin={() => (active = m.id)}
        onpointerdown={() => (active = m.id)}
      >
        <button class="mhead" aria-haspopup="dialog" onclick={() => (open = { kind: 'module', id: m.id })}>
          <span class="mtext">
            <small>{[m.role, ownTitle(m)].filter(Boolean).join(' · ')}</small>
            <b><Parts text={editorTitle(m)} />{#if m.schema?.length}{' '}<span class="schema">{shortSchema(m.schema)}</span>{/if}</b>
          </span>
          <span class="mmeta">{moduleMeta(m, i)}</span>
          <Icon name="right" />
        </button>
        {#if m.format.kind !== 'rest'}
          {#each m.entries as e, ei (e.id)}
            {#if drop?.moduleId === m.id && drop.index === ei}<span class="dropline" aria-hidden="true"></span>{/if}
            <button
              class="entry"
              data-entry={e.id}
              draggable={wide.on}
              ondragstart={(ev) => dragEntry(ev, m.id, e.id)}
              ondragover={(ev) => dragOverEntry(ev, m, ei)}
              onkeydown={(ev) => entryKey(ev, m.id, e.id)}
              onclick={() => (open = { kind: 'entry', module: m.id, id: e.id })}
            >
              <span class="step">{#if e.insert}<Icon name="stopwatch" size={16} />{:else}{ei + 1}{/if}</span>
              <span class="etext">
                <span class="ename">{e.name}{#if e.equipment}<small>{' · '}<span class="part">{e.equipment}</span></small>{/if}</span>
                <span class="edose"
                  ><b>{entryDoseLabel(e, m)}</b>{#if sideAmount(e)}{` · ${sideAmount(e)}`}{/if}{#if loadLabel(e, m)}{' · '}<b><LoadText entry={e} module={m} /></b>{/if}{#each details(e, m) as d, di (di)}{` · ${d}`}{/each}</span
                >
                {#if e.note}<span class="enote">{e.note}</span>{/if}
              </span>
              <Icon name="right" />
            </button>
          {:else}
            <p class="empty">{ED.empty}</p>
          {/each}
          {#if drop?.moduleId === m.id && drop.index === m.entries.length}<span class="dropline" aria-hidden="true"></span>{/if}
          {#if hasRoom(m)}
            <button class="add" onclick={() => (open = { kind: 'pick', module: m.id, added: [] })}>
              <span class="step"><Icon name="plus" size={16} /></span>
              {ED.addEntry}
            </button>
          {/if}
          {#if roundRest(m)}
            <button class="between" aria-haspopup="dialog" onclick={() => (open = { kind: 'module', id: m.id })}>
              {ED.roundRestLabel(roundRest(m))}
              <Icon name="right" />
            </button>
          {/if}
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
          change(text.trim() ? { ...rest, description: text } : rest, 'note');
        }}
      ></textarea>
    </label>
    <div class="more">
      <button onclick={() => (open = { kind: 'text' })}>
        <Icon name="text" />
        {ED.text}
      </button>
      {#if !planned}
        {#if !isBlank(doc)}<button aria-label={ED.copyWorkout} onclick={copy}>{ED.copy}</button>{/if}
        <button class="danger" aria-label={ED.removeWorkout} onclick={() => (asking = true)}>{ED.removeYes}</button>
      {:else if ownOriginal && differs}
        <button onclick={askTakeOver}>{ED.takeOver}</button>
      {/if}
    </div>

    {#if wide.on}
      <button class="pill outline addmod" disabled={full} onclick={askModule}>
        <Icon name="plus" />
        {ED.addModule}
      </button>
    {:else}
      <div class="actionbar">
        <button class="pill outline" disabled={full} onclick={askModule}>
          <Icon name="plus" />
          {ED.addModule}
        </button>
        <button class="pill solid" onclick={start}>
          <Icon name="play" />
          {ED.start}
        </button>
      </div>
    {/if}
  {/if}
</main>
  {#if wide.on && doc}
    <aside class="side" aria-label={ED.balance}>
      <section class="card col">
        <h2>{ED.balance}</h2>
        <p class="stats static">
          <b>{ED.estimate(total)}</b>
          <span>{ED.modules(doc.modules.length)} · {ED.entries(doc.modules.reduce((n, m) => n + m.entries.length, 0))}</span>
        </p>
        <BalanceList {totals} {sets} easy={doc.modules.some(isEasy)} alone={onlyEasy(doc)} />
        {#if !onlyEasy(doc)}<WeekFit workout={doc} {plan} />{/if}
      </section>
      {#if ready.length}
        <section class="card col">
          <h2>{BR.ready}</h2>
          <ReadyList needs={ready} workout={doc} />
        </section>
      {/if}
      <button class="pill solid" onclick={start}>
        <Icon name="play" />
        {ED.briefingStart}
      </button>
      <p class="keys"><Parts text={ED.keys} /></p>
    </aside>
  {/if}
</div>

{#if doc && open?.kind === 'module' && openModule}
  <!-- Je Modul ein eigenes Blatt: Nach „Duplizieren“ beginnt das der Kopie oben (B-119). -->
  {#key openModule.id}
    <ModuleSheet
      module={openModule}
      alone={onlyEasy(doc)}
      canShareCap={canShareCap(doc, moduleIndex)}
      isFirst={moduleIndex === 0}
      isLast={moduleIndex === doc.modules.length - 1}
      onchange={setModule}
      canCopy={!full}
      onmove={(by) => moveModule(moduleIndex, by)}
      onduplicate={() => duplicateModule(moduleIndex)}
      onremove={() => openModule && removeModule(openModule.id)}
      onclose={() => (open = undefined)}
    />
  {/key}
{:else if doc && open?.kind === 'add'}
  <AddModuleSheet {place} onempty={addModule} onpick={insertSaved} onclose={() => (open = undefined)} />
{:else if open?.kind === 'transition' && openModule}
  {const from = $derived(openModule)}
  <TransitionSheet transition={from.transition} onchange={(transition) => setModule({ ...from, transition })} onclose={() => (open = undefined)} />
{:else if open?.kind === 'entry' && openModule && openEntry}
  {const mid = $derived(openModule.id)}
  {const eid = $derived(openEntry.id)}
  {const idx = $derived(openModule.entries.indexOf(openEntry))}
  <EntrySheet
    entry={openEntry}
    module={openModule}
    exercise={openEntry.exerciseId ? byId.get(openEntry.exerciseId) : undefined}
    location={place}
    bodyweight={equipment.bodyweight?.kg}
    isFirst={idx === 0 || !!openEntry.insert}
    isLast={idx >= roundModule(openModule).entries.length - 1}
    onchange={(e) => setEntry(mid, e)}
    onmove={(by) => entryOp(mid, eid, by < 0 ? 'up' : 'down')}
    onduplicate={() => entryOp(mid, eid, 'dup')}
    onremove={() => entryOp(mid, eid, 'remove')}
    onclose={() => (open = undefined)}
  />
{:else if doc && open?.kind === 'text'}
  <TextSheet
    workout={doc}
    onapply={(t) => {
      if (!doc) return;
      const next = { ...doc, ...(t.name ? { name: t.name } : {}), modules: t.modules };
      // Der Text trägt Ziele; mit Ort rundet der Editor sie gleich auf das Equipment dort (E-162).
      change(place ? atPlace(next, byId, place, equipLabelAt, equipment.bodyweight?.kg) : next);
      open = undefined;
    }}
    onclose={() => (open = undefined)}
  />
{:else if doc && open?.kind === 'balance'}
  <Sheet title={ED.balance} onclose={() => (open = undefined)}>
    <div class="titled"><p class="sheethint">{ED.balanceHint}</p><EstimateHelp sets /></div>
    <BalanceList {totals} {sets} easy={doc.modules.some(isEasy)} alone={onlyEasy(doc)} />
    {#if !onlyEasy(doc)}<WeekFit workout={doc} {plan} />{/if}
    {#if ready.length}
      <h3 class="sheetsub">{BR.ready}</h3>
      <ReadyList needs={ready} workout={doc} />
    {/if}
  </Sheet>
{:else if open?.kind === 'pick' && openModule}
  {const mid = $derived(openModule.id)}
  {const added = $derived(open.added)}
  <Sheet title={ED.pickTitle} onclose={() => (open = undefined)}>
    <ExerciseList exercises={library.exercises} onpick={(ex) => addEntry(mid, ex)} places={placesIn(openModule)} />
    <div class="sheetfoot">
      {#if added.length}
        <p role="status">{ED.picked(added.length, added.at(-1) ?? '')}</p>
        <button class="icon" aria-label={ED.undo} onclick={undoAdded}><Icon name="undo" size={24} /></button>
      {/if}
      <button class="pill solid" onclick={() => (open = undefined)}>{ED.done}</button>
    </div>
  </Sheet>
{/if}

{#if placing && doc}
  <ChoiceSheet
    title={ED.placeTitle}
    choices={placeChoices}
    value={doc.place ?? ''}
    onchoose={choosePlace}
    onclose={() => (placing = false)}
    hint={equipment.data.locations.length ? ED.placeHint : ED.placeSetup}
  />
{/if}

{#if asking && planned && ownOriginal}
  <ConfirmSheet title={ED.takeOver} text={ED.takeOverAsk(ownOriginal.name)} confirmLabel={ED.takeOverYes} onconfirm={takeOriginal} onclose={() => (asking = false)} error={saving.error} />
{:else if asking && doc}
  <ConfirmSheet title={ED.removeWorkout} text={ED.removeAsk(doc.name)} confirmLabel={ED.removeYes} onconfirm={removeWorkout} onclose={() => (asking = false)} />
{/if}

<style>
  .layout.wide {
    display: grid;
    grid-template-columns: minmax(300px, 26%) minmax(0, 1fr) minmax(260px, 22%);
    gap: 24px;
    max-width: 1480px;
    margin: 0 auto;
    padding: 0 24px;
    align-items: start;
  }
  .wide .center {
    max-width: none;
    margin: 0;
    padding: 24px 0 48px;
  }
  .lib,
  .side {
    position: sticky;
    top: 0;
    max-height: 100dvh;
    overflow: hidden auto;
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 24px 0;
  }
  .lib {
    padding: 24px 20px;
  }
  /* Spalten scrollen selbst; ihre Teile dürfen nicht schrumpfen (sonst werden Chip-Reihen abgeschnitten, wie in Sheet). */
  .lib > :global(*),
  .side > :global(*) {
    flex-shrink: 0;
  }
  .colhead {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    font-size: 13px;
    color: var(--ink2);
  }
  .colhead h2,
  .col h2 {
    margin: 0;
    font-size: 22px;
    font-weight: 800;
    color: var(--ink);
  }
  .col {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .col h2 {
    font-size: 18px;
  }
  .keys {
    margin: 0;
    font-size: 13px;
    line-height: 1.5;
    color: var(--ink2);
  }
  .addmod {
    align-self: flex-start;
    padding: 0 24px;
  }
  .module.active {
    outline: 2px solid var(--acc);
  }
  .dropline {
    position: relative;
    display: block;
    height: 4px;
    margin: -2px 0;
    border-radius: 2px;
    background: var(--acc);
  }
  .dropline::before {
    content: "";
    position: absolute;
    left: -6px;
    top: -4px;
    width: 12px;
    height: 12px;
    border-radius: 50%;
    background: var(--acc);
  }
  .bar {
    display: grid;
    grid-template-columns: 48px 1fr auto;
    align-items: center;
  }
  /* „Workout bauen“ und der Name des Workouts am selben Platz. */
  .bartitles {
    display: grid;
    min-width: 0;
    align-items: center;
  }
  .bartitles > :global(*) {
    grid-area: 1 / 1;
  }
  .bartitle {
    margin: 0;
    font-size: 16px;
    font-weight: 750;
    text-align: center;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .bartitle.passed {
    opacity: 0;
  }
  @media (prefers-reduced-motion: no-preference) {
    .bartitle {
      transition: opacity 0.15s ease-out;
    }
  }
  /* Bei schmalen Handys trägt die Zeile nicht alles; der Titel ist dort nur für Vorleser da (P-12). */
  @media (max-width: 379px) {
    .bartitle {
      opacity: 0;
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
    align-items: center;
    gap: 12px;
    min-height: 56px;
    padding: 8px 16px;
    border-radius: var(--r-inner);
    background: var(--surf);
    text-align: left;
  }
  .stats b {
    flex: none;
    font-size: 18px;
    font-weight: 800;
  }
  .stats span {
    flex: 1;
    font-size: 13px;
    font-weight: 600;
    color: var(--ink2);
  }
  .stats.static {
    min-height: 0;
    margin: 0;
    padding: 0;
    align-items: baseline;
  }
  .module {
    display: flex;
    flex-direction: column;
    padding-top: 8px;
    padding-bottom: 8px;
  }
  .module.bad {
    outline: 2px solid var(--err);
  }
  .mhead {
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 64px;
    padding: 8px 0;
    text-align: left;
  }
  /* Der Pfeil sagt überall dasselbe: Antippen öffnet (E-185). */
  .mhead > :global(svg),
  .entry > :global(svg),
  .stats > :global(svg) {
    flex: none;
    color: var(--ink2);
  }
  .mtext {
    flex: 1;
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
    line-height: 1.25;
  }
  .schema {
    display: inline-block;
    max-width: 100%;
    overflow-wrap: anywhere;
  }
  .mmeta {
    max-width: 45%;
    font-size: 13px;
    color: var(--ink2);
    text-align: right;
  }
  .entry {
    position: relative;
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 64px;
    padding: 8px 0;
    text-align: left;
  }
  .mhead + .entry,
  .mhead + .dropline + .entry {
    border-top: 1px solid var(--line);
  }
  /* Nummern in der Reihenfolge des Timers, verbunden durch eine Linie bis zum nächsten Schritt (E-185). */
  .step {
    position: relative;
    z-index: 1;
    flex: none;
    width: 28px;
    height: 28px;
    display: grid;
    place-items: center;
    border-radius: 50%;
    background: var(--acc-soft);
    color: var(--acc-ink);
    font-size: 14px;
    font-weight: 800;
  }
  .entry:not(:last-child)::before {
    content: "";
    position: absolute;
    left: 13px;
    top: 50%;
    height: 100%;
    width: 2px;
    background: var(--line2);
  }
  .etext {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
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
  /* „2 × Kettlebell“ bricht nicht in sich um (P-12). */
  .part {
    display: inline-block;
  }
  .edose {
    font-size: 14px;
    font-weight: 500;
    color: var(--ink2);
  }
  .edose b {
    font-weight: 650;
    color: var(--ink);
  }
  .enote {
    font-size: 14px;
    font-weight: 500;
  }
  .empty {
    margin: 0;
    padding: 8px 0;
    border-top: 1px solid var(--line);
    font-size: 13px;
    color: var(--ink2);
  }
  .add {
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 56px;
    padding: 0;
    font-size: 16px;
    font-weight: 750;
    color: var(--acc-ink);
  }
  .add .step {
    background: var(--surf);
    border: 1.5px dashed var(--acc-ink);
  }
  .between {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    min-height: 48px;
    padding: 0;
    border-top: 1px solid var(--line);
    font-size: 14px;
    font-weight: 650;
    text-align: left;
  }
  .between > :global(svg) {
    color: var(--ink2);
  }
  .sheetfoot p {
    flex: 1;
    min-width: 0;
    margin: 0;
    font-size: 14px;
    font-weight: 650;
  }
  .sheetfoot .pill {
    flex: 1;
  }
  .sheetfoot p ~ .pill {
    flex: none;
    padding: 0 28px;
  }
  .transition {
    position: relative;
    align-self: center;
    display: flex;
    align-items: center;
    gap: 6px;
    min-height: 40px;
    padding: 0 10px 0 16px;
    border: 1.5px solid var(--line2);
    border-radius: 999px;
    font-size: 13px;
    font-weight: 700;
  }
  .transition::after {
    content: "";
    position: absolute;
    inset: -6px 0;
  }
  .more {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 0 24px;
  }
  .more button {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 48px;
    padding: 0 4px;
    font-size: 14px;
    font-weight: 700;
  }
  .more .danger {
    color: var(--err);
  }
  .missing ul {
    list-style: none;
    margin: 4px 0 0;
    padding: 0;
  }
  .fix {
    min-height: 48px;
    padding: 0;
    color: inherit;
    text-align: left;
    text-decoration: underline;
    text-underline-offset: 3px;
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
</style>
