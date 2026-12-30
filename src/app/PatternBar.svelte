<script lang="ts">
// Balken eines Musters (E-203): gefüllt = gemacht, Rand = geplant, grau = fehlt zum Ziel. Nur Bild, die Zahlen stehen daneben.
interface Props {
  done: number;
  planned: number;
  /** Einheiten des Ziels; 0 = keins. */
  goal: number;
  /** Breite in Einheiten ohne Ziel, damit alle Zeilen denselben Maßstab haben. */
  scale: number;
  /** Ein durchgehender Balken statt einzelner Felder, wenn es viele sind; ohne `even` endet er beim Ziel. */
  solid?: boolean;
  thin?: boolean;
  /** Auch mit Ziel im gemeinsamen Maßstab, das Ziel als Strich: 3 Einheiten sind überall gleich lang (E-324). */
  even?: boolean;
}
let { done, planned, goal, scale, solid = false, thin = false, even = false }: Props = $props();
const fields = $derived(Math.max(goal, done + planned));
const kind = (i: number) => (i < done ? 'done' : i < done + planned ? 'planned' : 'open');
</script>

<span class={['bar', { thin, even, free: !goal }]} style:--n={scale} aria-hidden="true">
  {#if solid}
    {#if done}<i class="done" style:flex-grow={done}></i>{/if}
    {#if planned}<i class="planned" style:flex-grow={planned}></i>{/if}
    {#if scale > done + planned}<i class={{ open: goal && !even }} style:flex-grow={scale - done - planned}></i>{/if}
  {:else}
    {#each { length: fields }, i}<i class={kind(i)}></i>{/each}
  {/if}
  {#if even && goal}<em style:--goal={goal}></em>{/if}
</span>

<style>
  .bar {
    position: relative;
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
  /* Dieselbe Farbe wie das Diagramm daneben, dunkel heller. */
  .even {
    --bar: var(--acc-ink);
  }
  .even i:not([style]) {
    flex: 0 0 calc((100% - (var(--n) - 1) * 3px) / var(--n));
  }
  /* In der Lücke hinter dem letzten Feld des Ziels. */
  em {
    position: absolute;
    top: -4px;
    bottom: -4px;
    left: calc((100% + 3px) * var(--goal) / var(--n) - 2.5px);
    width: 2px;
    background: var(--ink);
  }
  .done {
    background: var(--bar, var(--acc));
  }
  .planned {
    box-shadow: inset 0 0 0 2px var(--bar, var(--acc));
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
