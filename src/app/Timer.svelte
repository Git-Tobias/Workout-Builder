<script lang="ts">
import { resolveDose } from '../core/timer/dose';
import { formatClock } from '../core/timer/format';
import { doseLabel, formatLabel, moduleHeading, T } from '../i18n/de';
import Results from './Results.svelte';
import type { TimerController } from './timer-controller.svelte';

interface Props {
  ctl: TimerController;
  onexit: () => void;
}
let { ctl, onexit }: Props = $props();

let menuOpen = $state(false);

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
const canFocus = $derived(isWork && kind !== 'intervals' && (module?.entries.length ?? 0) >= 2);
// Nach der letzten Intervall-Pause folgt keine Runde mehr.
const lastRest = $derived(seg?.kind === 'rest' && totalRounds !== undefined && seg.round >= totalRounds);
// Bei Pause, Übergang und Vorlauf zeigt die Runde schon, was als Nächstes kommt.
const showRound = $derived(
  seg?.kind === 'work' ? seg.round : seg?.kind === 'rest' && seg.round > 0 && !lastRest ? seg.round + 1 : seg?.round || 1,
);

const clock = $derived(formatClock(v.clockMs, v.countsDown));

// Kopfzeile: nur was die Modul-Überschrift nicht schon sagt (z. B. das Cap).
const meta = $derived.by(() => {
  if (!module) return '';
  const f = module.format;
  if (f.kind === 'forTime') return f.capSec ? `Cap ${formatClock(f.capSec * 1000, false)}` : '';
  const label = formatLabel(f);
  return label === module.title ? '' : label;
});

const rows = $derived.by(() => {
  if (!module) return [];
  if (kind === 'intervals') {
    const n = module.entries.length;
    const e = module.entries[(showRound - 1) % n];
    return e ? [{ entry: e, dose: doseLabel(resolveDose(e, module, showRound)), focus: true }] : [];
  }
  return module.entries.map((entry, i) => ({
    entry,
    dose: doseLabel(resolveDose(entry, module, showRound)),
    focus: isWork && i === focusIndex,
  }));
});

const schemaSteps = $derived.by(() => {
  if (!module?.schema || kind !== 'forTime') return [];
  return module.schema.map((n, i) => ({ n, state: i + 1 < showRound ? 'done' : i + 1 === showRound ? 'now' : 'next' }));
});

const capLeft = $derived(v.capRemainingMs === undefined ? '' : formatClock(v.capRemainingMs, true));

const statusLine = $derived.by(() => {
  if (!seg || !module) return '';
  if (seg.kind === 'prep') return T.prep;
  if (seg.kind === 'between') return `${T.next}: ${moduleHeading(module)}`;
  if (seg.kind === 'rest')
    return totalRounds && !lastRest ? `${T.rest} · ${T.next}: ${T.round} ${showRound} ${T.of} ${totalRounds}` : T.rest;
  if (kind === 'amrap' || kind === 'amrapUntilCap') return `${T.round} ${amrapRounds + 1}`;
  const parts = totalRounds ? [`${T.round} ${seg.round} ${T.of} ${totalRounds}`] : [];
  if (capLeft) parts.push(`${T.capLeft} ${capLeft}`);
  return parts.join(' · ');
});

const main = $derived.by((): { label: string; run: () => void; disabled?: boolean } => {
  if (paused) return { label: T.continue, run: () => ctl.act('resume') };
  if (seg?.kind !== 'work') return { label: T.continue, run: () => ctl.act('skip') };
  if (kind === 'forTime') {
    const nextVal = module?.schema?.[seg.round]; // Stufe der nächsten Runde, nach der letzten keine
    return { label: nextVal ? `${T.roundDone} → ${nextVal}` : T.roundDone, run: () => ctl.act('round') };
  }
  if (kind === 'amrap' || kind === 'amrapUntilCap') return { label: T.roundPlus, run: () => ctl.act('round') };
  return { label: T.focusNext, run: () => ctl.act('focus'), disabled: !canFocus };
});

function togglePause() {
  ctl.act(paused ? 'resume' : 'pause');
}

// PC: Leertaste = Hauptaktion, P = Pause, Pfeil runter = Fokus (Doku 18, Bedienmuster).
function onkey(e: KeyboardEvent) {
  // Fokussierte Knöpfe lösen selbst aus; gehaltene Tasten wiederholen nicht.
  if (v.status === 'done' || menuOpen || e.repeat) return;
  if (e.target instanceof HTMLInputElement || e.target instanceof HTMLButtonElement) return;
  if (e.code === 'Space') {
    e.preventDefault();
    if (!main.disabled) main.run();
  } else if (e.key === 'p' || e.key === 'P') {
    togglePause();
  } else if (e.key === 'ArrowDown' && canFocus) {
    e.preventDefault();
    ctl.act('focus');
  }
}
</script>

<svelte:window onkeydown={onkey} />

