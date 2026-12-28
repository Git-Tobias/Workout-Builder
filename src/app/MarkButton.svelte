<script lang="ts">
import type { Exercise } from '../core/library/exercise';
import { LIB } from '../i18n/de';
import { mark } from './mark';
import Icon from './ui/Icon.svelte';

// Lesezeichen im Steckbrief neben dem Namen (E-279): merkt die Übung in „Meine Übungen“ vor.
interface Props {
  exercise: Exercise;
}
let { exercise }: Props = $props();
</script>

<button class={['mark', { on: exercise.mine }]} aria-pressed={!!exercise.mine} aria-label={LIB.bookmark(exercise.name)} onclick={() => mark(exercise, !exercise.mine)}>
  <Icon name="bookmark" size={28} filled={!!exercise.mine} />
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
