<script lang="ts">
import type { Exercise } from '../core/library/exercise';
import { EX, LIB } from '../i18n/de';
import { mark } from './mark';
import { router } from './router.svelte';
import Sheet from './ui/Sheet.svelte';

// Lange auf eine Übung drücken (E-306), wie bei den Workouts (WorkoutMenu): vormerken oder bearbeiten, ohne sie zu öffnen. Nur eine Abkürzung.
interface Props {
  exercise: Exercise;
  onclose: () => void;
}
let { exercise: e, onclose }: Props = $props();

/** Erst zu, dann ändern: So liegt der Fokus wieder auf der Zeile, wenn sie den Teil der Liste wechselt. */
function toggle() {
  const was = e;
  onclose();
  void mark(was, !was.mine, true);
}
</script>

<Sheet title={e.name} {onclose}>
  <button class="pill outline" onclick={toggle}>{e.mine ? LIB.takeOut : LIB.putIn}</button>
  <button class="pill outline" onclick={() => router.go({ tab: 'bibliothek', view: 'bearbeiten', id: e.id })}>{EX.edit}</button>
</Sheet>
