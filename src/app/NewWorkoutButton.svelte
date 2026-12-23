<script lang="ts">
import { ED, EX } from '../i18n/de';
import { equipment } from './equipment.svelte';
import { notice } from './notice.svelte';
import { router } from './router.svelte';
import { settings } from './settings.svelte';
import PlusButton from './ui/PlusButton.svelte';
import { workouts } from './workouts.svelte';

// „Neues Workout“ in der Bibliothek und auf Start (E-193): legt einen leeren Entwurf an und öffnet den Editor.
async function create() {
  try {
    // Beginnt mit dem Ort aus dem Profil (E-200); gibt es ihn nicht mehr, ohne Ort.
    const w = await workouts.create(equipment.location(settings.data.newWorkoutPlace)?.id);
    router.go({ tab: 'bibliothek', view: 'bauen', id: w.id });
  } catch (e) {
    notice.report(EX.saveError, e);
  }
}
</script>

<PlusButton label={ED.newWorkout} onclick={create} />
