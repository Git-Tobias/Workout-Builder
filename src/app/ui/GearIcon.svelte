<script lang="ts" module>
import type { Icon } from '../../core/equipment/location';

// Eigene Linien-Symbole je Equipment (E-151, überarbeitet E-154, Vorbild Liftosaur), 24er-Raster, Strich 1,8.
/** Dazu zwei Zeichen, die für eigenes Equipment nicht wählbar sind: Körpergewicht und „Keins“ (E-170, E-173). */
export type Glyph = Icon | 'body' | 'none';
const PATHS: Record<Glyph, string> = {
  none: 'M20 12a8 8 0 1 1-16 0a8 8 0 1 1 16 0M6.5 6.5l11 11',
  body: 'M14.5 5a2.5 2.5 0 1 1-5 0a2.5 2.5 0 1 1 5 0M5 10.5h14M9 10.5V21M15 10.5V21M9 15.5h6',
  kettlebell: 'M9 9V7.2a3 3 0 0 1 6 0V9M17.5 14.5a5.5 5.5 0 1 1-11 0a5.5 5.5 0 1 1 11 0',
  dumbbell: 'M2.5 10v4M21.5 10v4M6 7v10M18 7v10M6 12h12',
  barbell: 'M2 12h20M5 8.5v7M8 6v12M16 6v12M19 8.5v7',
  plates: 'M21 12a9 9 0 1 1-18 0a9 9 0 1 1 18 0M14.2 12a2.2 2.2 0 1 1-4.4 0a2.2 2.2 0 1 1 4.4 0',
  pullupBar: 'M3 5h18M6 5v15M18 5v15M9.5 5v4M14.5 5v4',
  rings: 'M8 3v7M16 3v7M12 14.5a4 4 0 1 1-8 0a4 4 0 1 1 8 0M20 14.5a4 4 0 1 1-8 0a4 4 0 1 1 8 0',
  jumpRope: 'M4 3h2.5v6H4zM17.5 3H20v6h-2.5zM5.25 9c0 13 13.5 13 13.5 0',
  box: 'M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8',
  wallBall: 'M20.5 12a8.5 8.5 0 1 1-17 0a8.5 8.5 0 1 1 17 0M4 10c5 2 11 2 16 0M6 18c3-4 9-4 12 0',
  medBall: 'M20.5 12a8.5 8.5 0 1 1-17 0a8.5 8.5 0 1 1 17 0M12 3.5v17M3.5 12h17',
  slamBall: 'M20.5 12a8.5 8.5 0 1 1-17 0a8.5 8.5 0 1 1 17 0M6 6l12 12M18 6L6 18',
  sled: 'M2 19h16a3 3 0 0 0 3-3M5 19v-4h11v4M8 15V6M13 15V6M6 6h4M11 6h4',
  bench: 'M3 10h18v3H3zM6 13v7M18 13v7M10 20h4M12 13v7',
  rack: 'M5 3v18M19 3v18M3 21h4M17 21h4M5 9h3M16 9h3M2 7.5h20',
  sandbag: 'M4 9h16v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM8 9V6.5a1.5 1.5 0 0 1 3 0V9M13 9V6.5a1.5 1.5 0 0 1 3 0V9M4 14h16',
  climbingRope: 'M8 3h8M12 3v3M12 6c-2.5 2 2.5 4 0 6s2.5 4 0 6s1.5 2.5 0 4',
  ghd: 'M3 20h18M6 20l3.5-7M17 20v-7M7 13h12M14 9.5h5a1.5 1.5 0 0 1 0 3h-5a1.5 1.5 0 0 1 0-3M20.5 6.5a1.5 1.5 0 1 1-3 0a1.5 1.5 0 1 1 3 0',
  parallettes: 'M3 18h7M14 18h7M4 18v-6h5v6M15 18v-6h5v6',
  dipBar: 'M4 8h6M14 8h6M6 8v13M18 8v13M3 21h6M15 21h6',
  rower: 'M9 13.5a3.5 3.5 0 1 1-7 0a3.5 3.5 0 1 1 7 0M2 20h20M5.5 17v3M9 13.5h12v6.5M13 10.5h4v3M5.5 13.5h.01',
  airbike: 'M12 14.5a5 5 0 1 1-10 0a5 5 0 1 1 10 0M7 9.5v10M2 14.5h10M7 14.5l7-8M12 4.5l2 2M14 6.5l4 13M16 9.5h4',
  skiErg: 'M12 2.5v18.5M8 21h8M9 2.5h6M10.5 4l-3.5 9M13.5 4l3.5 9M5.5 13h3M15.5 13h3',
  bikeErg: 'M21 15.5a4 4 0 1 1-8 0a4 4 0 1 1 8 0M17 15.5L11 8M8 8h5M17 15.5H7L4 20M3 20h6M11 8l-3 7.5',
  runSurface: 'M7 21l3-18M17 21l-3-18M12 6v2M12 11v2M12 16v2',
  treadmill: 'M3 18h15l3-3M5 18v2M16 18v2M15 15l2-10h3',
  loadingPin: 'M12 2.5V18M7 18h10M8 21h8M7 8h10v3H7zM7 12h10v3H7z',
  vest: 'M8 3l4 3 4-3 3 4v14H5V7zM12 6v15M9 13h6',
  dipBelt: 'M3 9c3 3 15 3 18 0M12 11v5M9 16h6v5H9z',
  backpack: 'M7 8a5 5 0 0 1 10 0v12H7zM9 3h6M9 14h6v6H9z',
  band: 'M4 12c0-4 4-6 8-6s8 2 8 6-4 6-8 6-8-2-8-6zM7 12c0-2 2-3 5-3s5 1 5 3',
  generic: 'M3 12V4h8l10 10-8 8zM8.5 8.5h.01',
};
</script>

<script lang="ts">
interface Props {
  icon: Glyph;
  size?: number;
}
let { icon, size = 24 }: Props = $props();
</script>

<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"
  ><path d={PATHS[icon]} /></svg
>
