<script lang="ts">
import type { Entry, Module } from '../../core/timer/model';
import { loadLabel, roundMark } from '../../i18n/de';

// Last mit Kennzeichnung einer Rundung am Ort (E-162): „24 kg ↓25“, für Vorleser „24 kg, abgerundet von 25 kg“. Bei Gewicht je
// Runde alle Gewichte (E-262); was davon gerundet ist, steht dann nur im Blatt.
let { entry, module }: { entry: Entry; module: Module } = $props();
const mark = $derived(entry.load && !entry.ramp?.steps.length ? roundMark(entry.load) : undefined);
</script>

{loadLabel(entry, module)}{#if mark}&nbsp;<span aria-hidden="true">{mark.short}</span><span class="sr">, {mark.spoken}</span>{/if}
