<script lang="ts">
import type { ComponentProps, Snippet } from 'svelte';
import { CAL } from '../../i18n/de';
import PrevNext from './PrevNext.svelte';

// Zeile unter einem Titel: Zeitraum, „Zu heute“ und Pfeile. Immer gleich hoch, auch ohne Pfeile (B-303).
interface Props {
  /** Zeitraum, auch in zwei Zeilen. */
  children?: Snippet | undefined;
  /** Fehlt, wenn heute schon zu sehen ist. */
  ontoday?: (() => void) | undefined;
  /** Blättern; der Verlauf zeigt alles auf einer Seite. */
  arrows?: ComponentProps<typeof PrevNext> | undefined;
}
let { children, ontoday, arrows }: Props = $props();
</script>

<div>
  <p class="page-sub">{@render children?.()}</p>
  {#if ontoday}<button class="chip act" onclick={ontoday}>{CAL.toToday}</button>{/if}
  {#if arrows}<PrevNext {...arrows} />{/if}
</div>

<style>
  div {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    min-height: 40px;
  }
  p {
    flex: 1;
    min-width: 0;
  }
</style>
