<script lang="ts">
import { PATTERNS, type Pattern, sortedPatterns } from '../core/library/exercise';
import { toggled, togglePattern } from '../core/library/tags';
import { EX, LIB, PATTERN_EXAMPLES, PATTERN_LABEL } from '../i18n/de';
import GearPicker from './GearPicker.svelte';
import PatternHelp from './help/PatternHelp.svelte';
import Icon from './ui/Icon.svelte';
import PickField from './ui/PickField.svelte';
import Sheet from './ui/Sheet.svelte';

// Bewegungsmuster wählen: ein Feld zeigt alle mit Symbol, das Blatt lässt mehrere wählen. Im Steckbrief (E-204) und beim Nachtragen (E-215).
interface Props {
  value: readonly Pattern[];
  onchange: (patterns: Pattern[]) => void;
  /** Steht oben im Blatt. */
  hint?: string;
  hideLabel?: boolean;
  /** Für ein ganzes Workout statt einer Übung: Push H und V gehen zusammen, Pull ebenso (E-268). */
  bothDirections?: boolean;
}
let { value, onchange, hint, hideLabel = false, bothDirections = false }: Props = $props();

let open = $state(false);
const items = PATTERNS.map((p) => ({ id: p, icon: p, name: PATTERN_LABEL[p], sub: PATTERN_EXAMPLES[p].join(', ') }));
const toggle = (p: Pattern) => onchange(bothDirections ? sortedPatterns(toggled(value, p)) : togglePattern(value, p));
const text = $derived(value.map((p) => PATTERN_LABEL[p]).join(', ') || EX.noPatterns);
</script>

<PickField label={EX.patterns} {hideLabel} value={text} onclick={() => (open = true)}>
  <span class="chosen">
    {#each value as p (p)}<span class="one"><i><Icon name={p} size={24} /></i>{PATTERN_LABEL[p]}</span>
    {:else}<span class="one"><i><Icon name="none" size={24} /></i>{EX.noPatterns}</span>{/each}
  </span>
</PickField>

{#if open}
  <Sheet title={EX.patterns} onclose={() => (open = false)}>
    {#if hint}<div class="titled"><p class="hint">{hint}</p><PatternHelp /></div>{/if}
    <div role="group" aria-label={EX.patterns}>
      <GearPicker {items} selected={new Set(value)} ontoggle={(id) => toggle(id as Pattern)} />
    </div>
    <button class="pill solid" onclick={() => (open = false)}>{LIB.done}</button>
  </Sheet>
{/if}

<style>
  .chosen {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 16px;
    margin-left: -6px;
  }
  .one {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  /* Wie das Symbol in den anderen Auswahlfeldern. */
  i {
    width: 40px;
    height: 40px;
    display: grid;
    place-items: center;
    border-radius: 50%;
    background: var(--acc-soft);
    color: var(--acc-ink);
  }
  .hint {
    margin: 0;
    font-size: 14px;
    color: var(--ink2);
  }
</style>
