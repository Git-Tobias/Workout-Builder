<script lang="ts">
// Kleine Rechnung aus großen Zahlen mit Wort darunter, für die Erklärungen (E-269): 20 Minuten × 8 Gesamt-RPE = 160 Belastung.
interface Props {
  parts: readonly (readonly [value: string, label: string])[];
  /** Zeichen vor dem zweiten und jedem weiteren Teil; ohne Zeichen stehen die Zahlen nur nebeneinander. */
  signs?: readonly string[];
}
let { parts, signs = [] }: Props = $props();
</script>

<p>
  {#each parts as [value, label], i (label)}
    {#if signs[i - 1]}<i>{signs[i - 1]}</i>{/if}
    <span><b>{value}</b>{' '}<small>{label}</small></span>
  {/each}
</p>

<style>
  p {
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 12px;
    border-radius: var(--r-inner);
    background: var(--bg);
  }
  span {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
  }
  b {
    font-size: 22px;
    font-weight: 800;
    line-height: 1.2;
  }
  small {
    font-size: 12px;
    font-weight: 650;
    color: var(--ink2);
  }
  i {
    font-style: normal;
    font-size: 18px;
    font-weight: 700;
    color: var(--ink2);
  }
</style>
