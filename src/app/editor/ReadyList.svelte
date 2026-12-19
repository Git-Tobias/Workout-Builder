<script lang="ts">
import { sameName } from '../../core/library/match';
import type { Workout } from '../../core/timer/model';
import type { Need } from '../../core/workout/balance';
import { BR, needLabel } from '../../i18n/de';

// Was bereitliegen muss (Briefing „Bereitlegen“, E-103). Mit `done` zum Abhaken, sonst nur als Liste.
interface Props {
  needs: readonly Need[];
  workout: Workout;
  done?: ReadonlySet<number> | undefined;
  ontoggle?: ((i: number) => void) | undefined;
}
let { needs, workout, done, ontoggle }: Props = $props();

function sub(n: Need): string {
  const role = n.from > 0 ? workout.modules[n.from]?.role : undefined;
  // „Airbike“ unter „Airbike“ sagt nichts; nur Namen, die nicht das Gerät selbst sind.
  const names = n.names.filter((x) => !n.equipment || !sameName(x, n.equipment));
  return [...names, role ? BR.firstIn(role) : ''].filter(Boolean).join(' · ');
}
</script>

<ul class="ready">
  {#each needs as n, i (i)}
    <li>
      {#if ontoggle}
        <button class="row" role="checkbox" aria-checked={done?.has(i) ?? false} onclick={() => ontoggle?.(i)}>
          <span class="tick" class:on={done?.has(i)} aria-hidden="true">
            {#if done?.has(i)}<svg width="14" height="14" viewBox="0 0 24 24"><path d="m5 12 5 5 9-10" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" /></svg>{/if}
          </span>
          <span class="txt"><b class:off={done?.has(i)}>{needLabel(n)}</b>{#if sub(n)}<small>{sub(n)}</small>{/if}</span>
        </button>
      {:else}
        <span class="row"><span class="txt"><b>{needLabel(n)}</b>{#if sub(n)}<small>{sub(n)}</small>{/if}</span></span>
      {/if}
    </li>
  {/each}
</ul>

<style>
  .ready {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  li + li {
    border-top: 1px solid var(--line);
  }
  .row {
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    min-height: 52px;
    padding: 6px 0;
    text-align: left;
  }
  .tick {
    width: 24px;
    height: 24px;
    flex-shrink: 0;
    border-radius: 50%;
    border: 2px solid var(--line2);
    box-sizing: border-box;
    display: grid;
    place-items: center;
    color: var(--on-acc);
  }
  .tick.on {
    background: var(--acc);
    border-color: var(--acc);
  }
  .txt {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }
  b {
    font-size: 16px;
    font-weight: 750;
  }
  b.off {
    color: var(--ink2);
  }
  small {
    font-size: 13px;
    color: var(--ink2);
  }
</style>
