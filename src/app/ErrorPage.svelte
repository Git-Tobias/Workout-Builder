<script lang="ts">
import { failure, NOTICE } from '../i18n/de';
import CopyReport from './CopyReport.svelte';
import { report } from './report';
import { router } from './router.svelte';

// Steht anstelle einer Ansicht, in der ein Programmfehler passiert ist (B-208). Auf einer anderen Seite geht es normal weiter.
interface Props {
  error: unknown;
  reset: () => void;
  /** Der Timer rechnet aus Zeitstempeln und läuft weiter (P-11). */
  inWorkout: boolean;
}
let { error, reset, inWorkout }: Props = $props();

const failedAt = router.route;
$effect(() => {
  if (router.route !== failedAt) reset();
});
</script>

<main class="page">
  <h1 class="page-title">{NOTICE.brokenTitle}</h1>
  <p>{inWorkout ? NOTICE.brokenWorkout : NOTICE.brokenPage}</p>
  <p class="error" role="alert">{failure(NOTICE.brokenWhat, error)}</p>
  <button class="pill solid" onclick={() => location.reload()}>{NOTICE.reload}</button>
  {#if !inWorkout}<button class="pill outline" onclick={() => router.tab({ tab: 'heute' })}>{NOTICE.toToday}</button>{/if}
  <CopyReport text={report} />
</main>
