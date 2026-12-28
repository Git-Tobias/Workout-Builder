<script lang="ts">
import { ED, EX } from '../i18n/de';
import { notice } from './notice.svelte';
import { router } from './router.svelte';
import { Saving } from './saving.svelte';
import PlusButton from './ui/PlusButton.svelte';
import { workouts } from './workouts.svelte';

// „Neues Workout“ in der Bibliothek und auf Start (E-193): legt einen leeren Entwurf an und öffnet den Editor.
const saving = new Saving();
async function create() {
  try {
    const w = await workouts.create();
    router.go({ tab: 'bibliothek', view: 'bauen', id: w.id });
  } catch (e) {
    notice.report(EX.saveError, e);
  }
}
</script>

<PlusButton label={ED.newWorkout} onclick={() => saving.once(create)} />
