<script lang="ts">
import { onDestroy } from 'svelte';
import { now } from '../adapters/clock';
import { WorkoutDb } from '../adapters/db';
import { setAppBusy } from '../adapters/pwa';
import { clearSession, loadSession } from '../adapters/session-store';
import { buildPlan, replay } from '../core/timer/engine';
import type { Workout } from '../core/timer/model';
import { NEXT, NOTICE, T } from '../i18n/de';
import BottomNav from './BottomNav.svelte';
import BriefingPage from './BriefingPage.svelte';
import CalendarPage from './CalendarPage.svelte';
import { CATALOG_WORKOUTS } from './catalog';
import { collections } from './collections.svelte';
import ErrorPage from './ErrorPage.svelte';
import ExerciseDetail from './ExerciseDetail.svelte';
import ExerciseEdit from './ExerciseEdit.svelte';
import EditorPage from './editor/EditorPage.svelte';
import { equipment } from './equipment.svelte';
import GearPage from './GearPage.svelte';
import GoalsPage from './GoalsPage.svelte';
import { goals } from './goals.svelte';
import HistoryPage from './HistoryPage.svelte';
import { type Finished, historyLog } from './history.svelte';
import LibraryPage from './LibraryPage.svelte';
import LogPage from './LogPage.svelte';
import { library } from './library.svelte';
import MonthPage from './MonthPage.svelte';
import { notice } from './notice.svelte';
import PlacePage from './PlacePage.svelte';
import PlacesPage from './PlacesPage.svelte';
import PlanPage from './PlanPage.svelte';
import PlateSetPage from './PlateSetPage.svelte';
import ProfilePage from './ProfilePage.svelte';
import ProgressPage from './ProgressPage.svelte';
import { plans } from './plans.svelte';
import { prepared } from './prepared';
import { problem } from './problems';
import ResultEdit from './ResultEdit.svelte';
import ResultPage from './ResultPage.svelte';
import type { Resumable } from './resumable';
import { landOnTop, type Route, router } from './router.svelte';
import SelectPage from './SelectPage.svelte';
import StartPage from './StartPage.svelte';
import { savedModules } from './saved-modules.svelte';
import { settings } from './settings.svelte';
import Timer from './Timer.svelte';
import TodayPage from './TodayPage.svelte';
import { testDataStore } from './test-data.svelte';
import { TimerController } from './timer-controller.svelte';
import UndoBar from './UndoBar.svelte';
import ConfirmSheet from './ui/ConfirmSheet.svelte';
import Icon from './ui/Icon.svelte';
import { undo } from './undo.svelte';
import { workouts as own } from './workouts.svelte';

/** `onready`: Die erste Seite steht. */
let { onready }: { onready: () => void } = $props();

// Eine Datenbank für alles, was gespeichert wird.
const db = new WorkoutDb();
db.onUnreadable = (table, count) => notice.unreadable(table, count);
onDestroy(notice.watch());
const stores = [library, equipment, own, historyLog, plans, goals, collections, savedModules, testDataStore];
for (const store of stores) store.init(db);

/** Ohne die Daten stünde beim Öffnen kurz „noch nichts geplant“ da, und die Vorschläge wechselten mehrmals (B-226). Hängt der Speicher, kommt die Seite trotzdem. */
const LONGEST_WAIT = 3000;
let waited = $state(false);
const wait = setTimeout(() => {
  waited = true;
}, LONGEST_WAIT);
onDestroy(() => clearTimeout(wait));
/** Käme die Schrift erst nach dem ersten Bild, rückten danach alle Zeilen um ein paar Pixel (B-231). `index.html` lädt sie schon vor dem Code. */
let hasFont = $state(false);
const fontSettled = () => {
  hasFont = true;
};
document.fonts.load('1em "Archivo Variable"').then(fontSettled, fontSettled);
const ready = $derived(waited || (hasFont && stores.every((store) => store.status !== 'loading')));
$effect(() => {
  if (ready) onready();
});

const route = $derived(router.route);

const saved = loadSession();
/** Mit den Standards aus den Einstellungen, wo das Workout nichts Eigenes vorgibt. */
const prepare = (w: Workout) => prepared(w, settings.data.holdPrepSec, library.byId);
const workouts = CATALOG_WORKOUTS;
const savedSample = saved && workouts.find((w) => w.id === saved.workoutId);
const savedWorkout = saved && (saved.workout ?? (savedSample && prepare(savedSample)));
const savedView = savedWorkout && replay(savedWorkout, buildPlan(savedWorkout, saved.prepMs), saved.events, now());
// Nur anbieten, was es noch gibt und was noch läuft oder ein ungespeichertes Ergebnis hat (E-206).
const canResume = !!savedView && (savedView.status !== 'done' || savedView.results.length > 0);
if (saved && !canResume) clearSession();

