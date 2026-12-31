<script lang="ts">
import { ED, failure, REPORT } from '../i18n/de';

// Kopiert den Fehlerbericht (E-331); steht im Blatt „Fehlerbericht“ und dort, wo eine Seite abgestürzt ist.
let { text, solid = false }: { text: () => string; solid?: boolean } = $props();

let copied = $state(false);
let error = $state('');

async function copy() {
  copied = false;
  error = '';
  try {
    await navigator.clipboard.writeText(text());
    copied = true;
  } catch (e) {
    error = failure(ED.copyError, e);
  }
}
</script>

{#if error}<p class="error" role="alert">{error}</p>{/if}
<button class={['pill', solid ? 'solid' : 'outline']} onclick={copy}>{copied ? ED.copied : REPORT.copy}</button>
