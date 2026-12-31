<script lang="ts">
import { REPORT } from '../i18n/de';
import CopyReport from './CopyReport.svelte';
import { report } from './report';
import Sheet from './ui/Sheet.svelte';

// „Fehlerbericht“ im Profil (E-331): Man sieht vor dem Kopieren genau, was darin steht.
let { onclose }: { onclose: () => void } = $props();

const text = report();
</script>

<Sheet title={REPORT.title} {onclose}>
  <p class="hint">{REPORT.hint}</p>
  <pre>{text}</pre>
  <CopyReport text={() => text} solid />
</Sheet>

<style>
  pre {
    margin: 0;
    padding: 12px 16px;
    border-radius: var(--r-inner);
    background: var(--bg);
    font: inherit;
    font-size: 13px;
    line-height: 20px;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    user-select: text;
    -webkit-user-select: text;
  }
</style>
