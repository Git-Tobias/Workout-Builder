<script lang="ts">
import { ICONS, type Icon } from '../core/equipment/location';
import { BUILTIN_LABEL, EQ, GEAR_LABEL } from '../i18n/de';
import GearIcon from './ui/GearIcon.svelte';

// Symbol-Auswahl beim Anlegen und Ändern von Equipment (E-151, E-153): Raster runder Tasten, 48 px.
interface Props {
  value: Icon;
  onchange: (icon: Icon) => void;
}
let { value, onchange }: Props = $props();
</script>

<div class="grid" role="radiogroup" aria-label={EQ.icon}>
  {#each ICONS as icon (icon)}
    <button role="radio" aria-checked={icon === value} aria-label={icon === 'generic' ? EQ.iconGeneric : icon === 'plates' ? GEAR_LABEL.plates : BUILTIN_LABEL[icon]} class:on={icon === value} onclick={() => onchange(icon)}>
      <GearIcon {icon} />
    </button>
  {/each}
</div>

<style>
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(48px, 1fr));
    gap: 6px;
  }
  button {
    height: 48px;
    display: grid;
    place-items: center;
    border-radius: 50%;
    background: var(--chip);
  }
  button.on {
    background: var(--acc);
    color: var(--on-acc);
  }
</style>
