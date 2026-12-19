<script lang="ts">
import RadioList, { type Choice } from './RadioList.svelte';
import Sheet from './Sheet.svelte';

// Blatt mit einer Wahl aus wenigen Zeilen (Ort-Chip, Ort des Workouts, Equipment je Ort, Gewichtsart). Antippen wählt;
// das Schließen entscheidet der Aufrufer, damit ein Fehler im Blatt stehen bleibt (B-044).
export type { Choice };

interface Props {
  title: string;
  choices: Choice[];
  value: string;
  onchoose: (id: string) => void;
  onclose: () => void;
  hint?: string;
  error?: string;
}
let { title, choices, value, onchoose, onclose, hint, error }: Props = $props();
</script>

<Sheet {title} {onclose}>
  <RadioList label={title} {choices} {value} {onchoose} />
  {#if error}<p class="error" role="alert">{error}</p>{/if}
  {#if hint}<p class="hint">{hint}</p>{/if}
</Sheet>

<style>
  .hint {
    margin: 0;
    font-size: 14px;
    color: var(--ink2);
  }
</style>
