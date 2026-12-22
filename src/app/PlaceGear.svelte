<script lang="ts">
import { iconOf } from '../core/equipment/catalog';
import { gearFor, type Location, missingKinds } from '../core/equipment/location';
import type { Exercise } from '../core/library/exercise';
import { EX, gearName, missingLabel, placeGearSummary } from '../i18n/de';
import { equipment } from './equipment.svelte';
import GearIcon from './ui/GearIcon.svelte';

// Reine Anzeige (E-168): je Ort ✓ mit dem Equipment, das die Automatik nimmt, oder ✕ mit dem, was fehlt.
interface Props {
  exercise: Exercise;
}
let { exercise: e }: Props = $props();

function rowOf(loc: Location) {
  const g = gearFor(loc, e);
  const missing = missingKinds(loc, e);
  return {
    loc,
    ok: !missing.length,
    icon: g?.icon ?? (e.equipment ? iconOf(equipment.data.locations, e.equipment) : 'generic'),
    text: missing.length
      ? EX.placeMissing(missing.map(missingLabel).join(' · '))
      : g
        ? [gearName(g), placeGearSummary(g, loc)].filter(Boolean).join(' · ')
        : '',
  };
}
const rows = $derived(equipment.data.locations.map(rowOf));
</script>

{#if e.equipment && rows.length}
  <section class="card">
    <h2>{EX.placeGear}</h2>
    <ul>
      {#each rows as r (r.loc.id)}
        <li>
          <GearIcon icon={r.icon} />
          <span class="txt"><b>{r.loc.name}</b><small class:warn={!r.ok}>{r.text}</small></span>
          <span class="mark" class:no={!r.ok} role="img" aria-label={r.ok ? EX.placeHas : EX.placeLacks}>{r.ok ? '✓' : '✕'}</span>
        </li>
      {/each}
    </ul>
  </section>
{/if}

<style>
  h2 {
    margin: 0 0 4px;
    font-size: 18px;
    font-weight: 750;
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
  small {
    font-size: 13px;
    color: var(--ink2);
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
    font-size: 14px;
    font-weight: 750;
  }
  .mark.no {
    background: var(--warn-bg);
    color: var(--warn-fg);
  }
</style>
