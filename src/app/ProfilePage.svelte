<script lang="ts">
import { preview } from '../adapters/audio';
import { todayIso } from '../adapters/clock';
import { canVibrate, vibrate } from '../adapters/haptics';
import { parseDecimal } from '../core/rules/nuzzo';
import { learnedRest } from '../core/workout/rest-share';
import { ED, kg, NAV, num, PROFILE, placeSummary, REST, SET, shortDate, W } from '../i18n/de';
import { equipment } from './equipment.svelte';
import { library } from './library.svelte';
import RestSheet from './RestSheet.svelte';
import { router } from './router.svelte';
import SettingChoice from './SettingChoice.svelte';
import SettingError from './SettingError.svelte';
import SettingNumber from './SettingNumber.svelte';
import SettingSwitch from './SettingSwitch.svelte';
import SoundChoice from './SoundChoice.svelte';
import SuggestSettings from './SuggestSettings.svelte';
import { settings } from './settings.svelte';
import TestDataCard from './TestDataCard.svelte';
import ChoiceSheet from './ui/ChoiceSheet.svelte';
import InputSheet from './ui/InputSheet.svelte';
import LinkRow from './ui/LinkRow.svelte';

// Profil (E-098, Entwurf O-Koerpergewicht): fünf Karten nach Wirkung: Training, Vorschläge, Timer, App, Testdaten (E-200, E-217, E-241).
let editing = $state(false);
let placing = $state(false);
let resting = $state(false);

const bw = $derived(equipment.bodyweight);
const newPlace = $derived(equipment.location(settings.data.newWorkoutPlace));
const restFrom = $derived(
  settings.data.restPercent !== 'auto' ? 'fixed' : learnedRest(library.restResults) === undefined ? 'usual' : 'learned',
);
const history = $derived([...equipment.data.bodyweights].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5));

const read = (t: string) => {
  const v = parseDecimal(t);
  return v !== undefined && v >= 20 && v <= 400 ? { ok: true as const } : { ok: false as const, error: W.invalid };
};

async function save(t: string) {
  await equipment.saveBodyweight({ date: todayIso(), kg: parseDecimal(t) as number });
  editing = false;
}
</script>

<main class="page">
  <h1 class="page-title">{NAV.profile}</h1>
  <section class="card">
    <h2>{PROFILE.training}</h2>
    <LinkRow
      title={PROFILE.bodyweight}
      value={bw ? `${kg(bw.kg)} · ${shortDate(bw.date)}` : PROFILE.bodyweightNone}
      onclick={() => (editing = true)}
    />
    <LinkRow
      title={PROFILE.places}
      value={PROFILE.placesCount(equipment.data.locations.length)}
      onclick={() => router.go({ tab: 'profil', view: 'orte' })}
    />
    {#if equipment.data.locations.length}
      <LinkRow title={SET.newPlace} value={newPlace?.name ?? ED.noPlace} onclick={() => (placing = true)} />
    {/if}
    <SettingError name="newWorkoutPlace" />
    <LinkRow title={REST.title} value={REST.value(library.restPercent, restFrom)} onclick={() => (resting = true)} />
  </section>
  <SuggestSettings />
  <section class="card settings">
    <h2>{SET.timer}</h2>
    <SoundChoice onpick={(level) => void preview('go', level)} />
    <div class="rows">
      <SettingSwitch
        name="finalPush"
        label={SET.finalPush}
        hint={settings.data.sound === 'off' ? SET.soundOff : SET.finalPushHint}
        onpick={(on) => on && void preview('finalPush', settings.data.sound)}
      />
      {#if canVibrate()}
        <SettingSwitch name="vibration" label={SET.vibration} hint={SET.vibrationHint} onpick={(on) => on && vibrate('go')} />
      {/if}
      <SettingNumber name="leadInSec" label={SET.leadIn} unit={SET.leadInUnit} step={5} />
      <SettingNumber name="holdPrepSec" label={SET.holdPrep} unit={SET.holdPrepUnit} step={1} />
    </div>
  </section>
  <section class="card settings">
    <h2>{SET.app}</h2>
    <SettingChoice name="theme" label={SET.theme} options={SET.themes} hint={settings.data.theme === 'auto' ? SET.themeAuto : undefined} />
    <SettingChoice name="calendarStart" label={SET.calendar} options={SET.calendars} />
  </section>
  <TestDataCard />
</main>

{#if editing}
  <InputSheet
    title={PROFILE.bodyweight}
    label={PROFILE.bodyweight}
    hint={PROFILE.bodyweightHint}
    value={bw ? num(bw.kg) : ''}
    numeric
    {read}
    onsave={save}
    onclose={() => (editing = false)}
  >
    {#if history.length}
      <ul aria-label={PROFILE.history}>
        {#each history as h (h.date)}<li><span>{shortDate(h.date)}</span><b>{kg(h.kg)}</b></li>{/each}
      </ul>
    {/if}
  </InputSheet>
{/if}

{#if resting}<RestSheet onclose={() => (resting = false)} />{/if}

{#if placing}
  <ChoiceSheet
    title={SET.newPlace}
    choices={[{ id: '', name: ED.placeNone }, ...equipment.data.locations.map((l) => ({ id: l.id, name: l.name, sub: placeSummary(l) }))]}
    value={newPlace?.id ?? ''}
    onchoose={(id) => {
      settings.set('newWorkoutPlace', id);
      placing = false;
    }}
    onclose={() => (placing = false)}
  />
{/if}

<style>
  .card {
    display: flex;
    flex-direction: column;
  }
  .settings {
    gap: 20px;
  }
  .rows {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .settings h2 {
    margin-bottom: 0;
  }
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
    justify-content: space-between;
    min-height: 40px;
    align-items: center;
    border-bottom: 1px solid var(--line);
    font-size: 14px;
    color: var(--ink2);
  }
  li b {
    color: var(--ink);
  }
</style>
