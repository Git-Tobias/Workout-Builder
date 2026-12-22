<script lang="ts">
import { DA } from '../../i18n/de';

// Vergebene Sterne nur zum Lesen; Auswahl: ui/Stars. Leer als Umriss, damit es nicht an der Farbe hängt.
interface Props {
  value: number;
  big?: boolean;
}
let { value, big = false }: Props = $props();
</script>

<span class="stars" class:big role="img" aria-label={DA.starsOf(value)}>{'★'.repeat(value)}<i>{'☆'.repeat(5 - value)}</i></span>

<style>
  .stars {
    font-size: 14px;
    line-height: 1;
    letter-spacing: 1px;
    white-space: nowrap;
    color: var(--acc-ink);
  }
  .big {
    font-size: 22px;
    letter-spacing: 3px;
  }
  i {
    font-style: normal;
    color: var(--ink2);
  }
</style>