let resumable = $state.raw<Resumable | undefined>(
  savedWorkout && canResume ? { workout: savedWorkout, done: savedView?.status === 'done' } : undefined,
);
/** Neues Workout, solange auf der Weiter-Karte noch eines wartet: erst nachfragen (E-206). */
let asking = $state.raw<{ readonly workout: Workout; readonly planId: string | undefined }>();
let ctl: TimerController | undefined = $state();
/** Vollbild ohne Leiste: Beim Bearbeiten würde ein Tipp daneben Ungespeichertes verwerfen; Briefing und Planen haben eigene Tasten (E-095). */
const fullPage = $derived(
  (route.tab === 'bibliothek' && (route.view === 'bearbeiten' || route.view === 'bauen')) ||
    (route.tab === 'start' && route.view !== 'main') ||
    (route.tab === 'kalender' &&
      (route.view === 'planen' || route.view === 'ziele' || route.view === 'bewerten' || route.view === 'nachtragen')),
);
// Ein Update lädt die App neu: nur, wenn kein Workout offen oder fortsetzbar ist und keine Eingabe verloren ginge (B-159).
$effect(() => setAppBusy(!!ctl || !!resumable || fullPage || router.covered || !!undo.offered));

function open(c: TimerController) {
  ctl?.destroy();
  ctl = c;
}

/** Briefing und Editor: Seiten, die nur zum Start hinführen. */
const beforeStart = (r: Route) => (r.tab === 'start' && r.view !== 'main') || (r.tab === 'bibliothek' && r.view === 'bauen');

/** Nach dem Workout steht man auf der Seite vor dem Briefing (Heute, Kalender, Start), nie im Briefing (B-022, E-148). */
function leaveBriefing(then: () => void) {
  if (beforeStart(route)) router.back({ tab: 'start', view: 'main' }, beforeStart, then);
  else router.closeLayers(then);
}
const inOwnBriefing = (r: Route) => r.tab === 'start' && r.view === 'briefing' && (r.id === saved?.workoutId || r.id === saved?.planId);
// Neu geladen, während das Workout lief: „Fortsetzen“ steht auf Heute und Start, nicht in seinem Briefing.
if (canResume && inOwnBriefing(router.route)) leaveBriefing(landOnTop);

function start(w: Workout, planId?: string) {
  if (resumable) {
    asking = { workout: w, planId };
    return;
  }
  const c = new TimerController(prepare(w), settings.data.leadInSec * 1000, { events: [], ...(planId ? { planId } : {}) });
  open(c);
  c.start();
}

/** Vor jedem Start das Briefing (E-103); von dort startet `start`. */
function brief(w: Workout) {
  router.go({ tab: 'start', view: 'briefing', id: w.id });
}

function resume() {
  if (!saved || !savedWorkout || !canResume) return;
  resumable = undefined;
  open(new TimerController(savedWorkout, saved.prepMs, saved));
}

function discard() {
  clearSession();
  resumable = undefined;
}

function discardAndStart() {
  if (!asking) return;
  const { workout, planId } = asking;
  asking = undefined;
  discard();
  start(workout, planId);
}

let exiting = false;
/** Programmfehler in einer Ansicht: `ErrorPage` zeigt ihn, der Fehlerbericht nennt ihn (E-331). */
function crashed(e: unknown) {
  console.error(e);
  problem(NOTICE.brokenWhat, e);
}

/** Erst wenn der Eintrag im Verlauf steht, schließt der Timer; scheitert es, bleibt „Danach“ mit allen Eingaben offen (B-142). */
async function save(finished: Finished) {
  if (!ctl || exiting) return;
  exiting = true;
  try {
    const before = await historyLog.keep(ctl.workout, ctl.view, ctl.planId, finished);
    const days = before?.plans.map((p) => p.date) ?? [];
    if (before && finished.told.length) undo.offer(NEXT.changed(finished.told, days), () => historyLog.restore(before));
  } finally {
    exiting = false;
  }
  exit();
}
function exit() {
  if (!ctl || exiting) return;
  exiting = true;
  ctl.destroy();
  clearSession();
  // Erst die Seite wechseln, dann den Timer wegnehmen: Sonst blitzt das Briefing auf.
  leaveBriefing(() => {
    ctl = undefined;
    exiting = false;
    landOnTop();
  });
}

onDestroy(() => ctl?.destroy());
</script>

