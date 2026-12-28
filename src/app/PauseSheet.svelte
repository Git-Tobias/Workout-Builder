<script lang="ts">
import { addDays, weekStart } from '../core/calendar/dates';
import { familyOf, patternsOf } from '../core/library/exercise';
import { pausedOn, sameTarget, type Target } from '../core/library/pause';
import { PAUSE } from '../i18n/de';
import { library } from './library.svelte';
import PauseDate from './PauseDate.svelte';
import { nameOf, pauses } from './pauses.svelte';
import { settings } from './settings.svelte';
import { currentDay } from './today.svelte';
import RadioList from './ui/RadioList.svelte';
import Sheet from './ui/Sheet.svelte';
import { undo } from './undo.svelte';

// Wie lange pausieren (E-286)? Ein Tipp genügt. Läuft schon eine Pause, ändert er ihre Dauer.
interface Props {
  target: Target;
  /** In der Übersicht stehen Ergebnis, „Aktivieren“ und „Rückgängig“ in der Zeile, die Leiste läge unter dem Blatt. */
  quiet?: boolean;
  onclose: () => void;
}
let { target, quiet = false, onclose }: Props = $props();

const name = $derived(nameOf(target));
const running = $derived(pauses.find(target));
const affected = $derived(target.kind === 'pattern' ? library.exercises.filter((e) => e.patterns.includes(target.id)).length : 0);
/** Die andere Richtung von Push oder Pull, wenn das Ziel dieser Woche für sie bleibt. */
const other = $derived.by(() => {
  if (target.kind !== 'pattern') return undefined;
  const resting = pausedOn(addDays(weekStart(currentDay.iso), 6), settings.data.pauses);
  return patternsOf(familyOf(target.id)).find((id) => id !== target.id && !resting.some((p) => sameTarget(p, { kind: 'pattern', id })));
});
let dating = $state(false);

const NO_END = 'open';
const OWN_DATE = 'date';
const ends = $derived([1, 2, 4].map((n) => ({ n, until: addDays(currentDay.iso, 7 * n - 1) })));
/** Das Ende der laufenden Pause, wenn keine der festen Dauern es trifft. */
const own = $derived(ends.some((x) => x.until === running?.until) ? undefined : running?.until);
const choices = $derived([
  { id: NO_END, name: PAUSE.noEnd, sub: PAUSE.noEndSub },
  ...ends.map(({ n, until }) => ({ id: until, name: PAUSE.weeks(n), sub: PAUSE.until(until) })),
  { id: OWN_DATE, name: PAUSE.ownDate, ...(own ? { sub: PAUSE.until(own) } : {}) },
]);
const value = $derived(!running ? '' : own ? OWN_DATE : (running.until ?? NO_END));

function finish(text: string, back: () => Promise<void>) {
  if (!quiet) undo.offer(text, back);
  onclose();
}
const take = (until?: string) => finish(PAUSE.done(name), pauses.start(target, until));

function choose(id: string) {
  if (id === OWN_DATE) dating = true;
  else take(id === NO_END ? undefined : id);
}
</script>

<Sheet title={running ? PAUSE.isPaused(name) : PAUSE.start(name)} {onclose}>
  <div>
    {#if target.kind === 'pattern'}
      <p>{PAUSE.affected(affected, target.id)}</p>
      <p>{PAUSE.effectPattern}</p>
      <p>{other ? PAUSE.goalStays(other) : PAUSE.goalEnds}</p>
    {:else}
      <p>{PAUSE.effect}</p>
    {/if}
  </div>
  <RadioList label={PAUSE.howLong} {choices} {value} onchoose={choose} />
  {#if running && !quiet}<button class="pill solid" onclick={() => finish(PAUSE.undone(name, pauses.over(target)), pauses.end(target))}>{PAUSE.activate}</button>{/if}
</Sheet>
{#if dating}<PauseDate until={running?.until} onpick={take} onclose={() => (dating = false)} />{/if}

<style>
  p {
    margin: 0;
    font-size: 14px;
    line-height: 20px;
    color: var(--ink2);
  }
</style>
