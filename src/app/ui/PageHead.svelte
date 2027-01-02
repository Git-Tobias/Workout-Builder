<script lang="ts">
import { type ComponentProps, type Snippet, tick } from 'svelte';
import Icon from './Icon.svelte';
import SearchField from './SearchField.svelte';
import { gone, stuck } from './stuck';

// Fester Kopf der Tab-Seiten und von Danach (E-346). Er scrollt mit, bis nur noch 56 px stehen; dabei gleitet der Titel klein in
// diese Zeile. Alles bewegt sich nur über `transform`: Darunter springt nichts, und jede Taste gibt es nur einmal.
interface Props {
  title: string;
  /** Was unter dem Titel steht: nichts, eine Zeile, eine Zeile mit Tasten; „done“ ist der Kopf von Danach. */
  kind?: 'plain' | 'line' | 'period' | 'done';
  /** Vor dem Titel. */
  mark?: Snippet;
  /** Neben dem Titel. */
  actions?: Snippet | undefined;
  /** Unter dem Titel; `where` = was in der Liste darunter gerade oben steht. */
  children?: Snippet<[where: string]>;
  /** Suche der Liste darunter: Ist ihr Feld aus dem Bild, klappt eine Lupe es hier auf (E-347). */
  search?: Omit<ComponentProps<typeof SearchField>, 'onclose'> | undefined;
}
let { title, kind = 'plain', mark, actions, children, search }: Props = $props();

/** Abstand der Treffer vom Kopf. */
const GAP = 64;

let page = $state.raw<HTMLElement>();
let where = $state('');
/** Das Suchfeld der Seite ist aus dem Bild. */
let away = $state(false);
let open = $state(false);
let lens = $state<HTMLButtonElement>();
let held = false;

function read(main: HTMLElement, on: boolean) {
  page = main;
  const hits = main.querySelector('[data-hits]');
  const part = [...main.querySelectorAll('.section')].filter(gone).at(-1);
  where = (on && (gone(hits) ? hits : part)?.textContent) || '';
  away = on && gone(main.querySelector('.search:not(.slim)'));
  if (!away) open = false;
  // Erst oben, sonst spränge die Seite beim Hinaufscrollen.
  if (held && !open && scrollY <= 0) {
    main.style.minHeight = '';
    held = false;
  }
}

/** Hält die Stelle `y`, auch wenn die Treffer den Bildschirm nicht füllen: Sonst rutschte das Feld unter dem Finger weg. */
function hold(y: number) {
  if (!page) return;
  held = true;
  page.style.minHeight = `calc(100dvh + ${Math.ceil(y)}px)`;
  scrollTo(0, y);
}

function unfold() {
  open = true;
  hold(scrollY);
}
/** Die Treffer beginnen gleich unter dem Feld, egal wie weit man in der Liste war. */
async function find(text: string) {
  search?.oninput(text);
  await tick();
  const first = page?.querySelector('[data-hits]')?.parentElement;
  if (open && first) hold(scrollY + first.getBoundingClientRect().top - GAP);
}
async function close(byKey: boolean) {
  search?.oninput('');
  open = false;
  await tick();
  if (byKey) lens?.focus({ preventScroll: true });
}
</script>

