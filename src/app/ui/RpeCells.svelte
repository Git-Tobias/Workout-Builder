<script lang="ts">
import { TARGET_RPES } from '../../core/timer/model';
import { EASY_RPES, RPES } from '../../core/workout/review';
import { DA, rpeText } from '../../i18n/de';
import { radios } from './radios';

// RPE als 6 runde Tasten „≤5 … 10“ statt eines dünnen Reglers (E-145): leicht zu treffen, die Ziel-RPE
// ist umrandet und darunter beschriftet. Nicht angetippt = kein Wert.
// Im Editor wählt dieselbe Reihe die Ziel-RPE (E-211): 6 bis 10, davor „Ohne“.
interface Props {
  label: string;
  value: number | undefined;
  target?: number;
  onchange: (v: number) => void;
  /** Taste „Ohne“ davor, für die Wahl der Ziel-RPE. */
  none?: { readonly label: string; readonly onchoose: () => void };
  /** Leichtere Tasten für Warm-up und Cool-down (E-280): ≤2 bis ≥7. */
  easy?: boolean;
}
let { label, value, target, onchange, none, easy = false }: Props = $props();

const cells = $derived(none ? TARGET_RPES : easy ? EASY_RPES : RPES);
</script>

<div class="wrap">
  <div class="cells" role="radiogroup" aria-label={label} {@attach radios}>
    {#if none}<button class="none" role="radio" aria-checked={value === undefined} onclick={none.onchoose}>{none.label}</button>{/if}
    {#each cells as n (n)}
      <button
        role="radio"
        aria-checked={value === n}
        aria-label={DA.rpeCell(n, n === target)}
        class={{ target: n === target }}
        onclick={() => onchange(n)}>{rpeText(n, easy)}</button
      >
    {/each}
  </div>
  {#if target !== undefined}
    <div class="marks" aria-hidden="true">
      {#each cells as n (n)}<span>{n === target ? DA.targetMark : ''}</span>{/each}
    </div>
  {/if}
</div>

<style>
  .cells,
  .marks {
    display: flex;
    gap: 4px;
  }
  button {
    flex: 1;
    height: 44px;
    padding: 0;
    border-radius: 999px;
    background: var(--chip);
    font-size: 16px;
    font-weight: 800;
    position: relative;
  }
  /* Tippfläche 48 px trotz 44 px Fläche (E-097). */
  button::after {
    content: "";
    position: absolute;
    inset: -2px 0;
  }
  .none {
    flex: 1.5;
    font-size: 14px;
    font-weight: 700;
  }
  .target {
    box-shadow: inset 0 0 0 2px var(--ink2);
  }
  button[aria-checked="true"] {
    background: var(--acc);
    color: var(--on-acc);
    box-shadow: none;
  }
  .marks span {
    flex: 1;
    text-align: center;
    font-size: 12px;
    font-weight: 700;
    color: var(--ink2);
    min-height: 16px;
  }
</style>
