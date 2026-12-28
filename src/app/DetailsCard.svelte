<script lang="ts">
import { iconOf } from '../core/equipment/catalog';
import { type Exercise, isUnilateral, measuresOf } from '../core/library/exercise';
import { EX, exerciseEquipLabel, MEASURE_LABEL, oneOf, PAUSE } from '../i18n/de';
import { equipment } from './equipment.svelte';
import Icon from './ui/Icon.svelte';
import type { IconName } from './ui/icons';
import LinkRow from './ui/LinkRow.svelte';

// Karte „Details“ im Steckbrief: je Angabe eine Zeile mit Symbol (E-170).
interface Props {
  exercise: Exercise;
  /** Öffnet die Dauer (E-286); fehlt, solange die Übung selbst pausiert ist. */
  onpause: (() => void) | undefined;
}
let { exercise: e, onpause }: Props = $props();

type Row = { icon: IconName; label: string; value: string };

const rows = $derived.by(() => {
  const list: Row[] = [
    { icon: e.equipment ? iconOf(equipment.data.locations, e.equipment) : 'body', label: EX.equipment, value: exerciseEquipLabel(e) },
    { icon: 'stopwatch', label: EX.units, value: oneOf(measuresOf(e).map((m) => MEASURE_LABEL[m])) },
  ];
  // Beidseitig ist der Normalfall und sagt nichts (E-174).
  if (isUnilateral(e)) list.push({ icon: 'sides', label: EX.sidesLabel, value: EX.sides });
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
          <Icon name={r.icon} size={24} />
        </span>
        <span class="txt"><small>{r.label}</small> <b>{r.value}</b></span>
      </li>
    {/each}
  </ul>
  {#if onpause}
    <div class="pause">
      <LinkRow title={PAUSE.pause} onclick={onpause}>{#snippet lead()}<Icon name="pause" size={24} />{/snippet}</LinkRow>
    </div>
  {/if}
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
  .pause {
    border-top: 1px solid var(--line);
  }
  /* Kreis und Schrift wie in den Zeilen darüber. */
  .pause :global(.lead) {
    background: var(--chip);
    color: var(--ink);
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
