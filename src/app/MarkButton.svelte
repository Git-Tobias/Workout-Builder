<script lang="ts">
import { withMine } from '../core/library/edit';
import type { Exercise } from '../core/library/exercise';
import { EX, LIB } from '../i18n/de';
import { library } from './library.svelte';
import { notice } from './notice.svelte';
import Icon from './ui/Icon.svelte';

// Lesezeichen einer Übung (E-279): merkt sie in „Meine Übungen“ vor, in der Liste und im Steckbrief.
interface Props {
  exercise: Exercise;
  /** Im Steckbrief neben dem großen Namen. */
  big?: boolean;
  onchange?: (on: boolean) => void;
}
let { exercise, big = false, onchange }: Props = $props();

async function toggle() {
  const on = !exercise.mine;
  try {
    await library.update(exercise.id, (e) => withMine(e, on));
    onchange?.(on);
  } catch (e) {
    notice.report(EX.saveError, e);
  }
}
</script>

<button class={['mark', { on: exercise.mine }]} aria-pressed={!!exercise.mine} aria-label={LIB.bookmark(exercise.name)} onclick={toggle}>
  <Icon name="bookmark" size={big ? 28 : 24} filled={!!exercise.mine} />
</button>

<style>
  .mark {
    flex: none;
    width: 48px;
    height: 48px;
    display: grid;
    place-items: center;
    border-radius: 50%;
    color: var(--ink2);
  }
  .on {
    color: var(--acc-ink);
  }
</style>
