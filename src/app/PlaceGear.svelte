<script lang="ts">
import { iconOf } from '../core/equipment/catalog';
import { autoGear, gearFor, type Location, missingKinds } from '../core/equipment/location';
import type { Exercise } from '../core/library/exercise';
import { EX, gearName, missingLabel, placeGearSummary, withSecond } from '../i18n/de';
import { equipment } from './equipment.svelte';
import Icon from './ui/Icon.svelte';

// Reine Anzeige (E-168): je Ort ✓ mit dem Equipment, das die Automatik nimmt, oder ✕ mit dem, was fehlt.
interface Props {
  exercise: Exercise;
}
let { exercise: e }: Props = $props();
/** Ohne Gerät (Bar Facing Burpee) zählt das weitere Equipment (E-245). */
const kind = $derived(e.equipment ?? e.second);

function rowOf(loc: Location) {
  const g = gearFor(loc, e) ?? (kind && autoGear(loc, kind));
  const second = e.equipment && e.second && autoGear(loc, e.second);
  const missing = missingKinds(loc, e);
  return {
    loc,
    ok: !missing.length,
    icon: g?.icon ?? (kind ? iconOf(equipment.data.locations, kind) : 'generic'),
    text: missing.length
      ? EX.placeMissing(missing.map(missingLabel).join(' · '))
      : g
        ? [withSecond(gearName(g), second ? gearName(second) : undefined), placeGearSummary(g, loc)].filter(Boolean).join(' · ')
        : '',
  };
}
const rows = $derived(equipment.data.locations.map(rowOf));
</script>

{#if kind && rows.length}
  <section class="card">
    <h2>{EX.placeGear}</h2>
    <ul>
      {#each rows as r (r.loc.id)}
        <li>
          <Icon name={r.icon} size={24} />
          <span class="txt"><b>{r.loc.name}</b><small class={{ warn: !r.ok }}>{r.text}</small></span>
          <span class={['mark', { no: !r.ok }]} role="img" aria-label={r.ok ? EX.placeHas : EX.placeLacks}><Icon name={r.ok ? 'check' : 'close'} size={16} /></span>
        </li>
      {/each}
    </ul>
  </section>
{/if}

<style>
  h2 {
    margin: 0 0 4px;
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  li {
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 56px;
    border-top: 1px solid var(--line);
  }
  li:first-child {
    border-top: 0;
  }
  .txt {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }
  b {
    font-size: 16px;
    font-weight: 650;
  }
  small.warn {
    align-self: flex-start;
    padding: 1px 6px;
    border-radius: 999px;
    background: var(--warn-bg);
    color: var(--warn-fg);
  }
  .mark {
    flex: none;
    width: 28px;
    height: 28px;
    border-radius: 999px;
    display: grid;
    place-items: center;
    background: var(--chip);
  }
  .mark.no {
    background: var(--warn-bg);
    color: var(--warn-fg);
  }
</style>
