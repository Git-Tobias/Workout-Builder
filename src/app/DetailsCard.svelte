<script lang="ts">
import { iconOf } from '../core/equipment/catalog';
import { type Exercise, isUnilateral, measuresOf } from '../core/library/exercise';
import { focusOf } from '../core/library/tags';
import { CATEGORY_LABEL, EX, exerciseEquipLabel, FOCUS_LABEL, LIB, MEASURE_LABEL, oneOf, PATTERN_LABEL, PAUSE } from '../i18n/de';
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

/** Alles zur Übung an einer Stelle, auch was schon unter dem Namen steht (E-307). */
const rows = $derived.by(() => {
  const list: Row[] = [];
  const add = (icon: IconName, label: string, values: readonly string[]) =>
    values.length && list.push({ icon, label, value: values.join(', ') });
  add(e.patterns[0] ?? 'none', EX.patterns, e.patterns.length ? e.patterns.map((p) => PATTERN_LABEL[p]) : [EX.noPatterns]);
  add(
    'focus',
    LIB.focus,
    focusOf(e).map((f) => FOCUS_LABEL[f]),
  );
  add(
    'tag',
    LIB.category,
    (e.categories ?? []).map((c) => CATEGORY_LABEL[c]),
  );
  add(e.equipment ? iconOf(equipment.data.locations, e.equipment) : 'body', EX.equipment, [exerciseEquipLabel(e)]);
  add('stopwatch', EX.units, [oneOf(measuresOf(e).map((m) => MEASURE_LABEL[m]))]);
  // Beidseitig ist der Normalfall und sagt nichts (E-174).
  if (isUnilateral(e)) add('sides', EX.sidesLabel, [EX.sides]);
  add('names', EX.aliases, e.aliases ?? []);
  if (e.source === 'own') add('library', EX.own, [EX.ownFrom]);
  else add('library', EX.standardExercise, [EX.standardFrom]);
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
  b {
    font-size: 16px;
    font-weight: 700;
    line-height: 1.3;
    overflow-wrap: anywhere;
  }
</style>
