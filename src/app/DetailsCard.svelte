<script lang="ts">
import { kindIcon } from '../core/equipment/location';
import { type Exercise, measuresOf } from '../core/library/exercise';
import { EX, exerciseEquipLabel, MEASURE_LABEL, oneOf } from '../i18n/de';
import GearIcon from './ui/GearIcon.svelte';

// Karte „Details“ im Steckbrief: je Angabe eine Zeile mit Symbol (E-170).
interface Props {
  exercise: Exercise;
}
let { exercise: e }: Props = $props();

const PATHS = {
  body: 'M14.5 5a2.5 2.5 0 1 1-5 0a2.5 2.5 0 1 1 5 0M5 10.5h14M9 10.5V21M15 10.5V21M9 15.5h6',
  units: 'M20 13a8 8 0 1 1-16 0a8 8 0 1 1 16 0M12 9v4l2.5 2M9 2h6',
  sides: 'M12 4v16M8 8l-4 4 4 4M16 8l4 4-4 4',
  names: 'M4 6h16M4 12h10M4 18h7',
};
type Row = { icon: keyof typeof PATHS | 'gear'; label: string; value: string };

const rows = $derived.by(() => {
  const list: Row[] = [
    { icon: e.equipment ? 'gear' : 'body', label: EX.equipment, value: exerciseEquipLabel(e) },
    { icon: 'units', label: EX.units, value: oneOf(measuresOf(e).map((m) => MEASURE_LABEL[m])) },
    { icon: 'sides', label: EX.sidesLabel, value: e.unilateral ? EX.sides : EX.bothSides },
  ];
  if (e.aliases?.length) list.push({ icon: 'names', label: EX.aliases, value: e.aliases.join(', ') });
  return list;
});
</script>

<section class="card">
  <h2>{EX.details}</h2>
  <ul>
    {#each rows as r (r.label)}
      <li>
        <span class="icon">
          {#if r.icon === 'gear'}
            <GearIcon icon={kindIcon(e.equipment ?? '')} size={22} />
          {:else}
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"
              ><path d={PATHS[r.icon]} /></svg
            >
          {/if}
        </span>
        <span class="txt"><small>{r.label}</small> <b>{r.value}</b></span>
      </li>
    {/each}
  </ul>
</section>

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
    min-height: 64px;
    padding: 8px 0;
    border-top: 1px solid var(--line);
  }
  li:first-child {
    border-top: 0;
  }
  .icon {
    flex: none;
    width: 40px;
    height: 40px;
    display: grid;
    place-items: center;
    border-radius: 50%;
    background: var(--chip);
  }
  .txt {
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  small {
    font-size: 13px;
    color: var(--ink2);
  }
  b {
    font-size: 16px;
    font-weight: 700;
    line-height: 1.3;
    overflow-wrap: anywhere;
  }
</style>
