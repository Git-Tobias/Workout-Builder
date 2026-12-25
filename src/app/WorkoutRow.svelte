<script lang="ts">
import type { Snippet } from 'svelte';
import type { LibraryWorkout } from '../core/workout/find';
import { ED, FAMILY_LABEL, formatLabel, WL } from '../i18n/de';
import { historyLog } from './history.svelte';
import { currentDay } from './today.svelte';
import { hold } from './ui/hold';
import Icon from './ui/Icon.svelte';

// Ein Workout als Zeile: in der Bibliothek, auf Start, beim Planen und im Steckbrief „In Workouts“ (E-141, E-182, E-236).
interface Props {
  w: LibraryWorkout;
  draft: boolean;
  /** Am gewählten Ort nicht machbar: Name wie Nebentext, darunter der Grund, weiter antippbar (E-166). */
  reasons?: readonly string[] | undefined;
  onopen: () => void;
  /** Klein über dem Namen, z. B. „Vorschlag“ (E-231). */
  kicker?: string | undefined;
  /** Ersetzt die Zeile mit Mustern, Formaten und Dauer (E-236). */
  children?: Snippet;
  /** Lange drücken (E-228). */
  onhold?: (() => void) | undefined;
}
let { w, draft, reasons, onopen, kicker, children, onhold }: Props = $props();

const usage = $derived(historyLog.usage.get(w.workout.id));
const m = $derived(meta(w));

/** Ein Zeilenumbruch kommt nur nach „·“ oder „+“, nie in „E3MOM × 5“ (P-12, B-190). */
const tied = (text: string) => text.replaceAll(' ', '\u00a0').replaceAll('·\u00a0', '· ');

/** Muster (höchstens drei), Formate und Dauer. */
function meta(w: LibraryWorkout): { pat: string; rest: string } {
  const formats = w.workout.modules.map((m) => tied(formatLabel(m.format))).join('\u00a0+ ');
  const patterns = w.families.slice(0, 3).map((f) => FAMILY_LABEL[f]);
  return {
    pat: tied(patterns.join(' · ')),
    rest: [formats, w.sec > 0 ? tied(ED.estimate(w.sec)) : ''].filter(Boolean).join('\u00a0· '),
  };
}
</script>

<button class={['rowbtn', { dim: !!reasons }]} onclick={onopen} {@attach onhold && hold(onhold)}>
  <span class="text">
    {#if kicker}<span class="kicker">{kicker}</span>{/if}
    <span class="top">
      <span class="name">{w.workout.name || ED.untitled}</span>
      {#if draft}<span class="badge">{ED.draft}</span>
      {:else if usage}<span class="usage">{WL.usage(usage, currentDay.iso)}</span>{/if}
    </span>
    {#if reasons}
      {#each reasons as line (line)}<span class="meta">{line}</span>{/each}
    {:else if children}{@render children()}
    {:else}
      <span class="meta">{#if m.pat}<span class="pat">{m.pat}</span>{m.rest && '\u00a0· '}{/if}{m.rest}</span>
    {/if}
  </span>
  <Icon name="right" />
</button>

<style>
  .rowbtn {
    width: 100%;
    min-height: 60px;
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px 0;
    text-align: left;
    color: var(--ink);
  }
  .rowbtn > :global(svg) {
    flex-shrink: 0;
    color: var(--ink2);
  }
  .dim .name {
    color: var(--ink2);
  }
  .text {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }
  .kicker {
    font-size: 12px;
    font-weight: 700;
    color: var(--acc-ink);
  }
  .top {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 8px;
  }
  .name {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 16px;
    font-weight: 750;
  }
  .usage {
    flex-shrink: 0;
    font-size: 13px;
    color: var(--ink2);
  }
  .badge {
    flex-shrink: 0;
    padding: 2px 10px;
    border-radius: 999px;
    background: var(--chip);
    color: var(--ink2);
    font-size: 13px;
    font-weight: 700;
  }
  .meta {
    font-size: 13px;
    color: var(--ink2);
  }
  .pat {
    color: var(--acc-ink);
    font-weight: 650;
  }
</style>
