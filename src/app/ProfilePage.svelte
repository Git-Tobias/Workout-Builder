<script lang="ts">
import { preview } from '../adapters/audio';
import { todayIso } from '../adapters/clock';
import { canVibrate, vibrate } from '../adapters/haptics';
import { parseDecimal } from '../core/rules/nuzzo';
import { learnedRest } from '../core/workout/rest-share';
import { BODY, COLL, kg, NAV, num, PAUSE, PROFILE, REPORT, REST, SET, shortDate, W } from '../i18n/de';
import { equipment } from './equipment.svelte';
import { library } from './library.svelte';
import PauseOverview from './PauseOverview.svelte';
import { pauses } from './pauses.svelte';
import ReportSheet from './ReportSheet.svelte';
import RestSheet from './RestSheet.svelte';
import { router } from './router.svelte';
import SettingChoice from './SettingChoice.svelte';
import SettingNumber from './SettingNumber.svelte';
import SettingSwitch from './SettingSwitch.svelte';
import SoundChoice from './SoundChoice.svelte';
import StandardSheet from './StandardSheet.svelte';
import SuggestSettings from './SuggestSettings.svelte';
import { settings } from './settings.svelte';
import TestDataCard from './TestDataCard.svelte';
import TimerColorChoice from './TimerColorChoice.svelte';
import InputSheet from './ui/InputSheet.svelte';
import LinkRow from './ui/LinkRow.svelte';
import PageHead from './ui/PageHead.svelte';
import { VERSION } from './version';

// Profil (E-098, Entwurf O-Koerpergewicht): fünf Karten nach Wirkung: Training, Vorschläge, Timer, App, Testdaten (E-200, E-217, E-241).
let editing = $state(false);
let resting = $state(false);
let standard = $state(false);
let pausing = $state(false);
let reporting = $state(false);
const pausedPatterns = $derived(pauses.active.filter((p) => p.kind === 'pattern').length);

const bw = $derived(equipment.bodyweight);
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

<main class="page broad">
  <PageHead title={NAV.profile} />
  <div class="cols">
    <div>
      <section class="card">
        <h2>{PROFILE.training}</h2>
        <LinkRow
          title={PROFILE.bodyweight}
          value={bw ? `${kg(bw.kg)} · ${shortDate(bw.date)}` : PROFILE.bodyweightNone}
          onclick={() => (editing = true)}
        />
        <LinkRow
          title={PAUSE.title}
          value={PAUSE.value(pausedPatterns, pauses.active.length - pausedPatterns)}
          onclick={() => (pausing = true)}
        />
        <LinkRow
          title={PROFILE.places}
          value={PROFILE.placesCount(equipment.data.locations.length)}
          onclick={() => router.go({ tab: 'profil', view: 'orte' })}
        />
        <LinkRow title={REST.title} value={REST.value(library.restPercent, restFrom)} onclick={() => (resting = true)} />
      </section>
      <SuggestSettings />
    </div>
    <div>
      <section class="card settings">
        <h2>{SET.timer}</h2>
        <TimerColorChoice />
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
        <SettingChoice name="figure" label={BODY.setting} options={BODY.settings} hint={BODY.settingHint} />
        <div class="link">
          <LinkRow
            title={COLL.standard}
            value={settings.data.hiddenCollections.length ? COLL.hidden(settings.data.hiddenCollections.length) : COLL.allShown}
            onclick={() => (standard = true)}
          />
          <LinkRow title={REPORT.title} value={REPORT.version(VERSION)} onclick={() => (reporting = true)} />
        </div>
      </section>
      <TestDataCard />
    </div>
  </div>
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

{#if standard}<StandardSheet onclose={() => (standard = false)} />{/if}
{#if reporting}<ReportSheet onclose={() => (reporting = false)} />{/if}
{#if pausing}<PauseOverview onclose={() => (pausing = false)} />{/if}
{#if resting}<RestSheet onclose={() => (resting = false)} />{/if}

<style>
  .card {
    display: flex;
    flex-direction: column;
  }
  .settings {
    gap: 20px;
  }
  /* Die Zeilen bringen ihre Höhe selbst mit. */
  .link {
    margin: -16px 0 -12px;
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
