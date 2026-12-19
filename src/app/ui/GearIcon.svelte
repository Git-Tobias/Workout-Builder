<script lang="ts" module>
import type { Icon } from '../../core/equipment/catalog';

// Eigene Linien-Symbole je Equipment (E-151, Vorbild Liftosaur), 24er-Raster, Strich 1,8.
const PATHS: Record<Icon, string> = {
  kettlebell: 'M9 9V7.2a3 3 0 0 1 6 0V9M17.5 14.5a5.5 5.5 0 1 1-11 0a5.5 5.5 0 1 1 11 0',
  dumbbell: 'M2.5 10v4M21.5 10v4M6 7v10M18 7v10M6 12h12',
  barbell: 'M2 12h20M5 8.5v7M8 6v12M16 6v12M19 8.5v7',
  plates: 'M21 12a9 9 0 1 1-18 0a9 9 0 1 1 18 0M14.2 12a2.2 2.2 0 1 1-4.4 0a2.2 2.2 0 1 1 4.4 0',
  pullupBar: 'M3 5h18M6 5v15M18 5v15M9.5 5v4M14.5 5v4',
  rings: 'M8 3v7M16 3v7M12 14.5a4 4 0 1 1-8 0a4 4 0 1 1 8 0M20 14.5a4 4 0 1 1-8 0a4 4 0 1 1 8 0',
  jumpRope: 'M5 4v5M19 4v5M5 9c0 12 14 12 14 0',
  box: 'M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8',
  wallBall: 'M20.5 12a8.5 8.5 0 1 1-17 0a8.5 8.5 0 1 1 17 0M4 10c5 2 11 2 16 0M6 18c3-4 9-4 12 0',
  medBall: 'M20.5 12a8.5 8.5 0 1 1-17 0a8.5 8.5 0 1 1 17 0M12 3.5v17M3.5 12h17',
  sandbag: 'M5 8h14a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2zM9 8V6h6v2',
  climbingRope: 'M12 2v20M9 6c2 1 4 1 6 0M9 11c2 1 4 1 6 0M9 16c2 1 4 1 6 0',
  ghd: 'M3 19l5-7h8l3-4M8 12v7M16 12v7M17 8h4',
  parallettes: 'M3 18h7M14 18h7M4 18v-6h5v6M15 18v-6h5v6',
  rower: 'M9 14a3 3 0 1 1-6 0a3 3 0 1 1 6 0M3 20h18M9 14h11M14 14l-3-5H8',
  airbike: 'M10 16a4 4 0 1 1-8 0a4 4 0 1 1 8 0M21 17a3 3 0 1 1-6 0a3 3 0 1 1 6 0M6 16l5-8 7 9M11 8h3M9 4l2 4',
  skiErg: 'M8 21V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v16M6 21h12M10 7l-4 6M14 7l4 6',
  bikeErg: 'M10 17a4 4 0 1 1-8 0a4 4 0 1 1 8 0M6 17l4-7h6l2 7M16 10l1-4h3M10 10l-1-3H7',
  runSurface: 'M7 21l3-18M17 21l-3-18M12 6v2M12 11v2M12 16v2',
  treadmill: 'M3 18h15l3-3M5 18v2M16 18v2M15 15l2-10h3',
  loadingPin: 'M12 2v20M8 8h8M8 12h8M8 16h8',
  vest: 'M8 3l4 3 4-3 3 4v14H5V7zM12 6v15M9 13h6',
  dipBelt: 'M3 9c3 3 15 3 18 0M12 11v5M9 16h6v5H9z',
  backpack: 'M7 8a5 5 0 0 1 10 0v12H7zM9 3h6M9 14h6v6H9z',
  band: 'M4 12c0-4 4-6 8-6s8 2 8 6-4 6-8 6-8-2-8-6zM7 12c0-2 2-3 5-3s5 1 5 3',
  generic: 'M3 12V4h8l10 10-8 8zM8.5 8.5h.01',
};
</script>

<script lang="ts">
interface Props {
  icon: Icon;
  size?: number;
}
let { icon, size = 24 }: Props = $props();
</script>

<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"
  ><path d={PATHS[icon]} /></svg
>
