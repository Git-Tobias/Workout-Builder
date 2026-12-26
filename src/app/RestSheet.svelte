<script lang="ts">
import { MAX_REST_PERCENT } from '../core/settings';
import { REST_SHARE } from '../core/workout/balance';
import { MIN_RESULTS } from '../core/workout/rest-share';
import { ED, percent, REST, shortDate } from '../i18n/de';
import { library } from './library.svelte';
import SettingError from './SettingError.svelte';
import { settings } from './settings.svelte';
import Preview from './ui/Preview.svelte';
import Segmented from './ui/Segmented.svelte';
import Sheet from './ui/Sheet.svelte';
import Stepper from './ui/Stepper.svelte';

// Pausenanteil (E-266): aus den Ergebnissen gelernt oder fest eingestellt.
interface Props {
  onclose: () => void;
}
let { onclose }: Props = $props();

const auto = $derived(settings.data.restPercent === 'auto');
const results = $derived(library.restResults);
const missing = $derived(Math.max(0, MIN_RESULTS - results.length));
</script>

<Sheet title={REST.title} {onclose}>
  <p>{REST.intro}</p>
  <Segmented
    label={REST.title}
    options={REST.ways}
    value={auto ? 'auto' : 'fixed'}
    onchange={(way) => settings.set('restPercent', way === 'auto' ? 'auto' : library.restPercent)}
  />
  {#if !auto}
    <Stepper label={REST.share} value={library.restPercent} step={5} min={0} max={MAX_REST_PERCENT} onchange={(n) => settings.set('restPercent', n)} />
  {:else if missing}
    <p>{REST.missing(missing)} {REST.until(REST_SHARE * 100)}</p>
  {:else}
    <Preview text={percent(library.restPercent)} />
    <p>{REST.from(results.length)}</p>
  {/if}
  {#if auto && results.length}
    <ul aria-label={REST.results}>
      {#each results as { entry, percent: n } (entry.id)}
        <li><span>{entry.workout.name || ED.untitled} · {shortDate(entry.date)}</span><b>{percent(n)}</b></li>
      {/each}
    </ul>
  {/if}
  <SettingError name="restPercent" />
  <button class="pill solid" onclick={onclose}>{ED.done}</button>
</Sheet>

<style>
  p {
    margin: 0;
    font-size: 14px;
    color: var(--ink2);
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  li {
    display: flex;
    justify-content: space-between;
    gap: 12px;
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
