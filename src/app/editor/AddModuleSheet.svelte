<script lang="ts">
import type { Location } from '../../core/equipment/location';
import type { Module } from '../../core/timer/model';
import { moduleSec } from '../../core/workout/balance';
import { gapsOf, withLibrary } from '../../core/workout/edit';
import { ED, equipLabelAt, gapLines, MOD, moduleLine } from '../../i18n/de';
import { equipment } from '../equipment.svelte';
import { library } from '../library.svelte';
import { savedModules } from '../saved-modules.svelte';
import Icon from '../ui/Icon.svelte';
import LinkRow from '../ui/LinkRow.svelte';
import Sheet from '../ui/Sheet.svelte';
import ModuleGroups from './ModuleGroups.svelte';
import SavedModulesSheet from './SavedModulesSheet.svelte';

// „+ Modul“ mit gespeicherten Modulen (E-285): eins davon einsetzen, ein leeres anlegen oder die Liste bearbeiten.
interface Props {
  /** Ort des Workouts: Lasten stehen wie dort, nicht Machbares unten. */
  place: Location | undefined;
  onempty: () => void;
  onpick: (m: Module) => void;
  onclose: () => void;
}
let { place, onempty, onpick, onclose }: Props = $props();

let editing = $state(false);

const items = $derived(
  savedModules.list
    .map((s) => {
      const w = withLibrary({ id: s.id, name: '', modules: [s.module] }, library.exercises, place, equipLabelAt, equipment.bodyweight?.kg);
      const module = w.modules[0] ?? s.module;
      return { id: s.id, module, sec: moduleSec(module, library.byId), gaps: place ? gapLines(gapsOf(w, library.byId, place), place) : [] };
    })
    .sort((a, b) => Number(a.gaps.length > 0) - Number(b.gaps.length > 0)),
);
</script>

<Sheet title={MOD.add} {onclose}>
  <ModuleGroups {items}>
    {#snippet row({ module, sec, gaps })}
      <LinkRow
        title={module.title}
        sub={moduleLine(module)}
        value={sec === undefined ? undefined : ED.moduleTime(module, sec)}
        {gaps}
        icon="plus"
        onclick={() => onpick(module)}
      />
    {/snippet}
  </ModuleGroups>
  {#if !items.length}<p>{MOD.none}</p>{/if}
  <div class="sheetfoot">
    {#if items.length}<button class="pill outline" onclick={() => (editing = true)}>{MOD.edit}</button>{/if}
    <button class="pill solid" onclick={onempty}><Icon name="plus" />{MOD.empty}</button>
  </div>
</Sheet>
{#if editing}<SavedModulesSheet onclose={() => (editing = false)} />{/if}

<style>
  p {
    margin: 0;
    color: var(--ink2);
  }
  .outline {
    flex: none;
    padding: 0 20px;
  }
  .solid {
    flex: 1;
  }
</style>