<div class={['phead', kind, { open, named: where && !children }]} {@attach stuck(read)}>
  <div class="content" inert={open}>
    <div class="row">
      <h1 class={{ 'page-title': kind !== 'done' }}>{@render mark?.()}{title}</h1>
      {@render actions?.()}
    </div>
    {#if children}{@render children(where)}{:else}<p class={['where', { beside: actions }]} aria-hidden="true">{where}</p>{/if}
    {#if search}
      <button bind:this={lens} class={['lens', { away, beside: actions }]} aria-label={search.label} onclick={unfold}>
        <Icon name="search" />
      </button>
    {/if}
  </div>
  {#if open && search}<div class="field"><SearchField {...search} oninput={find} onclose={close} /></div>{/if}
</div>

<style>
  /* `--up`: so weit scrollt der Kopf mit. `--y`, `--s`: wohin der Titel dabei gleitet und wie klein er wird. */
  .phead {
    --s: 0.45;
    position: sticky;
    z-index: 4;
    top: calc(-1px * var(--up));
    margin: -24px calc(-1 * var(--edge)) -8px;
    padding: 24px var(--edge) 8px;
    background: var(--bg);
  }
  .plain {
    --up: 18;
    --y: 12.5px;
  }
  .line {
    --up: 47;
    --y: 31px;
  }
  .period {
    --up: 58;
    --y: 42px;
  }
  /* Zwei Zeilen unter dem Titel, die auch fest beide bleiben (Fortschritt, E-349): Alles rückt enger zusammen. */
  .period:has(:global(.days)) {
    --y: 37px;
  }
  .done {
    --up: 53;
    --y: 31px;
    --s: 0.6;
  }
  .row {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
  }
  .done .row {
    align-items: center;
    gap: 12px;
    min-height: 48px;
  }
  h1 {
    flex: none;
    width: max-content;
    white-space: nowrap;
    transform-origin: 0 0;
  }
  .done h1 {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  :is(.line, .done) .content > :global(p) {
    margin-top: 12px;
    line-height: 17px;
  }
  .period :global(.page-sub) {
    transform-origin: 0 0;
    line-height: 17px;
  }
  .where {
    position: absolute;
    /* Bis vor die Lupe (B-348). */
    inset: auto calc(var(--edge) + 48px) 12px var(--edge);
    margin: 0;
    font-size: 13px;
    line-height: 16px;
    color: var(--ink2);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    opacity: 0;
  }
  .where.beside {
    right: calc(var(--edge) + 96px);
  }
  .named .where {
    opacity: 1;
  }
  .named h1 {
    translate: 0 -9px;
  }

  /* Oben angekommen. Wo der Browser es nicht ans Scrollen binden kann oder sich nichts bewegen soll, springt es hierher. */
  .phead:global([data-stuck]) h1 {
    transform: translateY(var(--y)) scale(var(--s));
  }
  /* Die Taste neben „Geschafft“ rückt in die Mitte der Zeile, der Name endet vor ihr (B-347). */
  .done:global([data-stuck]) .row > :global(button) {
    transform: translateY(33px);
  }
  .done:global([data-stuck]) .row:has(> :global(button)) + :global(p) {
    margin-right: 132px;
  }
  .period:global([data-stuck]) :global(.page-sub) {
    transform: translateY(10px);
  }
  .period:global([data-stuck]) :global(.page-sub:has(.atp)) {
    transform: translateY(19px);
  }
  .period:global([data-stuck]) :global(.page-sub:has(.days)) {
    transform: translateY(11px) scale(0.93);
  }
  /* Die zweite Angabe passt nicht in die schmale Zeile. */
  .period:global([data-stuck]) :global(.page-sub > .atp) {
    opacity: 0;
  }
  @supports (animation-timeline: scroll()) {
    @media (prefers-reduced-motion: no-preference) {
      h1,
      .done .row > :global(button),
      .period :global(.page-sub),
      .period :global(.page-sub > .atp) {
        animation: glide linear both;
        animation-timeline: scroll(root);
        animation-range: 0px calc(1px * var(--up));
      }
      .done .row > :global(button) {
        animation-name: sink-key;
      }
      .period :global(.page-sub) {
        animation-name: sink;
      }
      .period :global(.page-sub:has(.atp)) {
        animation-name: sink-two;
      }
      .period :global(.page-sub:has(.days)) {
        animation-name: sink-both;
      }
      .period :global(.page-sub > .atp) {
        animation-name: vanish;
        animation-range-end: calc(0.5px * var(--up));
      }
      /* Nichts zu scrollen: Der Kopf steht groß da (B-349). */
      .phead:global([data-flat]) :is(h1, :global(p), :global(p > span), :global(button)) {
        animation: none !important;
      }
    }
  }
  /* Zuerst schrumpfen, dann ankommen: So läuft ein langer Monat nicht in „Zu heute“. */
  @keyframes glide {
    55% {
      transform: translateY(calc(0.5 * var(--y))) scale(calc(var(--s) + 0.1));
    }
    to {
      transform: translateY(var(--y)) scale(var(--s));
    }
  }
  @keyframes sink-key {
    to {
      transform: translateY(33px);
    }
  }
  @keyframes sink {
    to {
      transform: translateY(10px);
    }
  }
  @keyframes sink-two {
    to {
      transform: translateY(19px);
    }
  }
  @keyframes sink-both {
    to {
      transform: translateY(11px) scale(0.93);
    }
  }
  @keyframes vanish {
    to {
      opacity: 0;
    }
  }

  /* Aussehen wie die Pfeile daneben (PrevNext). */
  .lens {
    position: absolute;
    right: var(--edge);
    bottom: 8px;
    width: 40px;
    height: 40px;
    padding: 0;
    display: grid;
    place-items: center;
    border-radius: 50%;
    border: 1.5px solid var(--line2);
    background: var(--surf);
    visibility: hidden;
    opacity: 0;
    scale: 0.8;
  }
  .lens::after {
    content: "";
    position: absolute;
    inset: -4px;
  }
  .lens.beside {
    right: calc(var(--edge) + 48px);
  }
  .away {
    visibility: visible;
    opacity: 1;
    scale: 1;
  }
  .open .content {
    opacity: 0;
  }
  .field {
    position: absolute;
    inset: auto var(--edge) 8px;
  }
  @media (prefers-reduced-motion: no-preference) {
    .where,
    .lens,
    .content,
    h1 {
      transition: 0.15s ease-out;
      transition-property: opacity, scale, translate, visibility;
    }
    .field {
      animation: unfold 0.2s ease-out;
    }
  }
  /* Aus der Lupe nach links. */
  @keyframes unfold {
    from {
      clip-path: inset(0 0 0 calc(100% - 88px) round 20px);
      opacity: 0.4;
    }
    to {
      clip-path: inset(0 0 0 0 round 20px);
    }
  }
</style>
