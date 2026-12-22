<script lang="ts">
import { GLYPHS, type IconName, SOLID } from './icons';

// Das eine Symbol-Bauteil der App (E-191). Vier Größen: 16 im Text, 20 in Zeilen und Tasten, 24 für Equipment und
// Navigation, 28 für Titel und große Tasten. Nur Bild: Die Beschriftung steht immer daneben oder als aria-label.
interface Props {
  name: IconName;
  size?: 16 | 20 | 24 | 28;
  /** Gefüllt, z. B. ein vergebener Stern (E-192). */
  filled?: boolean;
}
let { name, size = 20, filled = false }: Props = $props();
</script>

<svg
  width={size}
  height={size}
  viewBox="0 0 24 24"
  fill={filled || SOLID.has(name) ? 'currentColor' : 'none'}
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"><path d={GLYPHS[name]} /></svg
>

<style>
  svg {
    flex: none;
  }
</style>