{#if v.status === 'done'}
  <Results workout={ctl.workout} view={v} {onexit} />
{:else}
  <main class="timer" class:paused>
    <header class="top">
      <span class="heading">{module ? moduleHeading(module) : ''}</span>
      <span class="meta">{meta}</span>
      <button class="more" aria-label={T.more} onclick={() => (menuOpen = true)}>
        <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"
          ><circle cx="5" cy="12" r="2.2" fill="currentColor" /><circle cx="12" cy="12" r="2.2" fill="currentColor" /><circle
            cx="19"
            cy="12"
            r="2.2"
            fill="currentColor"
          /></svg
        >
      </button>
    </header>

    {#if schemaSteps.length}
      <ol class="steps" aria-label="Schema">
        {#each schemaSteps as s, i (i)}
          <li class={s.state}>{#if s.state === 'done'}<span aria-hidden="true">✓</span>{/if}{s.n}</li>
        {/each}
      </ol>
    {/if}

    <section class="clock" aria-label="Uhr">
      <div class="big" class:small={!isWork}>{clock}</div>
      <div class="status" aria-live="polite">{paused ? T.paused : statusLine}</div>
    </section>

    {#if rows.length}
      <ol class="round" aria-label="Übungen dieser Runde">
        {#each rows as r (r.entry.id)}
          <li class:focus={r.focus}>
            <button class="rowbtn" onclick={() => ctl.act('focus')} disabled={!canFocus}>
              <span class="dose">{r.dose}</span>
              <span class="name">{r.entry.name}</span>
              {#if r.entry.load}<span class="load">{r.entry.load}</span>{/if}
            </button>
            {#if r.focus && r.entry.cue}<p class="cue">{r.entry.cue}</p>{/if}
          </li>
        {/each}
      </ol>
    {/if}

    <footer class="controls">
      <button class="round-btn" aria-label={paused ? T.continue : T.pause} onclick={togglePause}>
        {#if paused}
          <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor" /></svg>
        {:else}
          <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true"
            ><rect x="6" y="5" width="4" height="14" rx="1.5" fill="currentColor" /><rect x="14" y="5" width="4" height="14" rx="1.5" fill="currentColor" /></svg
          >
        {/if}
      </button>
      <button class="main" onclick={main.run} disabled={main.disabled}>{main.label}</button>
    </footer>

    {#if menuOpen}
      <div class="scrim" role="presentation" onclick={() => (menuOpen = false)}></div>
      <div class="sheet" role="dialog" aria-modal="true" aria-label={T.more}>
        <button class="pill outline" onclick={() => { ctl.act('skip'); menuOpen = false; }}>{T.endModule}</button>
        <button class="pill outline" onclick={() => { ctl.act('finish'); menuOpen = false; }}>{T.finish}</button>
        <button class="pill" onclick={() => (menuOpen = false)}>{T.close}</button>
      </div>
    {/if}
  </main>
{/if}

<style>
  .timer {
    min-height: 100dvh;
    background: var(--t-bg);
    color: var(--t-fg);
    padding: 12px 20px calc(110px + env(safe-area-inset-bottom));
    display: flex;
    flex-direction: column;
    gap: 14px;
    max-width: 640px;
    margin: 0 auto;
  }
  .top {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 16px;
    font-weight: 800;
  }
  .heading {
    flex: 1;
  }
  .meta {
    color: var(--t-fg2);
    font-size: 14px;
  }
  .more {
    width: 48px;
    height: 48px;
    border-radius: 50%;
    display: grid;
    place-items: center;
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
    font-size: 156px;
    line-height: 0.9;
    font-weight: 800;
    font-stretch: 75%;
    letter-spacing: -2px;
  }
  .big.small {
    font-size: 120px;
  }
  .status {
    margin-top: 10px;
    font-size: 16px;
    font-weight: 700;
    color: var(--t-fg2);
    min-height: 1.3em;
  }
  .paused .big {
    opacity: 0.55;
  }
  .round {
    list-style: none;
    margin: 0;
    padding: 8px 16px;
    background: var(--t-card);
    color: var(--t-card-fg);
    border-radius: 24px;
  }
  .round li + li {
    border-top: 1px solid var(--line);
  }
  .round li.focus {
    background: var(--t-hl);
    margin: 0 -12px;
    padding: 0 12px;
    border-radius: 14px;
  }
  .rowbtn {
    width: 100%;
    min-height: 52px;
    display: flex;
    align-items: center;
    gap: 12px;
    text-align: left;
  }
  .rowbtn:disabled {
    cursor: default;
  }
  .dose {
    min-width: 64px;
    font-size: 22px;
    font-weight: 900;
    font-stretch: 75%;
  }
  .focus .dose {
    color: var(--acc-ink);
  }
  .name {
    flex: 1;
    font-size: 18px;
    font-weight: 800;
  }
  .load {
    font-size: 13px;
    color: var(--t-card-fg2);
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
  .main:disabled {
    opacity: 0.4;
    cursor: default;
  }
  .scrim {
    position: fixed;
    inset: 0;
    background: rgba(15, 16, 18, 0.45);
  }
  .sheet {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    max-width: 640px;
    margin: 0 auto;
    background: var(--surf);
    color: var(--ink);
    border-radius: 28px 28px 0 0;
    padding: 20px 20px calc(26px + env(safe-area-inset-bottom));
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
</style>