<!-- Ein Programmfehler in einer Ansicht darf weder die App noch den Timer mitreißen (B-208). -->
<svelte:boundary onerror={crashed}>
  {#if ctl}
    <Timer {ctl} onsave={save} onexit={exit} />
  {:else if ready}
    <!-- Fehler, die eine Seite überleben müssen, stehen oben auf jeder Seite (nie verschluckt, P-19). -->
    {#if notice.text}
      <div class="notice" role="alert">
        <p class="error">{notice.text}</p>
        <button class="close" aria-label={NOTICE.close} onclick={() => notice.clear()}><Icon name="close" /></button>
      </div>
    {/if}
    {#if route.tab === 'heute'}
      <TodayPage {resumable} onresume={resume} ondiscard={discard} />
    {:else if route.tab === 'bibliothek' && route.view === 'uebung'}
      <ExerciseDetail id={route.id} />
    {:else if route.tab === 'bibliothek' && route.view === 'bearbeiten'}
      {#key route.id}<ExerciseEdit id={route.id} />{/key}
    {:else if route.tab === 'bibliothek' && route.view === 'bauen'}
      {#key route.id}<EditorPage id={route.id} onstart={brief} />{/key}
    {:else if route.tab === 'bibliothek' && (route.view === 'uebungen' || route.view === 'workouts')}
      <LibraryPage view={route.view} onstart={brief} />
    {:else if route.tab === 'start' && route.view === 'briefing'}
      {#key route.id}<BriefingPage id={route.id} samples={workouts} onstart={start} />{/key}
      {#if asking && resumable}
        <ConfirmSheet
          title={T.discardTitle}
          text={T.discardForNew(resumable.workout.name)}
          confirmLabel={T.discard}
          onconfirm={discardAndStart}
          onclose={() => (asking = undefined)}
        />
      {/if}
    {:else if route.tab === 'start' && route.view === 'anpassen'}
      {#key route.id}<EditorPage id={route.id} planned onstart={brief} />{/key}
    {:else if route.tab === 'start'}
      <StartPage {resumable} onstart={brief} onresume={resume} ondiscard={discard} />
    {:else if route.tab === 'kalender' && route.view === 'monat'}
      <MonthPage date={route.date} />
    {:else if route.tab === 'kalender' && route.view === 'fortschritt'}
      <ProgressPage date={route.date} />
    {:else if route.tab === 'kalender' && route.view === 'verlauf'}
      <HistoryPage date={route.date} />
    {:else if route.tab === 'kalender' && route.view === 'ergebnis'}
      {#key route.id}<ResultPage id={route.id} samples={workouts} />{/key}
    {:else if route.tab === 'kalender' && route.view === 'bewerten'}
      {const entry = $derived(historyLog.get(route.id))}
      {#key route.id}{#if entry}<ResultEdit {entry} />{:else}<ResultPage id={route.id} samples={workouts} />{/if}{/key}
    {:else if route.tab === 'kalender' && route.view === 'ziele'}
      {#key route.date}<GoalsPage date={route.date} />{/key}
    {:else if route.tab === 'kalender' && route.view === 'nachtragen'}
      {#key route.date}<LogPage date={route.date} plan={route.plan} {prepare} />{/key}
    {:else if route.tab === 'kalender' && route.view === 'planen'}
      {#key route.date}<PlanPage date={route.date} />{/key}
    {:else if route.tab === 'kalender' && route.view === 'woche'}
      <CalendarPage date={route.date} />
    {:else if route.tab === 'profil' && route.view === 'orte'}
      <PlacesPage />
    {:else if route.tab === 'profil' && route.view === 'ort'}
      {#key route.id}<PlacePage id={route.id} />{/key}
    {:else if route.tab === 'profil' && route.view === 'geraet'}
      {#key route.gear}<GearPage locId={route.id} gearId={route.gear} />{/key}
    {:else if route.tab === 'profil' && route.view === 'auswahl'}
      {#key route.id}<SelectPage id={route.id} />{/key}
    {:else if route.tab === 'profil' && route.view === 'scheiben'}
      {#key route.set}<PlateSetPage locId={route.id} setId={route.set} />{/key}
    {:else}
      <ProfilePage />
    {/if}
  {/if}
  {#snippet failed(error, reset)}<ErrorPage {error} {reset} inWorkout={!!ctl} />{/snippet}
</svelte:boundary>
{#if !ctl && ready}
  <UndoBar />
  {#if !fullPage}<BottomNav />{/if}
{/if}

<style>
  /* Steht der Kopf der Seite fest, bleibt die Meldung darunter stehen, damit seine Tasten frei sind (B-346). */
  .notice {
    position: relative;
    z-index: 5;
    max-width: 560px;
    margin: 0 auto;
    padding: 16px 20px 0;
    background: var(--bg);
    display: flex;
    align-items: center;
    gap: 8px;
  }
  :global(body:has([data-stuck])) .notice {
    position: sticky;
    top: var(--head);
  }
  .notice p {
    flex: 1;
  }
  .close {
    width: 48px;
    height: 48px;
    padding: 0;
    border-radius: 50%;
    display: grid;
    place-items: center;
    color: var(--ink2);
  }
</style>
