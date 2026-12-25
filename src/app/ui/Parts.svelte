<script lang="ts">
// Angaben mit „·“ dazwischen: Umbrechen nur am Punkt, nie in „3 Runden“ oder „10-8-6-4-2“ (P-12, B-190). Ein Teil, der allein breiter
// ist als die Zeile, bricht in sich um.
let { text }: { text: string } = $props();
const parts = $derived(text.split(' · '));
</script>

{#each parts as part, i (i)}{#if i}{' '}{/if}<span>{part}{i < parts.length - 1 ? ' ·' : ''}</span>{/each}

<style>
  span {
    display: inline-block;
  }
</style>
