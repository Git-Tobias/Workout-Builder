<script lang="ts">
import type { Workout } from '../core/timer/model';
import { T } from '../i18n/de';

interface Props {
  workout: Workout;
  onresume: () => void;
  ondiscard: () => void;
}
let { workout, onresume, ondiscard }: Props = $props();
</script>

<section class="card resume" aria-labelledby="resume-title">
  <h2 id="resume-title">{T.running}</h2>
  <p>{workout.name}</p>
  <div class="row">
    <button class="pill outline danger" onclick={ondiscard}>{T.discard}</button>
    <button class="pill solid" onclick={onresume}>{T.resume}</button>
  </div>
</section>

<style>
  .resume {
    display: flex;
    flex-direction: column;
    gap: 12px;
    background: var(--acc-soft);
    color: var(--acc-ink);
  }
  h2 {
    margin: 0;
    font-size: 22px;
    font-weight: 750;
  }
  p {
    margin: 0;
  }
  .row {
    display: flex;
    gap: 10px;
  }
  .pill {
    flex: 1;
  }
</style>
