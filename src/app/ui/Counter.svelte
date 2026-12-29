<script lang="ts">
import NumberField from './NumberField.svelte';
import type { NumberFormat } from './number-format';
import StepButton from './StepButton.svelte';

// − Zahl +: die Zahl lässt sich immer auch antippen und eintippen (E-184, E-320). Steckt in jedem Zähler der App.
interface Props {
  /** Was gezählt wird, für die Ansage. */
  label: string;
  /** Name des Feldes, wenn er anders lauten soll als an den Tasten. */
  field?: string;
  /** Fehlt, solange nichts eingetragen ist („–“). */
  value: number | undefined;
  /** `value` ist nur geschätzt; dieselbe Zahl eingetippt zählt dann auch (B-246). */
  guessed?: boolean;
  step: number;
  min: number;
  max: number;
  /** Nur ganze Zahlen; ohne Angabe, wenn der Schritt eine ist. */
  whole?: boolean;
  /** Feste Stufen statt `step`, aufsteigend: − und + springen zur nächsten (Gewichte am Ort). */
  stops?: readonly number[] | undefined;
  /** Andere Schreibweise als eine Zahl: „2:05“, „BW + 10 kg“. */
  format?: NumberFormat | undefined;
  /** `small`: höchstens zwei Ziffern · `wide`: mit Text · `result`: das Ergebnis selbst. */
  size?: 'small' | 'wide' | 'result' | undefined;
  /** Speichert es erst noch, kommt ein Promise zurück; `false` darin heißt: nicht geklappt. */
  onchange: (v: number) => unknown;
}
let {
  label,
  field = label,
  value,
  guessed = false,
  step,
  min,
  max,
  whole = Number.isInteger(step),
  stops,
  format,
  size,
  onchange,
}: Props = $props();

/** Unterwegs in die Datenbank: Bis die neue Zahl zurückkommt, rechnet der nächste Tipp schon mit ihr (B-316). */
let sent = $state<number | undefined>();
const shown = $derived(sent ?? value);
$effect(() => {
  if (sent === value) sent = undefined;
});

function set(v: number) {
  const before = value;
  const saved = onchange(v);
  if (!(saved instanceof Promise) || value !== before) return;
  sent = v;
  const undo = () => {
    if (sent === v) sent = undefined;
  };
  saved.then((ok) => ok === false && undo(), undo);
}

// Zum nächsten vollen Schritt: 225 m wird mit + zu 230, nicht zu 240 (eingetippte Werte liegen auch dazwischen).
const EPS = 1e-6;
const at = $derived(shown ?? 0);
const next = (by: -1 | 1): number => {
  if (stops?.length) return (by > 0 ? stops.find((x) => x > at + EPS) : [...stops].reverse().find((x) => x < at - EPS)) ?? at;
  const n = by > 0 ? Math.floor(at / step + EPS) + 1 : Math.ceil(at / step - EPS) - 1;
  return Math.min(max, Math.max(min, n * step));
};
</script>

<span class="ctl">
  <StepButton {label} dir="less" disabled={next(-1) >= at} onclick={() => set(next(-1))} />
  <NumberField label={field} value={shown} {guessed} {min} {max} {whole} {format} {size} onchange={set} />
  <StepButton {label} dir="more" disabled={next(1) <= at} onclick={() => set(next(1))} />
</span>

<style>
  .ctl {
    display: flex;
    align-items: center;
    gap: 8px;
  }
</style>
