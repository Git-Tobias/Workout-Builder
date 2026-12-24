<script lang="ts">
// Belastung als waagerechter Balken (E-214): gefüllt = gemacht, Rand = geplant, Strich = eigener Schnitt. Nur Bild, die Zahl steht daneben.
interface Props {
  done: number;
  planned: number;
  /** Belastung bei voller Breite. */
  scale: number;
  average?: number;
}
let { done, planned, scale, average }: Props = $props();
const pct = (v: number) => `${(v / scale) * 100}%`;
</script>

<span class="bar" aria-hidden="true">
  {#if done}<i class="done" style:width={pct(done)}></i>{/if}
  {#if planned}<i class="planned" style:width={pct(planned)}></i>{/if}
  {#if average}<span class="mark" style:left={pct(average)}></span>{/if}
</span>

<style>
  .bar {
    position: relative;
    display: flex;
    width: 100%;
    height: 10px;
  }
  i {
    border-radius: 4px;
  }
  .done {
    background: var(--acc);
  }
  /* Schmaler sähe der Rand wie eine Null aus. */
  .planned {
    min-width: 8px;
    box-shadow: inset 0 0 0 2px var(--acc);
  }
  .mark {
    position: absolute;
    inset: -4px auto -4px;
    width: 2px;
    margin-left: -1px;
    background: var(--ink);
  }
</style>
