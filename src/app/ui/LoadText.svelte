<script lang="ts">
import type { Load } from '../../core/timer/model';
import { kgLabel, roundMark } from '../../i18n/de';

// Last mit Kennzeichnung einer Rundung am Ort (E-162): „24 kg ↓25“, für Vorleser „24 kg, abgerundet von 25 kg“.
let { load }: { load: Load } = $props();
const mark = $derived(roundMark(load));
</script>

{kgLabel(load)}{#if mark}&nbsp;<span aria-hidden="true">{mark.short}</span><span class="sr">, {mark.spoken}</span>{/if}

<style>
  .sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
</style>
