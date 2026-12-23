<script lang="ts">
import type { Settings } from '../core/settings';
import { settings } from './settings.svelte';

// Fehler beim Speichern, direkt an der Zeile, die ihn ausgelöst hat (P-19).
let { name }: { name: keyof Settings } = $props();
</script>

{#if settings.error?.name === name}<p class="error" role="alert">{settings.error.text}</p>{/if}
