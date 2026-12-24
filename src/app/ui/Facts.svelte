<script lang="ts" module>
export interface Fact {
  readonly label: string;
  readonly value: string;
  /** Ziel, klein hinter dem Wert. */
  readonly goal?: string | undefined;
  readonly reached?: boolean;
  /** Was die Zahl nicht enthält, z. B. Geplantes. */
  readonly note?: string | undefined;
  /** Was ihr fehlt, z. B. Workouts ohne RPE. */
  readonly gap?: string | undefined;
}
</script>

<script lang="ts">
import { CAL } from '../../i18n/de';
import Icon from './Icon.svelte';

// Kennzahlen nebeneinander: Ergebnis eines Workouts (E-180), Umfang einer Woche (E-208).
let { items }: { items: readonly Fact[] } = $props();
</script>

<dl>
  {#each items as f (f.label)}
    <div class="card">
      <dd>
        <span class="value">{f.value}{#if f.goal}<small>/{f.goal}</small>{/if}</span>
        {#if f.reached}<Icon name="check" size={16} /><span class="sr">{CAL.reached}</span>{/if}
      </dd>
      <dt>{f.label}</dt>
      {#if f.note}<dd class="note">{f.note}</dd>{/if}
      {#if f.gap}<dd class="note">{f.gap}</dd>{/if}
    </div>
  {/each}
</dl>

<style>
  dl {
    display: flex;
    gap: 8px;
    margin: 0;
  }
  div {
    flex: 1 1 0;
    min-width: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    padding: 12px 4px;
    text-align: center;
  }
  dd {
    display: flex;
    align-items: center;
    gap: 2px;
    margin: 0;
    font-size: 22px;
    font-weight: 800;
  }
  small {
    font-size: 14px;
    font-weight: 700;
  }
  dt,
  .note {
    font-size: 12px;
    font-weight: 650;
    color: var(--ink2);
  }
</style>
