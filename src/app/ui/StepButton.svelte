<script lang="ts">
import { W } from '../../i18n/de';

// Zähler-Taste − oder + (E-097: sichtbar 32 px, Tippfläche 48 px). Eine Form für alle Zähler (E-178).
interface Props {
  /** Was gezählt wird, für die Ansage: „Runden weniger“. */
  label: string;
  dir: 'less' | 'more';
  disabled?: boolean;
  onclick: () => void;
}
let { label, dir, disabled = false, onclick }: Props = $props();
</script>

<button aria-label={W[dir](label)} {disabled} {onclick}>{dir === 'less' ? '−' : '+'}</button>

<style>
  button {
    position: relative;
    flex-shrink: 0;
    width: 32px;
    height: 32px;
    padding: 0;
    border-radius: 50%;
    background: var(--chip);
    font-size: 22px;
    font-weight: 700;
    line-height: 1;
  }
  button::after {
    content: "";
    position: absolute;
    inset: -8px;
  }
  button:disabled {
    opacity: 0.35;
  }
</style>
