<script lang="ts">
import type { Mark } from '../core/calendar/week';

// Zeichen eines Tages im Kalender: je Workout eines, gefüllt = gemacht, leer = geplant; Verpasstes hat keins (B-311). Nur Bild.
interface Props {
  marks: readonly Mark[];
  /** Balken im Monat statt Punkte in der Woche. */
  wide?: boolean;
}
let { marks, wide = false }: Props = $props();
</script>

<span class={['marks', { wide }]} aria-hidden="true">{#each marks as m, i (i)}<i class={m}></i>{/each}</span>

<style>
  .marks {
    align-self: stretch;
    display: flex;
    justify-content: center;
    gap: 3px;
    height: 8px;
    padding: 0 3px;
  }
  /* Bei vielen an einem Tag werden sie schmaler, keines fällt weg. */
  i {
    flex: 0 1 8px;
    border-radius: 4px;
  }
  .wide {
    height: 5px;
  }
  .wide i {
    flex-basis: 18px;
  }
  .done {
    background: var(--acc);
  }
  .planned {
    box-shadow: inset 0 0 0 2px var(--acc);
  }
  .wide .planned {
    box-shadow: inset 0 0 0 1.5px var(--acc);
  }
</style>
