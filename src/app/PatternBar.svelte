<script lang="ts">
// Balken eines Musters (E-203): gefüllt = gemacht, Rand = geplant, grau = fehlt zum Ziel. Nur Bild, die Zahlen stehen daneben.
interface Props {
  done: number;
  planned: number;
  /** Einheiten des Ziels; 0 = keins. */
  goal: number;
  /** Breite in Einheiten ohne Ziel, damit alle Zeilen denselben Maßstab haben. */
  scale: number;
  /** Ein durchgehender Balken statt einzelner Felder, wenn es viele sind. */
  solid?: boolean;
  thin?: boolean;
}
let { done, planned, goal, scale, solid = false, thin = false }: Props = $props();
const fields = $derived(Math.max(goal, done + planned));
const kind = (i: number) => (i < done ? 'done' : i < done + planned ? 'planned' : 'open');
</script>

<span class="bar" class:thin class:free={!goal} style:--n={scale} aria-hidden="true">
  {#if solid}
    {#if done}<i class="done" style:flex-grow={done}></i>{/if}
    {#if planned}<i class="planned" style:flex-grow={planned}></i>{/if}
    {#if scale > done + planned}<i class="gap" style:flex-grow={scale - done - planned}></i>{/if}
  {:else}
    {#each { length: fields }, i}<i class={kind(i)}></i>{/each}
  {/if}
</span>

<style>
  .bar {
    display: flex;
    gap: 3px;
    width: 100%;
    height: 10px;
  }
  .thin {
    height: 8px;
  }
  i {
    flex: 1 1 0;
    min-width: 0;
    border-radius: 4px;
  }
  .free i:not([style]) {
    flex: 0 0 min(24px, calc((100% - (var(--n) - 1) * 3px) / var(--n)));
  }
  .done {
    background: var(--acc);
  }
  .planned {
    box-shadow: inset 0 0 0 2px var(--acc);
  }
  /* Schmaler sähe der Rand wie eine Null aus. */
  .planned[style] {
    min-width: 12px;
  }
  .open {
    background: var(--chip);
    box-shadow: inset 0 0 0 1px var(--line2);
  }
</style>
