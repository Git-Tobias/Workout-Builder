<script lang="ts">
import { onDestroy, type Snippet } from 'svelte';
import { type Layer, router } from '../router.svelte';

// Blatt von unten (E-100 „Auswählen, wo es wirkt“). Schließt mit Tipp daneben, Wischen nach unten am Kopf (E-221), Escape oder Zurück (E-190).
// Die Seite darunter steht so lange fest (theme.css).
interface Props {
  title: string;
  onclose: () => void;
  children: Snippet;
}
let { title, onclose, children }: Props = $props();

const layer: Layer = { close: () => onclose() };
onDestroy(router.open(layer));

/** Liegt ein Blatt über diesem, schließt Escape nur das obere. */
function onkey(e: KeyboardEvent) {
  if (e.key === 'Escape' && router.isTop(layer)) onclose();
}

/** So weit ziehen schließt; ein schneller Wisch (px je ms) schon ab `FLICK_PX`. */
const CLOSE_PX = 80;
const FLICK_PX = 20;
const FLICK_SPEED = 0.5;
const FLICK_MS = 80;

let sheet: HTMLElement;
/** Wo der Finger den Kopf gefasst hat. */
let grab: number | undefined = $state();
let pulled = $state(0);
/** Tempo der letzten Bewegung und wann sie war: Wer vor dem Loslassen stehen bleibt, wischt nicht mehr. */
let speed = 0;
let movedAt = 0;

function ongrab(e: PointerEvent & { currentTarget: HTMLElement }) {
  if (!e.isPrimary || e.button) return;
  e.currentTarget.setPointerCapture(e.pointerId);
  grab = e.clientY;
  speed = 0;
  movedAt = e.timeStamp;
}

function onpull(e: PointerEvent) {
  if (grab === undefined || !e.isPrimary) return;
  const next = Math.max(0, e.clientY - grab);
  speed = (next - pulled) / Math.max(1, e.timeStamp - movedAt);
  movedAt = e.timeStamp;
  pulled = next;
}

async function onrelease(e: PointerEvent) {
  if (grab === undefined || !e.isPrimary) return;
  const flick = pulled > FLICK_PX && speed > FLICK_SPEED && e.timeStamp - movedAt < FLICK_MS;
  grab = undefined;
  if (e.type === 'pointerup' && (pulled > CLOSE_PX || flick)) {
    const duration = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 150;
    await sheet.animate({ transform: 'translateY(100%)' }, { duration, easing: 'ease-out' }).finished;
    if (router.isTop(layer)) onclose();
  }
  pulled = 0;
}
</script>

<svelte:window onkeydown={onkey} />
<div class="scrim" role="presentation" onclick={onclose}></div>
<div
  bind:this={sheet}
  class={['sheet', { held: grab !== undefined }]}
  role="dialog"
  aria-modal="true"
  aria-label={title}
  style:transform={pulled ? `translateY(${pulled}px)` : null}
>
  <!-- Wischen ist nur eine Abkürzung: Tipp daneben, Escape und Zurück tun dasselbe. -->
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div class="head" onpointerdown={ongrab} onpointermove={onpull} onpointerup={onrelease} onpointercancel={onrelease}>
    <span class="grip" aria-hidden="true"></span>
    <h2>{title}</h2>
  </div>
  {@render children()}
</div>

<style>
  .scrim {
    position: fixed;
    inset: 0;
    z-index: 20;
    background: rgba(15, 16, 18, 0.45);
    touch-action: none;
  }
  .sheet {
    position: fixed;
    inset: auto 0 0 0;
    z-index: 21;
    max-width: 560px;
    margin: 0 auto;
    max-height: 90dvh;
    overflow-y: auto;
    overscroll-behavior: contain;
    scroll-padding-top: 60px;
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 0 20px calc(20px + env(safe-area-inset-bottom));
    border-radius: 28px 28px 0 0;
    background: var(--surf);
    color: var(--ink);
    transition: transform 0.15s ease-out;
  }
  .held {
    transition: none;
  }
  /* Im Blatt scrollt das Blatt, nicht der Inhalt: nichts darf schrumpfen (sonst werden Chip-Reihen abgeschnitten). */
  .sheet > :global(*) {
    flex-shrink: 0;
  }
  /* Bleibt oben stehen, damit man das Blatt auch gescrollt fassen kann; der Abstand zum Inhalt gehört mit zur Fläche. */
  .head {
    position: sticky;
    top: 0;
    z-index: 2;
    margin: 0 -20px -12px;
    padding: 8px 20px 12px;
    background: var(--surf);
    touch-action: none;
    cursor: grab;
  }
  .held .head {
    cursor: grabbing;
  }
  .grip {
    display: block;
    margin: 0 auto 12px;
    width: 40px;
    height: 4px;
    border-radius: 2px;
    background: var(--line2);
  }
  h2 {
    margin: 0;
    font-size: 18px;
    font-weight: 750;
  }
  @media (prefers-reduced-motion: reduce) {
    .sheet {
      transition: none;
    }
  }
</style>
