<script lang="ts">
import { RPE_MAX, RPE_MIN } from '../../core/workout/review';
import { DA } from '../../i18n/de';

// RPE als 6 runde Tasten „≤5 … 10“ statt eines dünnen Reglers (E-145): leicht zu treffen, die Ziel-RPE
// ist umrandet und darunter beschriftet. Nicht angetippt = kein Wert.
interface Props {
  label: string;
  value: number | undefined;
  target?: number;
  onchange: (v: number) => void;
}
let { label, value, target, onchange }: Props = $props();

const cells = Array.from({ length: RPE_MAX - RPE_MIN + 1 }, (_, i) => RPE_MIN + i);
</script>

<div class="wrap">
  <div class="cells" role="radiogroup" aria-label={label}>
    {#each cells as n (n)}
      <button
        role="radio"
        aria-checked={value === n}
        aria-label={DA.rpeCell(n, n === target)}
        class={{ target: n === target }}
        onclick={() => onchange(n)}>{n === RPE_MIN ? `≤${n}` : n}</button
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
