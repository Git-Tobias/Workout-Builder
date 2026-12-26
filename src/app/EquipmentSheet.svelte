<script lang="ts">
import { iconOf, ownKindsIn } from '../core/equipment/catalog';
import { isOwnKind, type Kind } from '../core/library/exercise';
import { EQ, kindLabel } from '../i18n/de';
import { equipment } from './equipment.svelte';
import GearPicker, { type PickItem } from './GearPicker.svelte';
import { EQUIPMENT_GROUPS, withoutStandardNames } from './gear-kinds';
import { radios } from './ui/radios';
import Sheet from './ui/Sheet.svelte';

// Blatt „Equipment“ und „Weiteres Equipment“ einer Übung (E-173): Zeilen mit Symbol wie bei der Auswahl am Ort,
// genau eins wählbar. Antippen wählt und schließt.
interface Props {
  title: string;
  /** Zeile ohne Equipment: Text und Symbol. */
  none: Pick<PickItem, 'icon' | 'name'>;
  value: Kind | undefined;
  /** Gespeichertes eigenes Equipment bleibt wählbar, auch wenn es kein Ort mehr hat (E-165). */
  saved: readonly (Kind | undefined)[];
  /** Nicht zur Wahl: das Equipment selbst beim weiteren Equipment. */
  except?: Kind | undefined;
  onchoose: (k: Kind | undefined) => void;
  onclose: () => void;
}
let { title, none, value, saved, except, onchoose, onclose }: Props = $props();

const NONE = '';
const locs = $derived(equipment.data.locations);
// Eigene Namen wie Standard-Equipment stehen nur als Standard da (E-166).
const own = $derived([...new Set([...withoutStandardNames(ownKindsIn(locs)), ...saved.filter((k) => k !== undefined).filter(isOwnKind)])]);
const groups = $derived(
  [
    ...EQUIPMENT_GROUPS.map((g) => ({ label: EQ.fitsGroup[g.id], items: g.items as readonly Kind[] })),
    { label: EQ.fitsGroup.own, items: own as readonly Kind[] },
  ]
    .map((g) => ({
      label: g.label,
      items: g.items.filter((k) => k !== except).map((k) => ({ id: k, icon: iconOf(locs, k), name: kindLabel(k) })),
    }))
    .filter((g) => g.items.length),
);
const selected = $derived(new Set([value ?? NONE]));

function choose(id: string) {
  onchoose(id === NONE ? undefined : (id as Kind));
  onclose();
}
</script>

<Sheet {title} {onclose}>
  <div class="groups" role="radiogroup" aria-label={title} {@attach radios}>
    <GearPicker single items={[{ id: NONE, ...none }]} {selected} ontoggle={choose} />
    {#each groups as g (g.label)}
      <h3>{g.label}</h3>
      <GearPicker single items={g.items} {selected} ontoggle={choose} />
    {/each}
  </div>
</Sheet>

<style>
  .groups {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  h3 {
    margin: 12px 0 0 4px;
    font-size: 13px;
    font-weight: 750;
    color: var(--ink2);
  }
</style>
