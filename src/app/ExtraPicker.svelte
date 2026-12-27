<script lang="ts">
import { EXTRA_TYPES, type ExtraType } from '../core/equipment/extra';
import { EQ, EXTRA_HINT, EXTRA_LABEL } from '../i18n/de';
import CheckList from './ui/CheckList.svelte';

// „Als Zusatz“ (E-161, E-164): je Zusatz-Art eine Zeile mit Haken und Beispiel, mehrere wählbar.
interface Props {
  selected: readonly ExtraType[];
  /** Ohne Gewichte wirkt kein Zusatz: Hinweis, sobald einer gewählt ist. */
  noWeights?: boolean;
  ontoggle: (t: ExtraType) => void;
}
let { selected, noWeights = false, ontoggle }: Props = $props();
</script>

<p class="hint">{EQ.asExtraIntro}</p>
{#if noWeights && selected.length}<p class="callout">{EQ.asExtraNoWeights}</p>{/if}
<CheckList
  label={EQ.asExtra}
  items={EXTRA_TYPES.map((t) => ({ id: t, name: EXTRA_LABEL[t], sub: EXTRA_HINT[t] }))}
  {selected}
  ontoggle={(id) => ontoggle(id as ExtraType)}
/>

<style>
  .hint {
    margin: 0;
    font-size: 14px;
    color: var(--ink2);
  }
</style>
