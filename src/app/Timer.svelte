<script lang="ts">
import { onDestroy } from 'svelte';
import { setStatusBar } from '../adapters/status-bar';
import { entryIn, entrySide, isTimeDriven, nextTurn, resolveDose, roundModule, takesTurns, turnIndex, turnOf } from '../core/timer/dose';
import { plannedTotalMs } from '../core/timer/engine';
import { formatClock } from '../core/timer/format';
import type { Entry } from '../core/timer/model';
import { moduleProgress } from '../core/timer/progress';
import {
  capLabel,
  doseLabel,
  ED,
  equipLabel,
  goalLabel,
  INSERT,
  kgLabel,
  moduleHeading,
  num,
  sideLabel,
  stepLabel,
  T,
  timerLabel,
} from '../i18n/de';
import FlowSheet from './FlowSheet.svelte';
import type { Finished } from './history.svelte';
import Results from './Results.svelte';
import { router } from './router.svelte';
import SoundChoice from './SoundChoice.svelte';
import { settings } from './settings.svelte';
import type { TimerController } from './timer-controller.svelte';
import ConfirmSheet from './ui/ConfirmSheet.svelte';
import Icon from './ui/Icon.svelte';
import Parts from './ui/Parts.svelte';
import Sheet from './ui/Sheet.svelte';

interface Props {
  ctl: TimerController;
  /** Ergebnis und Bewertung aus „Danach“ in den Verlauf (E-141, E-145), dann schließen; wirft, wenn es nicht klappt. */
  onsave: (finished: Finished) => Promise<void>;
  /** Schließen ohne Eintrag: „Verwerfen“ oder kein Ergebnis. */
  onexit: () => void;
}
let { ctl, onsave, onexit }: Props = $props();

let menuOpen = $state(false);
let flowOpen = $state(false);
let discarding = $state(false);
let saving = $state(false);

// Zurück beendet nie ein Workout (P-11): Im Timer öffnet es das Menü, in Danach fragt es nach (E-190).
const back = () => {
  if (saving) return;
  if (ctl.view.status === 'done') discarding = true;
  else menuOpen = true;
};
onDestroy(router.open({ close: back, stays: true }));

// Im Vorlauf abgebrochen, bevor ein Modul lief: nichts zu zeigen, direkt verwerfen (E-124).
$effect(() => {
  if (ctl.view.status === 'done' && ctl.view.results.length === 0) onexit();
});

const v = $derived(ctl.view);
const seg = $derived(v.segment);
const module = $derived(seg ? ctl.workout.modules[seg.moduleIndex] : undefined);
const kind = $derived(module?.format.kind);
const paused = $derived(v.status === 'paused');
const isWork = $derived(seg?.kind === 'work');
// Einzelwerte statt `v.*` in den Blöcken: gleiche Zahlen stoppen das Neuberechnen je Takt.
const focusIndex = $derived(v.focusIndex);
const totalRounds = $derived(v.totalRounds);
const amrapRounds = $derived(v.amrapRounds);
const phase = $derived(v.phase);
// Nur über Zeit: der Timer wählt die Übungen selbst (Tobis Test 16.12.).
const timeDriven = $derived(module ? isTimeDriven(module) : false);
/** Reihum gibt der Timer die Übung vor (Intervalle, EMOM im Wechsel, E-255). */
const inTurns = $derived(module ? takesTurns(module) : false);
const canFocus = $derived(isWork && phase === 'work' && !timeDriven && !inTurns && !!module && roundModule(module).entries.length >= 2);
// Antippen wählt die Übung (E-127); im zeitgesteuerten Modul springt die Abfolge dorthin, auch nach ihrem Ende.
const canSelect = $derived(isWork && !inTurns && (phase === 'work' || timeDriven));
// Haltezeit der Übung im Fokus: Ladebalken und Restsekunden.
// Während der Vorbereitung (E-123) bleibt der Balken leer und zählt „in 3, 2, 1“.
// Im Rest des Fensters ist sie vorbei.
const hold = $derived(phase === 'work' ? v.hold : undefined);
const holdProgress = $derived(hold ? Math.min(1, Math.max(0, hold.elapsedMs - hold.prepMs) / hold.durationMs) : undefined);
const holdLeft = $derived.by(() => {
  const h = hold;
  if (!h) return undefined;
  const sec = (ms: number) => Math.max(0, Math.ceil(ms / 1000));
  if (h.elapsedMs < h.prepMs) return `${T.inPrep} ${sec(h.prepMs - h.elapsedMs)}`;
  return `${sec(h.prepMs + h.durationMs - h.elapsedMs)} s`;
});
// Einschub (E-264): immer die letzte Zeile, rechts die Zeit bis zum nächsten.
const insertNow = $derived(v.insert?.now ?? false);
const insertNo = $derived(v.insert?.no ?? 1);
const insertDue = $derived(insertNow ? INSERT.now : v.insert?.dueInMs === undefined ? '' : formatClock(v.insert.dueInMs, true));
const undoKind = $derived(v.undoKind);
const isLastSegment = $derived(v.segmentIndex === ctl.plan.length - 1);
// Nur mitten in einem Modul, nach dem noch eines kommt; sonst wäre es dasselbe wie „Weiter“ oder „Workout beenden“ (E-131).
// Ein Pausen-Modul überspringt schon „Weiter“.
const canEndModule = $derived(
  (seg?.kind === 'work' || seg?.kind === 'rest') && kind !== 'rest' && seg.moduleIndex < ctl.workout.modules.length - 1,
);
// Nach der letzten Intervall-Pause folgt keine Runde mehr.
const lastRest = $derived(seg?.kind === 'rest' && totalRounds !== undefined && seg.round >= totalRounds);
// Bei Pause, Übergang und Vorlauf zeigt die Runde schon, was als Nächstes kommt.
const showRound = $derived(
  seg?.kind === 'work' ? seg.round : seg?.kind === 'rest' && seg.round > 0 && !lastRest ? seg.round + 1 : seg?.round || 1,
);

