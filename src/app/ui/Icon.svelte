<script lang="ts" module>
// Bediensymbole der ganzen App (E-178): eine Form je Bedeutung, eine Strichstärke. Equipment-Bilder: GearIcon.
const PATHS = {
  plus: 'M12 5v14M5 12h14',
  close: 'M6 6l12 12M18 6 6 18',
  left: 'm15 5-7 7 7 7',
  right: 'm9 5 7 7-7 7',
  down: 'm6 9 6 6 6-6',
  check: 'm5 12.5 4.5 4.5L19 7.5',
  play: 'M8 5v14l11-7z',
  undo: 'M9 14 4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11',
  redo: 'm15 14 5-5-5-5M20 9H9.5a5.5 5.5 0 0 0 0 11H13',
  search: 'M17 11a6 6 0 1 1-12 0a6 6 0 1 1 12 0M16 16l4 4',
  calendar: 'M7 5.5h10a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3v-8a3 3 0 0 1 3-3zM4 10h16M9 3.5v4M15 3.5v4',
  lines: 'M5 6h14M5 11h14M5 16h9',
} as const;
export type IconName = keyof typeof PATHS;
</script>

<script lang="ts">
interface Props {
  name: IconName;
  size?: number;
}
let { name, size = 20 }: Props = $props();
</script>

<svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
  {#if name === 'play'}
    <path d={PATHS.play} fill="currentColor" />
  {:else}
    <path d={PATHS[name]} fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
  {/if}
</svg>
