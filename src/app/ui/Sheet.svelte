<script lang="ts">
import { onDestroy, onMount, type Snippet } from 'svelte';
import { type Layer, router } from '../router.svelte';
import { Drag } from './drag';
import { leave } from './leave';
import { noMomentum } from './momentum';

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

/** Der Fokus geht ins Blatt, bei nur einem Feld gleich hinein, und danach zurück auf die Taste davor (E-248). */
const before = document.activeElement;
onMount(() => (sheet.querySelector<HTMLElement>('[autofocus]') ?? sheet).focus({ preventScroll: true }));
onDestroy(() => {
  if (document.activeElement === document.body && before instanceof HTMLElement) before.focus({ preventScroll: true });
});

/** Liegt ein Blatt über diesem, gelten Escape und Tab nur im oberen. */
function onkey(e: KeyboardEvent) {
  if (!router.isTop(layer)) return;
  if (e.key === 'Escape') onclose();
  if (e.key === 'Tab') keepInside(e);
}

/** Tab kreist im Blatt: Die Seite darunter ist nicht bedienbar. */
function keepInside(e: KeyboardEvent) {
  const stops = [...sheet.querySelectorAll<HTMLElement>('a[href], button, input, select, textarea, iframe, [tabindex]')].filter(
    (el) => el.tabIndex >= 0 && !el.matches(':disabled') && el.checkVisibility(),
  );
  const [first, last] = [stops[0], stops.at(-1)];
  const at = document.activeElement;
  if (at !== (e.shiftKey ? first : last) && at !== sheet && sheet.contains(at)) return;
  e.preventDefault();
  (e.shiftKey ? last : first)?.focus();
}

/** Aus einem fremden Rahmen (YouTube) kommt kein Tastendruck an: Landet der Fokus hinter dem Blatt, holt es ihn zurück (B-304). */
function onfocusin(e: FocusEvent) {
  if (router.isTop(layer) && e.target instanceof Node && !sheet.contains(e.target)) sheet.focus({ preventScroll: true });
}

const CLOSE_PX = 80;

let sheet: HTMLElement;
/** Der Finger am Kopf. */
let drag = $state.raw<Drag | undefined>();
let pulled = $state(0);
/** Wie weit das Blatt schon hinaus ist, 0 bis 1: So weit ist auch der Hintergrund wieder hell. */
let out = $state(0);

function pull(px: number) {
  pulled = Math.max(0, px);
  out = Math.min(1, pulled / sheet.offsetHeight);
}

function ongrab(e: PointerEvent & { currentTarget: HTMLElement }) {
  if (!e.isPrimary || e.button) return;
  e.currentTarget.setPointerCapture(e.pointerId);
  drag = new Drag(e.clientY, e.timeStamp);
}

function onpull(e: PointerEvent) {
  if (!drag || !e.isPrimary) return;
  drag.move(e.clientY, e.timeStamp);
  pull(drag.distance);
}

function onrelease(e: PointerEvent) {
  if (!drag || !e.isPrimary) return;
  const close = e.type === 'pointerup' && pulled > 0 && drag.counts(e.timeStamp, CLOSE_PX);
  drag = undefined;
  if (close) onclose();
  else pull(0);
}
</script>

<svelte:window onkeydown={onkey} {onfocusin} />
<div
  class={['scrim', { held: drag }]}
  role="presentation"
  onclick={onclose}
  style:opacity={out ? 1 - out : null}
  {@attach leave({ opacity: 0 })}
  {@attach noMomentum()}
></div>
<div
  bind:this={sheet}
  class={['sheet', { held: drag }]}
  role="dialog"
  aria-modal="true"
  aria-label={title}
  tabindex="-1"
  style:transform={pulled ? `translateY(${pulled}px)` : null}
  {@attach leave({ transform: 'translateY(100%)' })}
>
  <!-- Wischen ist nur eine Abkürzung: Tipp daneben, Escape und Zurück tun dasselbe. -->
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div class="head" onpointerdown={ongrab} onpointermove={onpull} onpointerup={onrelease} onpointercancel={onrelease} {@attach noMomentum()}>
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
    outline: none;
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
  @media (prefers-reduced-motion: no-preference) {
    .scrim {
      animation: appear 0.2s ease-out;
    }
    .sheet {
      animation: rise 0.2s ease-out;
    }
    .sheet:not(.held),
    .scrim:not(.held) {
      transition: 0.15s ease-out;
      transition-property: transform, opacity;
    }
  }
</style>
