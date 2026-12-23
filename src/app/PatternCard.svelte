<script lang="ts">
import { freeSecondary } from '../core/library/edit';
import { DEFAULT_SECONDARY_FACTOR, type Exercise, PATTERNS, type Pattern } from '../core/library/exercise';
import { EX, num, PATTERN_EXAMPLES, PATTERN_LABEL } from '../i18n/de';
import ChoiceSheet from './ui/ChoiceSheet.svelte';
import Icon from './ui/Icon.svelte';
import PickField from './ui/PickField.svelte';

// Karte „Bewegungsmuster“ beim Bearbeiten (E-173): oben das Hauptmuster als Auswahlfeld, darunter je Nebenmuster eine Zeile mit
// Balken für den Faktor (E-170). Das Hauptmuster zählt immer voll und hat darum keinen Balken.
interface Props {
  exercise: Exercise;
  onchange: (e: Exercise) => void;
}
let { exercise: e, onchange }: Props = $props();

const STEPS = [0.25, 0.5, 0.75, 1];
const NONE = '';
const free = $derived(freeSecondary(e, PATTERNS));
let picking = $state<'primary' | 'secondary' | undefined>();

const choice = (p: Pattern) => ({ id: p as string, name: PATTERN_LABEL[p], icon: p, sub: PATTERN_EXAMPLES[p].join(', ') });
const choices = $derived(
  picking === 'primary'
    ? [{ id: NONE, name: EX.noPrimary, icon: 'none' as const, sub: EX.noPrimaryHint }, ...PATTERNS.map(choice)]
    : free.map(choice),
);

function setPrimary(p: Pattern | undefined) {
  const { primary: _, ...rest } = e;
  // Wird ein Nebenmuster zum Hauptmuster, fällt es als Nebenmuster weg.
  onchange({ ...rest, ...(p ? { primary: p } : {}), secondary: e.secondary.filter((s) => s.pattern !== p) });
}

function choose(id: string) {
  const p = id === NONE ? undefined : (id as Pattern);
  if (picking === 'primary') setPrimary(p);
  else if (p) onchange({ ...e, secondary: [...e.secondary, { pattern: p, factor: DEFAULT_SECONDARY_FACTOR }] });
  picking = undefined;
}

const setFactor = (p: Pattern, factor: number) =>
  onchange({ ...e, secondary: e.secondary.map((s) => (s.pattern === p ? { ...s, factor } : s)) });
const remove = (p: Pattern) => onchange({ ...e, secondary: e.secondary.filter((s) => s.pattern !== p) });
</script>

<section class="card">
  <h2>{EX.patterns}</h2>
  <PickField label={EX.primary} value={e.primary ? PATTERN_LABEL[e.primary] : EX.noPrimary} onclick={() => (picking = 'primary')}>
    {#snippet lead()}<Icon name={e.primary ?? 'none'} size={24} />{/snippet}
  </PickField>
  <div class="secondary">
    <span class="label">{EX.secondary}{#if e.secondary.length}<small>{EX.factorHint}</small>{/if}</span>
    {#each e.secondary as s (s.pattern)}
      <div class="row">
        <b><Icon name={s.pattern} />{PATTERN_LABEL[s.pattern]}</b>
        <span class="bar">
          {#each STEPS as step (step)}<i class:on={s.factor >= step || step === STEPS[0]}></i>{/each}
          <input
            type="range"
            min="0.25"
            max="1"
            step="0.25"
            value={s.factor}
            aria-label="{EX.factor} {PATTERN_LABEL[s.pattern]}"
            aria-valuetext={num(s.factor)}
            oninput={(ev) => setFactor(s.pattern, Number(ev.currentTarget.value))}
          />
        </span>
        <span class="value">{num(s.factor)}</span>
        <button class="icon" aria-label="{EX.remove}: {PATTERN_LABEL[s.pattern]}" onclick={() => remove(s.pattern)}>
          <Icon name="close" />
        </button>
      </div>
    {/each}
    {#if free.length}
      <button class="add" aria-haspopup="dialog" aria-label={EX.addSecondary} onclick={() => (picking = 'secondary')}><Icon name="plus" /> {EX.addShort}</button>
    {/if}
  </div>
</section>

{#if picking}
  <ChoiceSheet
    title={picking === 'primary' ? EX.primary : EX.secondary}
    {choices}
    value={(picking === 'primary' && e.primary) || NONE}
    onchoose={choose}
    onclose={() => (picking = undefined)}
  />
{/if}

<style>
  .card {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  h2 {
    margin: 0;
    font-size: 18px;
    font-weight: 750;
  }
  .secondary {
    margin-top: 8px;
  }
  .label {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    font-size: 14px;
    color: var(--ink2);
  }
  small {
    font-size: 13px;
  }
  .row {
    display: grid;
    grid-template-columns: minmax(92px, 1fr) minmax(88px, 140px) 36px 40px;
    align-items: center;
    column-gap: 8px;
    min-height: 56px;
    border-bottom: 1px solid var(--line);
  }
  b {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 16px;
    font-weight: 750;
  }
  .bar {
    position: relative;
    height: 48px;
    display: flex;
    align-items: center;
    gap: 4px;
    border-radius: var(--r-inner);
  }
  .bar:focus-within {
    outline: 2px solid var(--acc-ink);
    outline-offset: 2px;
  }
  i {
    flex: 1;
    height: 12px;
    border-radius: 4px;
    background: var(--line2);
  }
  i.on {
    background: var(--acc-ink);
  }
  /* Regler unsichtbar über dem Balken; der Knopf ist ein Viertel breit, damit Tippen genau das Feld trifft. */
  .bar input {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    margin: 0;
    opacity: 0;
    cursor: pointer;
    touch-action: pan-y;
    appearance: none;
  }
  .bar input::-webkit-slider-thumb {
    appearance: none;
    width: 28px;
    height: 48px;
  }
  .bar input::-moz-range-thumb {
    width: 28px;
    height: 48px;
    border: 0;
  }
  .value {
    font-size: 16px;
    font-weight: 750;
    text-align: right;
  }
  .icon {
    width: 48px;
    height: 48px;
    margin: 0 -8px 0 0;
    display: grid;
    place-items: center;
    color: var(--ink2);
  }
  .add {
    align-self: flex-start;
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 48px;
    padding: 0;
    font-size: 16px;
    font-weight: 750;
    color: var(--acc-ink);
  }
</style>
