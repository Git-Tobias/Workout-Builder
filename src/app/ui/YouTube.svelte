<script lang="ts">
import { type Video, videoLink } from '../../core/library/video';
import { EX } from '../../i18n/de';
import Icon from './Icon.svelte';
import type { IconName } from './icons';

// YouTube-Video (E-305): Bis zum Antippen eine eigene Fläche, damit die App vorher nichts von YouTube lädt und auch ohne Netz
// vollständig aussieht. Erst der Tipp holt den Player, die einzige fremde Adresse der App (vite.config.ts).
interface Props {
  video: Video;
  /** Name der Übung. */
  name: string;
  figure: IconName;
}
let { video, name, figure }: Props = $props();

let status = $state<'idle' | 'playing' | 'offline'>('idle');
const src = $derived(
  `https://www.youtube-nocookie.com/embed/${video.id}?autoplay=1&playsinline=1&rel=0${video.start ? `&start=${video.start}` : ''}`,
);
const play = () => (status = navigator.onLine ? 'playing' : 'offline');
</script>

{#if status === 'playing'}
  <!-- Der Fokus steht vor dem Player, nicht darin: Dort käme Escape nicht mehr bei der App an (B-304). -->
  <div tabindex="-1" {@attach (el) => el.focus({ preventScroll: true })}>
    <!-- Ohne Absender zeigt YouTube nur „Fehler 153“. -->
    <iframe
      {src}
      title={EX.videoOf(name)}
      allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
      referrerpolicy="strict-origin-when-cross-origin"
    ></iframe>
  </div>
  <!-- Manche Videos dürfen nur bei YouTube laufen. -->
  <a class="chip act" href={videoLink(video)} target="_blank" rel="noopener">{EX.videoOpen}</a>
{:else}
  <button class="tile" aria-label={EX.videoOf(name)} onclick={play}>
    <span class="figure"><Icon name={figure} size={28} /></span>
    <span class="play"><Icon name="play" size={28} /></span>
    <span class="source">{EX.videoSource}</span>
  </button>
  {#if status === 'offline'}<p class="callout" role="status">{EX.videoOffline}</p>{/if}
{/if}

<style>
  iframe,
  .tile {
    position: relative;
    display: block;
    width: 100%;
    aspect-ratio: 16 / 9;
    padding: 0;
    border: 0;
    border-radius: var(--r-inner);
    overflow: hidden;
  }
  iframe {
    background: #0f1012;
  }
  .tile {
    background: var(--acc-soft);
    color: var(--acc-ink);
  }
  .figure {
    position: absolute;
    inset: 0 7% 0 auto;
    display: grid;
    align-items: center;
    opacity: 0.3;
  }
  .figure :global(svg) {
    width: auto;
    height: 58%;
  }
  .play {
    position: absolute;
    inset: 0;
    margin: auto;
    width: 64px;
    height: 64px;
    display: grid;
    place-items: center;
    border-radius: 50%;
    background: var(--acc);
    color: var(--on-acc);
  }
  .source {
    position: absolute;
    left: 14px;
    bottom: 12px;
    font-size: 13px;
    font-weight: 700;
  }
  a {
    align-self: flex-start;
    text-decoration: none;
  }
</style>
