<script lang="ts">
import { DA } from '../../i18n/de';
import Icon from './Icon.svelte';
import { radios } from './radios';

// Sterne 1–5 als Auswahl (E-192): eine Schiene wie der Umschalter, damit die fünf Sterne als ein Bedienelement wirken.
// Leer als Umriss, voll gefüllt: Der Zustand hängt nicht nur an der Farbe. Tippfläche 48 px.
interface Props {
  label: string;
  value: number | undefined;
  big?: boolean;
  onchange: (v: number) => void;
}
let { label, value, big = false, onchange }: Props = $props();
</script>

<div class={['stars', { big }]} role="radiogroup" aria-label={label} {@attach radios}>
  {#each [1, 2, 3, 4, 5] as n (n)}
    {const on = $derived(value !== undefined && n <= value)}
    <button role="radio" aria-checked={value === n} aria-label={DA.starsOf(n)} class={{ on }} onclick={() => onchange(n)}>
      <Icon name="star" size={big ? 28 : 20} filled={on} />
    </button>
  {/each}
</div>

<style>
  .stars {
    display: flex;
    border-radius: 999px;
    background: var(--chip);
  }
  /* Neben der Beschriftung: je Stern 48 px, auf schmalen Handys alle Schienen gleich schmaler. */
  .stars:not(.big) {
    width: 240px;
    max-width: 75%;
  }
  button {
    flex: 1;
    height: 48px;
    padding: 0;
    display: grid;
    place-items: center;
    border-radius: 999px;
    color: var(--ink2);
  }
  .big button {
    height: 56px;
  }
  .on {
    color: var(--acc-ink);
  }
</style>
