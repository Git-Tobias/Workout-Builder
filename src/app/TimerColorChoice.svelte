<script lang="ts">
import type { TimerColors } from '../core/settings';
import { SET } from '../i18n/de';
import SettingChoice from './SettingChoice.svelte';
import { settings } from './settings.svelte';

// Farbpaar des Timers (E-341). Die Punkte nehmen dieselben Farben wie der Timer: links Arbeit, rechts Pause.
</script>

{#snippet dots(pair: TimerColors)}<span class="dots" data-timer-colors={pair} aria-hidden="true"><i></i><i></i></span>{/snippet}

<SettingChoice
  name="timerColors"
  label={SET.timerColors}
  options={SET.timerColorPairs}
  hint={SET.timerColorsHint[settings.data.timerColors]}
  mark={dots}
/>

<style>
  .dots {
    display: inline-flex;
    margin-right: 8px;
    vertical-align: -3px;
  }
  i {
    width: 16px;
    height: 16px;
    border-radius: 50%;
    background: var(--t-bg);
    /* Ring statt Schatten: Auch fast Schwarz bleibt auf dunklem Grund ein Punkt. */
    border: 1px solid var(--ink2);
  }
  i + i {
    margin-left: -4px;
    background: var(--t-rest-bg);
  }
</style>