const clock = $derived(formatClock(v.clockMs, v.countsDown));

// Gesamtzeit (E-124, E-129): immer dann, wenn die große Uhr nur einen Abschnitt zeigt, also bei mehreren
// Modulen oder mehreren festen Abschnitten (Intervalle, EMOM). Ein einzelnes AMRAP oder For Time zeigt sie schon groß.
// Läuft herunter, wenn alles feste Dauern hat, sonst hoch. Restzeit = Rest des Abschnitts + alle folgenden, ohne Vorlauf.
// Mit Pause zwischen den Runden (E-186) zeigt die große Uhr sie nur in der Arbeit.
const showTotal = $derived(
  ctl.workout.modules.length >= 2 ||
    (kind === 'forTime' ? seg?.kind === 'rest' : ctl.plan.filter((s) => s.kind !== 'prep' && s.durationMs !== undefined).length >= 2),
);
const fixedTotal = $derived(plannedTotalMs(ctl.plan) !== undefined);
const afterMs = $derived.by(() => {
  const sums = new Array<number>(ctl.plan.length + 1).fill(0);
  for (let i = ctl.plan.length - 1; i >= 0; i--) sums[i] = (ctl.plan[i]?.durationMs ?? 0) + (sums[i + 1] ?? 0);
  return sums;
});
const totalTime = $derived.by(() => {
  if (!showTotal) return '';
  if (!fixedTotal) return `${T.total} ${formatClock(v.workoutMs, false)}`;
  // Der Vorlauf zählt nicht mit: währenddessen steht die volle Workout-Dauer.
  const current = seg?.kind === 'prep' ? 0 : (v.segmentRemainingMs ?? 0);
  const left = current + (afterMs[v.segmentIndex + 1] ?? 0);
  return `${T.totalLeft} ${formatClock(left, true)}`;
});

// Kopfzeile: nur was die Modul-Überschrift nicht schon sagt (z. B. das Cap), darunter die Gesamtzeit.
const meta = $derived.by(() => {
  if (!module) return '';
  const f = module.format;
  if (f.kind === 'forTime') return f.capSec ? capLabel(f.capSec) : '';
  const label = timerLabel(f);
  return module.title.includes(label) ? '' : label;
});

// Im AMRAP zählen die getippten Runden (Schema-Stufe, „Seite je Runde“), in Intervallen die Einsätze der Übung (B-106),
// sonst die Runde des Abschnitts.
const doseRound = $derived(kind === 'amrap' || kind === 'amrapUntilCap' ? amrapRounds + 1 : module ? turnOf(module, showRound) : showRound);

