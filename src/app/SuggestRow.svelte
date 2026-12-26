<script lang="ts">
import type { Suggestion } from '../core/calendar/suggest';
import { CAL, ED, FAMILY_LABEL, FIT } from '../i18n/de';
import { expectedLoadOf } from './progress.svelte';
import { currentDay } from './today.svelte';
import Parts from './ui/Parts.svelte';
import WorkoutRow from './WorkoutRow.svelte';

// Ein Vorschlag im Blatt „Passt in die Woche“ (E-236): Zeile wie in der Bibliothek, darunter alle Muster als kleine Felder.
interface Props {
  s: Suggestion;
  day: string;
  /** Steht schon als Vorschlag auf diesem Tag (E-231). */
  proposed: boolean;
  onopen: () => void;
}
let { s, day, proposed, onopen }: Props = $props();

const rest = $derived(s.item.families.filter((f) => !s.open.includes(f)));
const hints = $derived([...s.reps.map((r) => FIT.reps(FAMILY_LABEL[r.family], r.missing)), ...FIT.hints(s, day === currentDay.iso)]);
/** Wie oft und wann zuletzt steht schon rechts neben dem Namen. */
const reasons = $derived(hints.length || s.open.length || s.last ? hints : [FIT.never]);
</script>

<WorkoutRow w={s.item} draft={false} kicker={proposed ? FIT.suggestion : undefined} {onopen}>
  <span class="meta">{CAL.withLoad(ED.estimate(s.item.sec), expectedLoadOf(s.item.workout))}</span>
  {#if s.item.families.length}
    <span class="fams">
      {#each s.open as f (f)}<span class="fam open">{FAMILY_LABEL[f]}<span class="sr">{` ${FIT.isOpen}`}</span></span>{/each}
      {#each rest as f (f)}<span class="fam">{FAMILY_LABEL[f]}</span>{/each}
    </span>
  {/if}
  {#if reasons.length}<span class="meta"><Parts text={reasons.join(' · ')} /></span>{/if}
</WorkoutRow>

<style>
  .meta {
    font-size: 13px;
    color: var(--ink2);
  }
  .fams {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    padding: 4px 0;
  }
  /* Kleiner als ein Chip, denn man kann sie nicht antippen. */
  .fam {
    padding: 3px 10px;
    border-radius: 999px;
    background: var(--chip);
    font-size: 13px;
    font-weight: 650;
    color: var(--ink2);
  }
  .fam.open {
    background: var(--acc-soft);
    color: var(--acc-ink);
  }
</style>
