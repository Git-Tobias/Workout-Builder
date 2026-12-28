<script lang="ts" generics="T extends { readonly id: string; readonly module: Module }">
import type { Snippet } from 'svelte';
import type { Module } from '../../core/timer/model';
import { groupByRole } from '../../core/workout/saved-module';

// Gespeicherte Module nach Rolle (E-285), zum Einsetzen und zum Bearbeiten gleich.
let { items, row }: { items: readonly T[]; row: Snippet<[T]> } = $props();
</script>

{#each groupByRole(items) as g (g.role)}
  <section>
    <h3>{g.role}</h3>
    {#each g.list as x (x.id)}{@render row(x)}{/each}
  </section>
{/each}

<style>
  h3 {
    margin: 4px 0 0;
    font-size: 14px;
    font-weight: 750;
    color: var(--ink2);
  }
</style>