// Ab zwei Modulen (E-210): Balken je Modul und das Blatt „Ablauf“. Bei einem sagen Uhr und Runde schon alles.
const moduleIndex = $derived(seg?.moduleIndex ?? 0);
const moduleCount = $derived(ctl.workout.modules.length);
const progress = $derived(moduleProgress(ctl.workout, ctl.plan, v));
// Was rechts schon steht („AMRAP 12:00“), wiederholt der Name links nicht.
const heading = $derived(!module ? '' : module.role && `${meta} `.startsWith(`${module.title} `) ? module.role : moduleHeading(module));

// Reihum: In der Pause ist schon die nächste Übung markiert (E-210), im EMOM auch im Rest des Fensters.
const turnRound = $derived(isWork && phase === 'rest' ? showRound + 1 : showRound);
const turn = $derived(module && turnIndex(module, turnRound));

const rows = $derived.by(() => {
  if (!module) return [];
  const row = (planned: Entry, index: number, focus: boolean, round = doseRound) => {
    // Gewicht und Gerät dieser Runde (E-262).
    const entry = entryIn(planned, module, round);
    return {
      entry,
      index,
      focus,
      dose: doseLabel(resolveDose(entry, module, round)),
      equip:
        [equipLabel(entry), entry.insert && INSERT.row(entry.insert), goalLabel(entry, module)].filter(Boolean).join(' · ') || undefined,
      side: sideLabel(entry, round),
      // Eine bestimmte Seite steht fett, damit man sie im Workout nicht überliest (E-128).
      sideFixed: entrySide(entry, round) !== undefined,
    };
  };
  if (turn !== undefined) {
    const marked = isWork ? turnRound <= (totalRounds ?? turnRound) : seg?.kind === 'rest' && !lastRest;
    // Menge und Seite gelten für den nächsten Einsatz der Übung, nach ihrem letzten für diesen.
    return module.entries.map((entry, i) => row(entry, i, marked && i === turn, nextTurn(module, turnRound, i)));
  }
  return module.entries.map((entry, i) =>
    entry.insert ? row(entry, i, insertNow, insertNo) : row(entry, i, isWork && phase === 'work' && !insertNow && i === focusIndex),
  );
});

// Timer ohne Übungen (E-124): alle Schritte des Moduls; antippen springt dorthin (E-127, E-130).
const steps = $derived.by(() => {
  if (!module || !seg || module.entries.length > 0) return [];
  const inModule = seg.kind === 'work' || seg.kind === 'rest';
  return ctl.plan.flatMap((s, i) => {
    if (s.moduleIndex !== seg.moduleIndex) return [];
    const m = ctl.workout.modules[s.moduleIndex];
    const jumpable = inModule && kind !== 'forTime' && (s.kind === 'work' || s.kind === 'rest') && s.durationMs !== undefined;
    const time = s.durationMs === undefined ? T.self : formatClock(s.durationMs, false);
    return [{ index: i, label: stepLabel(s, m), time, now: i === v.segmentIndex, jumpable }];
  });
});
const stepProgress = $derived(
  seg?.durationMs !== undefined && v.segmentRemainingMs !== undefined ? 1 - v.segmentRemainingMs / seg.durationMs : undefined,
);

const schemaSteps = $derived.by(() => {
  if (!module?.schema || kind !== 'forTime') return [];
  return module.schema.map((n, i) => ({ n, state: i + 1 < showRound ? 'done' : i + 1 === showRound ? 'now' : 'next' }));
});

// Die Zeile im Fokus bleibt sichtbar, auch wenn die Liste länger als der Platz ist (E-127).
let list: HTMLOListElement | undefined = $state();
const focusKey = $derived(insertNow ? 'insert' : steps.length ? v.segmentIndex : (turn ?? focusIndex));
$effect(() => {
  void focusKey;
  const row = list?.querySelector('li.focus');
  if (!list || !row) return;
  // Oben ausrichten, damit sichtbar bleibt, was als Nächstes kommt.
  const top = list.scrollTop + row.getBoundingClientRect().top - list.getBoundingClientRect().top - 6;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  list.scrollTo({ top, behavior: reduce ? 'auto' : 'smooth' });
});

const capLeft = $derived(v.capRemainingMs === undefined ? '' : formatClock(v.capRemainingMs, true));

