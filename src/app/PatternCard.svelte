<script lang="ts">
import type { Exercise } from '../core/library/exercise';
import { EX } from '../i18n/de';
import PatternField from './PatternField.svelte';

// Karte „Bewegungsmuster“ beim Bearbeiten (E-204).
interface Props {
  exercise: Exercise;
  onchange: (e: Exercise) => void;
}
let { exercise: e, onchange }: Props = $props();
</script>

<section class="card">
  <h2>{EX.patterns}</h2>
  <PatternField value={e.patterns} hint={EX.patternsHint} hideLabel onchange={(patterns) => onchange({ ...e, patterns })} />
</section>

<style>
  .card {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  h2 {
    margin: 0;
    font-size: 18px;
    font-weight: 750;
  }
</style>
