<script lang="ts">
import { type Exercise, PATTERNS, type Pattern, sortedPatterns } from '../core/library/exercise';
import { toggled } from '../core/library/tags';
import { EX, LIB, PATTERN_EXAMPLES, PATTERN_LABEL } from '../i18n/de';
import GearPicker from './GearPicker.svelte';
import Icon from './ui/Icon.svelte';
import PickField from './ui/PickField.svelte';
import Sheet from './ui/Sheet.svelte';

// Karte „Bewegungsmuster“ beim Bearbeiten (E-204): ein Auswahlfeld zeigt alle Muster mit Symbol, das Blatt lässt mehrere wählen.
interface Props {
  exercise: Exercise;
  onchange: (e: Exercise) => void;
}
let { exercise: e, onchange }: Props = $props();

let open = $state(false);
const items = PATTERNS.map((p) => ({ id: p, icon: p, name: PATTERN_LABEL[p], sub: PATTERN_EXAMPLES[p].join(', ') }));
const text = $derived(e.patterns.map((p) => PATTERN_LABEL[p]).join(', ') || EX.noPatterns);
const toggle = (id: string) => onchange({ ...e, patterns: sortedPatterns(toggled(e.patterns, id as Pattern)) });
</script>

<section class="card">
  <h2>{EX.patterns}</h2>
  <PickField label={EX.patterns} hideLabel value={text} onclick={() => (open = true)}>
    <span class="chosen">
      {#each e.patterns as p (p)}<span class="one"><i><Icon name={p} size={24} /></i>{PATTERN_LABEL[p]}</span>
      {:else}<span class="one"><i><Icon name="none" size={24} /></i>{EX.noPatterns}</span>{/each}
    </span>
  </PickField>
</section>

{#if open}
  <Sheet title={EX.patterns} onclose={() => (open = false)}>
    <p class="hint">{EX.patternsHint}</p>
    <div role="group" aria-label={EX.patterns}>
      <GearPicker {items} selected={new Set(e.patterns)} ontoggle={toggle} />
    </div>
    <button class="pill solid" onclick={() => (open = false)}>{LIB.done}</button>
  </Sheet>
{/if}

<style>
  .card {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  h2 {
    margin: 0;
    font-size: 18px;
    font-weight: 750;
  }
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
