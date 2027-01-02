<script lang="ts">
import { W } from '../../i18n/de';
import { repeat } from './hold';
import Icon from './Icon.svelte';

// Zähler-Taste − oder + (E-097: sichtbar 32 px, Tippfläche 48 px). Eine Form für alle Zähler (E-178).
// Gedrückt gehalten zählt sie weiter (E-340).
interface Props {
  /** Was gezählt wird, für die Ansage: „Runden weniger“. */
  label: string;
  dir: 'less' | 'more';
  disabled?: boolean;
  /** `again`: noch ein Schritt im selben Gedrückthalten. */
  onclick: (again: boolean) => void;
}
let { label, dir, disabled = false, onclick }: Props = $props();

const step = (again: boolean) => {
  if (!disabled) onclick(again);
  return !disabled;
};
</script>

<button aria-label={W[dir](label)} {disabled} onclick={() => onclick(false)} {@attach repeat(step)}><Icon name={dir === 'less' ? 'minus' : 'plus'} /></button>

<style>
  button {
    position: relative;
    flex-shrink: 0;
    width: 32px;
    height: 32px;
    padding: 0;
    border-radius: 50%;
    background: var(--chip);
    display: grid;
    place-items: center;
  }
  button::after {
    content: "";
    position: absolute;
    inset: -8px;
  }
</style>