const statusLine = $derived.by(() => {
  if (!seg || !module) return '';
  // Eine einzige Runde nennt die Zeile nicht (E-281).
  const rounds = totalRounds && totalRounds > 1 ? totalRounds : undefined;
  if (seg.kind === 'prep') return T.prep;
  if (seg.kind === 'between') return `${T.next}: ${moduleHeading(module)}`;
  if (seg.kind === 'rest') return rounds && !lastRest ? `${T.rest} · ${T.next}: ${T.roundOf(showRound, rounds)}` : T.rest;
  if (phase === 'rest') return rounds && seg.round < rounds ? `${T.rest} · ${T.next}: ${T.roundOf(seg.round + 1, rounds)}` : T.rest;
  if (kind === 'amrap' || kind === 'amrapUntilCap') return T.roundN(amrapRounds + 1);
  const parts = rounds ? [T.roundOf(seg.round, rounds)] : [];
  if (capLeft) parts.push(`${T.capLeft} ${capLeft}`);
  return parts.join(' · ');
});

const main = $derived.by((): { label: string; run: () => void; disabled?: boolean } => {
  // „Weiter“ überspringt Abschnitte (E-131); nach einer Pause heißt es daher eindeutig „Fortsetzen“.
  if (paused) return { label: T.resume, run: () => ctl.act('resume') };
  // Vorlauf, Pause, Übergang überspringen; nie das ganze Modul (E-131). Nach der letzten Pause kommt das Ergebnis.
  if (seg?.kind !== 'work') return { label: isLastSegment ? T.complete : T.continue, run: () => ctl.act('next') };
  if (timeDriven) return { label: T.auto, run: () => {}, disabled: true };
  if (kind === 'forTime') {
    if (totalRounds === 1) return { label: T.complete, run: () => ctl.act('round') };
    const nextVal = module?.schema?.[seg.round]; // Stufe der nächsten Runde, nach der letzten keine
    return { label: nextVal ? `${T.roundDone} → ${num(nextVal)}` : T.roundDone, run: () => ctl.act('round') };
  }
  if (kind === 'amrap' || kind === 'amrapUntilCap') return { label: T.roundPlus, run: () => ctl.act('round') };
  // EMOM/EXMOM: Runde fertig → der Rest des Fensters ist Pause (E-039).
  return { label: T.roundDone, run: () => ctl.act('round'), disabled: phase === 'rest' };
});

/** Die Statusleiste hat die Farbe der Fläche, nach dem Timer wieder ihre eigene (E-341). */
function colorStatusBar(el: HTMLElement) {
  void phase;
  void settings.data.timerColors;
  const update = () => setStatusBar(getComputedStyle(el).getPropertyValue('--t-bg'));
  update();
  // Das Handy kann mitten im Workout auf Dunkel umstellen (B-340).
  const dark = matchMedia('(prefers-color-scheme: dark)');
  dark.addEventListener('change', update);
  return () => {
    dark.removeEventListener('change', update);
    setStatusBar();
  };
}

function togglePause() {
  ctl.act(paused ? 'resume' : 'pause');
}

// PC: Leertaste = Hauptaktion, P = Pause, Pfeil runter = Fokus (Doku 18, Bedienmuster).
/** Mit Tab zu einer Taste gegangen: Dann löst die Leertaste diese aus. Nach einem Mausklick gehört sie wieder der Hauptaktion (B-210). */
let byTab = $state(false);
function onkey(e: KeyboardEvent) {
  if (e.key === 'Tab') byTab = true;
  // Gehaltene Tasten wiederholen nicht.
  if (v.status === 'done' || menuOpen || flowOpen || e.repeat) return;
  // Vor der Knopf-Prüfung: nach einem Mausklick hat der Knopf den Fokus, Rücktaste soll trotzdem gehen.
  if (e.key === 'Backspace' && undoKind && !(e.target instanceof HTMLInputElement)) {
    e.preventDefault();
    ctl.undo();
    return;
  }
  if (e.target instanceof HTMLInputElement || (byTab && e.target instanceof HTMLButtonElement)) return;
  if (e.code === 'Space') {
    e.preventDefault();
    if (!main.disabled) main.run();
  } else if (e.key === 'p' || e.key === 'P') {
    togglePause();
  } else if (e.key === 'ArrowDown' && (canFocus || insertNow)) {
    e.preventDefault();
    ctl.act('focus');
  }
}
</script>

<svelte:window onkeydown={onkey} onpointerdown={() => (byTab = false)} />

