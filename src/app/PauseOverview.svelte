<script lang="ts">
import { PATTERNS } from '../core/library/exercise';
import { type Pause, sameTarget, type Target } from '../core/library/pause';
import { ED, PATTERN_LABEL, PAUSE } from '../i18n/de';
import PauseSheet from './PauseSheet.svelte';
import { nameOf, pauses } from './pauses.svelte';
import SettingError from './SettingError.svelte';
import { currentDay } from './today.svelte';
import Icon from './ui/Icon.svelte';
import Sheet from './ui/Sheet.svelte';

// Blatt „Pausiert“ (E-286, Entwurf „Liste“): was pausiert ist und bis wann; aus Profil, Steckbrief und Wochenzielen. Muster
// pausiert man hier, Übungen in ihrem Steckbrief.
let { onclose }: { onclose: () => void } = $props();

let editing = $state.raw<Target | undefined>();
/** Gerade Aktiviertes bleibt stehen, bis das Blatt zu ist: Die Leiste „Rückgängig“ läge darunter. */
let revived = $state.raw<readonly { readonly pause: Pause; readonly undo: () => Promise<void> }[]>([]);

const rows = $derived([...pauses.active.map((pause) => ({ pause, undo: undefined })), ...revived.filter((r) => !pauses.find(r.pause))]);
const patterns = $derived(PATTERNS.flatMap((id) => rows.filter(({ pause }) => pause.kind === 'pattern' && pause.id === id)));
const free = $derived(PATTERNS.filter((id) => !patterns.some(({ pause }) => pause.id === id)));
const exercises = $derived(
  rows.filter(({ pause }) => pause.kind === 'exercise').sort((a, b) => nameOf(a.pause).localeCompare(nameOf(b.pause), 'de')),
);

function activate(pause: Pause) {
  const undo = pauses.end(pause);
  revived = [...revived.filter((r) => !sameTarget(r.pause, pause)), { pause, undo }];
}
</script>

{#snippet row({ pause, undo }: (typeof rows)[number])}
  <li>
    <button class="main" onclick={() => (editing = pause)}>
      {#if pause.kind === 'pattern'}<span class="lead"><Icon name={pause.id} size={24} /></span>{/if}
      <span class="text"><b>{nameOf(pause)}</b> <small>{undo ? PAUSE.active(pauses.over(pause)) : PAUSE.spanLong(pause, currentDay.iso)}</small></span>
    </button>
    <button class="chip act" aria-label={undo ? `${ED.undo}: ${nameOf(pause)}` : PAUSE.activateFor(nameOf(pause))} onclick={() => (undo ? undo() : activate(pause))}>
      {undo ? ED.undo : PAUSE.activate}
    </button>
  </li>
{/snippet}

<Sheet title={PAUSE.title} {onclose}>
  <h3>{PAUSE.patterns}</h3>
  {#if patterns.length}
    <ul aria-label={PAUSE.patterns}>{#each patterns as r (r.pause.id)}{@render row(r)}{/each}</ul>
  {/if}
  {#if free.length}
    <p>{PAUSE.pick(patterns.length > 0)}</p>
    <div class="chips">
      {#each free as id (id)}
        <button class="chip" aria-haspopup="dialog" onclick={() => (editing = { kind: 'pattern', id })}><Icon name={id} />{PATTERN_LABEL[id]}</button>
      {/each}
    </div>
  {/if}
  <h3>{PAUSE.exercises}</h3>
  {#if exercises.length}
    <ul aria-label={PAUSE.exercises}>{#each exercises as r (r.pause.id)}{@render row(r)}{/each}</ul>
  {/if}
  <p>{PAUSE.inDetail(exercises.length > 0)}</p>
  <SettingError name="pauses" />
</Sheet>
{#if editing}<PauseSheet target={editing} quiet onclose={() => (editing = undefined)} />{/if}

<style>
  h3 {
    margin: 4px 0 -4px;
    font-size: 14px;
    font-weight: 750;
    color: var(--ink2);
  }
  p {
    margin: 0;
    font-size: 14px;
    line-height: 20px;
    color: var(--ink2);
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0 16px;
    border: 1px solid var(--line);
    border-radius: 24px;
  }
  li {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  li + li {
    border-top: 1px solid var(--line);
  }
  .main {
    flex: 1;
    min-width: 0;
    min-height: 64px;
    padding: 8px 0;
    display: flex;
    align-items: center;
    gap: 12px;
    text-align: left;
  }
  .lead {
    flex: none;
    width: 40px;
    height: 40px;
    display: grid;
    place-items: center;
    border-radius: 50%;
    background: var(--chip);
  }
  .text {
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  b {
    font-size: 16px;
    font-weight: 750;
    overflow-wrap: anywhere;
  }
  small {
    font-size: 13px;
    color: var(--ink2);
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 16px 8px;
    padding: 4px 0 8px;
  }
</style>
