<script lang="ts">
import { weekDays } from '../core/calendar/dates';
import { CAL, FIT, SET } from '../i18n/de';
import DurationSheet from './DurationSheet.svelte';
import SuggestHelp from './help/SuggestHelp.svelte';
import SettingChoice from './SettingChoice.svelte';
import SettingError from './SettingError.svelte';
import { settings } from './settings.svelte';
import { currentDay } from './today.svelte';
import LinkRow from './ui/LinkRow.svelte';

// Karte „Vorschläge“ im Profil (E-217): wie viele in Planen, an welchen Wochentagen, wie lang höchstens.
let timing = $state(false);
const mode = $derived(settings.data.suggestMode);
const days = $derived(settings.data.suggestDays);
const toggle = (d: number) =>
  settings.set('suggestDays', days.includes(d) ? days.filter((x) => x !== d) : [...days, d].sort((a, b) => a - b));
</script>

<section class="card">
  <div class="titled"><h2>{SET.suggest}</h2><SuggestHelp /></div>
  <SettingChoice name="suggestMode" label={SET.suggestIn} options={SET.suggestModes} hint={SET.suggestHint[mode]} />
  {#if mode !== 'off'}
    <div class="setting">
      <b id="suggest-days">{SET.suggestDays}</b>
      <div class="days" role="group" aria-labelledby="suggest-days">
        {#each weekDays(currentDay.iso) as d, i (d)}
          <button class="chip" aria-pressed={days.includes(i)} onclick={() => toggle(i)}>{CAL.weekday(i)}</button>
        {/each}
      </div>
      <SettingError name="suggestDays" />
    </div>
  {/if}
  <div class="max">
    <LinkRow
      title={SET.suggestMax}
      value={settings.data.suggestMinutes ? FIT.upTo(settings.data.suggestMinutes) : FIT.noLimit}
      onclick={() => (timing = true)}
    />
    <SettingError name="suggestMinutes" />
  </div>
</section>

{#if timing}
  <DurationSheet
    minutes={settings.data.suggestMinutes}
    onchoose={(n) => settings.set('suggestMinutes', n)}
    onclose={() => (timing = false)}
  />
{/if}

<style>
  .card {
    display: flex;
    flex-direction: column;
    gap: 20px;
  }
  h2 {
    margin: 0;
    font-size: 18px;
    font-weight: 750;
  }
  .setting {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  b {
    font-size: 16px;
    font-weight: 750;
  }
  /* Die Zeile bringt oben und unten schon Luft mit. */
  .max {
    margin: -12px 0;
  }
  .days {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    gap: 4px;
  }
  .days .chip {
    min-width: 0;
    min-height: 40px;
    padding: 0;
  }
  .days .chip::after {
    inset: -4px 0;
  }
</style>