{#if v.status === 'done'}
  <!-- Ein anderes Ende ist ein neues Ergebnis: Eingaben zum alten fallen weg (B-343). -->
  {#key v.endedAt}
    <Results workout={ctl.workout} view={v} input={ctl.input} onkeep={(i) => ctl.keepInput(i)} bind:saving {onsave} ondiscard={() => (discarding = true)} onundo={() => ctl.undo()} />
  {/key}
  {#if discarding}
    <ConfirmSheet title={T.discardTitle} text={T.discardAsk} confirmLabel={T.discard} onconfirm={onexit} onclose={() => (discarding = false)} />
  {/if}
{:else}
  <main class={['timer', { paused, rest: phase === 'rest', 'by-tab': byTab }]} data-timer-colors={settings.data.timerColors} {@attach colorStatusBar}>
    <h1 class="sr">{ctl.workout.name || ED.untitled}</h1>
    <header class="top">
      {#if moduleCount > 1}
        <button class="heading flow" aria-label={T.flowOf(heading, moduleIndex + 1, moduleCount)} aria-haspopup="dialog" onclick={() => (flowOpen = true)}>
          <span class="two"><Parts text={heading} /></span><Icon name="down" size={20} />
        </button>
      {:else}
        <span class="heading two"><Parts text={heading} /></span>
      {/if}
      <span class="meta">
        {#if meta}<span>{meta}</span>{/if}
        {#if totalTime}<span class="total">{totalTime}</span>{/if}
      </span>
      {#if undoKind}
        <!-- Bewusst unauffällig: nur für versehentliches Tippen, eine Minute lang (E-123, E-345). -->
        <button class="more undo" aria-label={T.undo[undoKind]} title={T.undo[undoKind]} onclick={() => ctl.undo()}>
          <Icon name="undo" size={24} />
        </button>
      {/if}
      <button class="more" aria-label={T.more} onclick={() => (menuOpen = true)}>
        <Icon name="more" size={24} />
      </button>
    </header>

    {#if moduleCount > 1}
      <!-- Vorleser hören den Stand an der Taste darüber. -->
      <div class="parts" aria-hidden="true">
        {#each ctl.workout.modules as m, i (m.id)}
          <span class={{ now: i === moduleIndex }}><i style:transform="scaleX({i < moduleIndex ? 1 : i === moduleIndex ? progress : 0})"></i></span>
        {/each}
      </div>
    {/if}

    {#if schemaSteps.length}
      <ol class="steps" aria-label={T.schema}>
        {#each schemaSteps as s, i (i)}
          <li class={s.state}>{#if s.state === 'done'}<Icon name="check" size={16} />{/if}{s.n}</li>
        {/each}
      </ol>
    {/if}

    <section class="clock" aria-label={T.clock}>
      <div class={['big', { long: clock.length > 5 }]}>{clock}</div>
      <div class="status" aria-live="polite">{paused ? T.paused : statusLine}</div>
    </section>

    {#if steps.length}
      <ol class="round card" aria-label={T.steps} bind:this={list}>
        {#each steps as s (s.index)}
          <li class={{ focus: s.now }}>
            {#if s.now && stepProgress !== undefined}<span class="bar" style:transform="scaleX({stepProgress})" aria-hidden="true"></span>{/if}
            <button class="rowbtn" onclick={() => ctl.jumpTo(s.index)} disabled={!s.jumpable || s.now}>
              <span class="dose">{s.time}</span>
              <span class="name">{s.label}</span>
            </button>
          </li>
        {/each}
      </ol>
    {:else if rows.length}
      <ol class="round card" aria-label={T.roundList} bind:this={list}>
        {#each rows as r (r.entry.id)}
          {const timed = $derived(r.focus && holdProgress !== undefined)}
          <li class={{ focus: r.focus }}>
            {#if timed}<span class="bar" style:transform="scaleX({holdProgress})" aria-hidden="true"></span>{/if}
            <!-- Die laufende Zeile ist gesperrt: ein Streifen mit nassen Fingern startet sonst die Haltezeit neu. -->
            <button class="rowbtn" onclick={() => ctl.focusOn(r.index)} disabled={!canSelect || r.focus || !!r.entry.insert}>
              <span class="dose">{timed && holdLeft ? holdLeft : r.dose}</span>
              <span class="name"
                >{r.entry.name}{#if r.equip || r.side}<small class="equip"
                    >{r.equip ?? ''}{#if r.equip && r.side}{' · '}{/if}{#if r.side}<b class={['side', { fixed: r.sideFixed, live: r.focus && r.sideFixed }]}>{r.side}</b>{/if}</small
                  >{/if}{#if r.entry.note}<small class="note">{r.entry.note}</small>{/if}</span
              >
              {const kg = $derived(r.entry.load && kgLabel(r.entry.load))}
              {#if r.entry.insert}
                <span class="load due">
                  {#if insertDue}<b>{insertDue}</b>{/if}
                  {#if kg}<span>{kg}</span>{/if}
                </span>
              {:else if r.entry.load}
                <span class="load">
                  {#if kg}<b>{kg}</b>{/if}
                  {#if r.entry.load.range}<span>{r.entry.load.range}</span>{/if}
                </span>
              {/if}
            </button>
            {#if r.focus && r.entry.cue}<p class="cue">{r.entry.cue}</p>{/if}
          </li>
        {/each}
      </ol>
    {/if}

    <footer class="controls">
      <button class="round-btn" aria-label={paused ? T.resume : T.pause} onclick={togglePause}>
        {#if paused}
          <Icon name="play" size={28} />
        {:else}
          <Icon name="pause" size={28} />
        {/if}
      </button>
      {#if timeDriven && isWork && !paused}
        <p class="main auto">{T.auto}</p>
      {:else}
        <button class="main" onclick={main.run} disabled={main.disabled} aria-keyshortcuts="Space"
          >{main.label}<kbd aria-hidden="true">{T.spaceKey}</kbd></button
        >
      {/if}
    </footer>

    {#if flowOpen}
      <FlowSheet workout={ctl.workout} current={moduleIndex} onclose={() => (flowOpen = false)} />
    {/if}

    {#if menuOpen}
      <Sheet title={T.more} onclose={() => (menuOpen = false)}>
        <SoundChoice />
        {#if canEndModule}
          <button class="pill outline" onclick={() => { ctl.act('skip'); menuOpen = false; }}>{T.endModule}</button>
        {/if}
        <button class="pill outline" onclick={() => { ctl.act('finish'); menuOpen = false; }}>{T.finish}</button>
        <button class="pill" onclick={() => (menuOpen = false)}>{T.close}</button>
      </Sheet>
    {/if}
  </main>
{/if}

<style>
  .timer {
    min-height: 100dvh;
    background: var(--t-bg);
    /* Arbeit und Pause sanft überblenden, von Weitem gut zu unterscheiden. */
    transition:
      background-color 0.5s ease,
      color 0.5s ease;
    color: var(--t-fg);
    padding: 12px 20px calc(110px + env(safe-area-inset-bottom));
    /* Feste Höhe: Uhr und Tasten bleiben stehen, eine lange Liste scrollt in ihrer Karte (E-127). */
    height: 100dvh;
    /* Notlösung für sehr kleine Fenster (Handy quer): dann scrollt die ganze Seite. */
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 14px;
    max-width: 640px;
    margin: 0 auto;
  }
  .top {
    display: flex;
    align-items: center;
    gap: 4px;
    font-size: 16px;
    font-weight: 800;
  }
  .heading {
    flex: 1;
    min-width: 0;
  }
  .flow {
    min-height: 48px;
    padding: 0;
    display: flex;
    align-items: center;
    gap: 4px;
    font-weight: 800;
    text-align: left;
  }
  /* Zwei Zeilen passen in die Höhe der Tasten daneben: So steht der ganze Titel da, und nichts verschiebt sich. */
  .two {
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    overflow: hidden;
    line-height: 1.2;
  }
  .meta {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    white-space: nowrap;
    color: var(--t-fg2);
    font-size: 14px;
  }
  .total {
    font-variant-numeric: tabular-nums;
  }
  .undo {
    color: var(--t-fg2);
  }
  .more {
    width: 48px;
    height: 48px;
    border-radius: 50%;
    display: grid;
    place-items: center;
  }
  /* Rahmen für die Tastatur: Blau ginge auf der Fläche unter (B-338). */
  .top button:focus-visible,
  .controls button:focus-visible {
    outline-color: var(--t-fg);
  }
  .rowbtn:focus-visible {
    outline-color: var(--t-hl-ink);
    outline-offset: -3px;
  }
  .parts {
    display: flex;
    gap: 6px;
  }
  .parts span {
    flex: 1;
    height: 6px;
    border-radius: 999px;
    overflow: hidden;
    background: var(--t-b2);
  }
  .parts .now {
    flex: 2;
  }
  .parts i {
    display: block;
    height: 100%;
    background: var(--t-fg);
    transform-origin: left;
    transition: transform 0.3s ease;
  }
  .steps {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    gap: 8px;
  }
  .steps li {
    flex: 1;
    height: 44px;
    border-radius: 999px;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    font-size: 18px;
    font-weight: 800;
    background: var(--t-b2);
  }
  .steps .done {
    background: none;
    border: 2px solid var(--t-b2);
    color: var(--t-fg2);
  }
  .steps .now {
    background: var(--t-main);
    color: var(--t-main-fg);
    font-size: 22px;
    font-weight: 900;
  }
  .clock {
    text-align: center;
    padding: 18px 0 6px;
  }
  .big {
    /* „00:00“ ist 2,25-mal so breit wie die Schriftgröße, „000:00“ 2,75-mal; 40 px sind der Rand (B-163). */
    font-size: min(156px, calc((100vw - 40px) / 2.25));
    line-height: 0.9;
    font-weight: 800;
    font-stretch: 75%;
    letter-spacing: -2px;
  }
  .big.long {
    font-size: min(156px, calc((100vw - 40px) / 2.75));
  }
  .status {
    margin-top: 10px;
    font-size: 16px;
    font-weight: 700;
    color: var(--t-fg2);
    min-height: 1.3em;
  }
  @media (prefers-reduced-motion: reduce) {
    .timer,
    .parts i,
    .bar {
      transition: none;
    }
  }
  .timer.rest {
    --t-bg: var(--t-rest-bg);
    --t-fg: #ffffff;
    --t-fg2: var(--t-rest-fg2);
    --t-b2: rgba(255, 255, 255, 0.14);
    --t-main: var(--t-rest-main);
    --t-main-fg: var(--t-rest-main-fg);
    --t-hl: var(--t-rest-hl);
    --t-bar: var(--t-rest-bar);
    --t-hl-ink: var(--t-rest-hl-ink);
  }
  .paused .big {
    opacity: 0.55;
  }
  .card {
    background: var(--t-card);
    color: var(--t-card-fg);
    border-radius: 24px;
    flex: 0 1 auto;
    min-height: 118px;
    display: flex;
    flex-direction: column;
  }
  .round {
    list-style: none;
    margin: 0;
    /* Gleicher Abstand rundum, damit der Fokus-Rahmen konzentrisch zur Karte sitzt (Radius 24 − 6). */
    padding: 6px;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
  }
  .round li {
    position: relative;
    /* Nie kleiner als ihr Text: Reicht der Platz nicht, scrollt die Karte (B-209). */
    flex: none;
    padding: 0 10px;
    border-radius: 18px;
    overflow: hidden;
  }
  /* Trennlinie eingerückt statt als Rahmen, damit sie an den runden Ecken nicht abknickt. */
  .round li + li::before {
    content: '';
    position: absolute;
    top: 0;
    left: 10px;
    right: 10px;
    height: 1px;
    background: var(--line);
  }
  .round li.focus::before,
  .round li.focus + li::before {
    display: none;
  }
  .round li.focus {
    --t-card-fg2: var(--t-hl-fg2);
    background: var(--t-hl);
  }
  .bar {
    position: absolute;
    inset: 0;
    background: var(--t-bar);
    transform-origin: left;
    transition: transform 0.1s linear;
  }
  .rowbtn,
  .cue {
    position: relative;
  }
  .rowbtn {
    width: 100%;
    min-height: 52px;
    padding: 6px 0;
    display: flex;
    align-items: center;
    gap: 12px;
    text-align: left;
  }
  /* Nicht wählbar heißt hier nicht „geht nicht“. */
  .rowbtn:disabled {
    opacity: 1;
  }
  .dose {
    min-width: 64px;
    font-size: 22px;
    font-weight: 900;
    font-stretch: 75%;
  }
  .focus .dose,
  .focus .due b {
    color: var(--t-hl-ink);
  }
  .name {
    flex: 1;
    font-size: 18px;
    font-weight: 800;
  }
  .equip {
    display: block;
    font-size: 13px;
    font-weight: 600;
    color: var(--t-card-fg2);
  }
  .note {
    display: block;
    font-size: 14px;
    font-weight: 600;
  }
  .side {
    font-weight: 600;
  }
  .side.fixed {
    font-weight: 800;
    color: var(--t-card-fg);
  }
  .side.live {
    color: var(--t-hl-ink);
  }
  .load {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    font-size: 13px;
    line-height: 1.2;
    color: var(--t-card-fg2);
  }
  .load b {
    font-size: 18px;
    font-weight: 900;
    font-stretch: 75%;
    color: var(--t-card-fg);
  }
  .cue {
    margin: 0 0 10px 76px;
    font-size: 14px;
    color: var(--t-card-fg2);
  }
  .controls {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    padding: 12px 20px calc(24px + env(safe-area-inset-bottom));
    display: grid;
    grid-template-columns: 64px 1fr;
    gap: 10px;
    max-width: 640px;
    margin: 0 auto;
  }
  .round-btn {
    width: 64px;
    height: 64px;
    border-radius: 50%;
    background: var(--t-b2);
    display: grid;
    place-items: center;
  }
  .main {
    height: 64px;
    border-radius: 999px;
    background: var(--t-main);
    color: var(--t-main-fg);
    font-size: 18px;
    font-weight: 900;
  }
  .main.auto {
    margin: 0;
    display: grid;
    place-items: center;
    background: none;
    border: 2px solid var(--t-b2);
    color: var(--t-fg2);
    font-size: 16px;
    font-weight: 800;
  }
  kbd {
    display: none;
  }
  /* Querformat am PC (E-261): Uhr und Tasten links, die Runde rechts, aus ein paar Metern lesbar. */
  @media (min-width: 1000px) and (min-height: 560px) and (orientation: landscape) {
    .timer {
      display: grid;
      grid-template-columns: minmax(0, 1.12fr) minmax(0, 1fr);
      grid-template-rows: auto auto auto minmax(0, 1fr) auto;
      gap: 20px 56px;
      max-width: none;
      padding: 20px 48px 40px;
    }
    .top,
    .parts {
      grid-column: 1 / -1;
    }
    .top,
    .main,
    .main.auto {
      font-size: 22px;
    }
    .meta {
      flex-direction: row;
      gap: 24px;
      margin-right: 12px;
      font-size: 18px;
    }
    .parts {
      grid-row: 2;
    }
    .parts span {
      height: 10px;
    }
    .steps {
      grid-row: 3;
    }
    .steps li {
      height: 60px;
      font-size: 22px;
    }
    .steps .now {
      font-size: 30px;
    }
    .clock {
      grid-row: 4;
      padding: 0;
      display: grid;
      align-content: center;
      container-type: size;
    }
    .big,
    .big.long {
      /* Breite wie oben (B-163); in der Höhe bleibt Platz für zwei Zeilen Status. */
      font-size: min(300px, calc(100cqi / var(--digits)), calc((100cqb - 96px) / 0.9));
      --digits: 2.25;
    }
    .big.long {
      --digits: 2.75;
    }
    .status {
      margin-top: 24px;
      font-size: 22px;
    }
    .round {
      grid-area: 3 / 2 / 6 / 3;
      align-self: center;
      max-height: 100%;
    }
    .rowbtn {
      min-height: 72px;
      gap: 16px;
    }
    .dose {
      min-width: 88px;
      font-size: 30px;
    }
    .name,
    .load b {
      font-size: 22px;
    }
    .name {
      line-height: 1.2;
    }
    .equip,
    .note,
    .load,
    .cue {
      font-size: 16px;
    }
    .cue {
      margin-left: 104px;
    }
    .controls {
      position: static;
      grid-area: 5 / 1;
      max-width: none;
      margin: 0;
      padding: 0;
      grid-template-columns: 80px 1fr;
      gap: 14px;
    }
    .round-btn {
      width: 80px;
      height: 80px;
    }
    .main {
      height: 80px;
    }
  }
  @media (min-width: 1280px) and (min-height: 560px) and (orientation: landscape) {
    .status,
    .name,
    .load b {
      font-size: 30px;
    }
    .rowbtn {
      min-height: 92px;
      gap: 20px;
    }
    .round li {
      padding: 0 20px;
    }
    .round li + li::before {
      left: 20px;
      right: 20px;
    }
    .dose {
      min-width: 128px;
      font-size: 40px;
    }
    .equip,
    .note,
    .load,
    .cue {
      font-size: 18px;
    }
    .cue {
      margin-left: 148px;
    }
  }
  /* „Leertaste“ steht nur da, solange sie diese Taste auslöst (B-210). */
  @media (min-width: 1000px) and (min-height: 560px) and (orientation: landscape) and (hover: hover) {
    .main:enabled kbd {
      display: inline-block;
      margin-left: 16px;
      padding: 4px 12px;
      border: 1px solid currentColor;
      border-radius: 8px;
      font: inherit;
      font-size: 16px;
      font-weight: 600;
      vertical-align: 4px;
    }
    .by-tab:has(button:focus:not(.main)) kbd {
      visibility: hidden;
    }
  }
</style>
