<script lang="ts">
// Schalter als ganze Zeile: Tippfläche 48 px, Zustand nicht nur über Farbe (Knopf links/rechts, E-097).
interface Props {
  label: string;
  checked: boolean;
  hint?: string | undefined;
  onchange: (v: boolean) => void;
}
let { label, checked, hint, onchange }: Props = $props();
</script>

<button class="row" role="switch" aria-checked={checked} onclick={() => onchange(!checked)}>
  <span class="text">
    <span class="label">{label}</span>
    {#if hint}<small>{hint}</small>{/if}
  </span>
  <span class={['track', { on: checked }]} aria-hidden="true"><span class="knob"></span></span>
</button>

<style>
  .row {
    width: 100%;
    padding: 0;
    min-height: 48px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    text-align: left;
    font-size: 16px;
  }
  .text {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  small {
    font-size: 13px;
    color: var(--ink2);
  }
  .track {
    flex-shrink: 0;
    width: 48px;
    height: 28px;
    border-radius: 999px;
    background: var(--line2);
    padding: 3px;
    transition: background-color 0.15s;
  }
  .knob {
    display: block;
    width: 22px;
    height: 22px;
    border-radius: 50%;
    background: #fff;
    transition: transform 0.15s;
  }
  .on {
    background: var(--acc);
  }
  .on .knob {
    transform: translateX(20px);
  }
</style>
