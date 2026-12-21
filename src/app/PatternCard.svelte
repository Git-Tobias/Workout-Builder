<script lang="ts">
import { freeSecondary } from '../core/library/edit';
import { DEFAULT_SECONDARY_FACTOR, type Exercise, PATTERNS, type Pattern } from '../core/library/exercise';
import { EX, num, PATTERN_LABEL } from '../i18n/de';

// Karte „Muster“ beim Bearbeiten (E-170): je Muster eine Zeile, der Balken zeigt und stellt den Faktor.
interface Props {
  exercise: Exercise;
  onchange: (e: Exercise) => void;
}
let { exercise: e, onchange }: Props = $props();

const STEPS = [0.25, 0.5, 0.75, 1];
const free = $derived(freeSecondary(e, PATTERNS));

function setPrimary(v: string) {
  const { primary: _, ...rest } = e;
  const p = v ? (v as Pattern) : undefined;
  // Wird ein Nebenmuster zum Hauptmuster, fällt es als Nebenmuster weg.
  onchange({ ...rest, ...(p ? { primary: p } : {}), secondary: e.secondary.filter((s) => s.pattern !== p) });
}

const add = (p: Pattern) => onchange({ ...e, secondary: [...e.secondary, { pattern: p, factor: DEFAULT_SECONDARY_FACTOR }] });
const change = (i: number, patch: Partial<{ pattern: Pattern; factor: number }>) =>
  onchange({ ...e, secondary: e.secondary.map((s, k) => (k === i ? { ...s, ...patch } : s)) });
const remove = (i: number) => onchange({ ...e, secondary: e.secondary.filter((_, k) => k !== i) });
</script>

{#snippet name(text: string, role: string)}
  <span class="name">
    <b>{text}<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" /></svg></b>
    <small>{role}</small>
  </span>
{/snippet}

{#snippet segments(factor: number)}
  {#each STEPS as s (s)}<i class:on={factor >= s || s === STEPS[0]}></i>{/each}
{/snippet}

<section class="card">
  <h2>{EX.patterns}</h2>
  <div class="row">
    <div class="pick" class:wide={!e.primary}>
      {@render name(e.primary ? PATTERN_LABEL[e.primary] : EX.noPrimary, EX.primary)}
      <select aria-label={EX.primary} value={e.primary ?? ''} onchange={(ev) => setPrimary(ev.currentTarget.value)}>
        <option value="">{EX.noPrimary}</option>
        {#each PATTERNS as p (p)}<option value={p}>{PATTERN_LABEL[p]}</option>{/each}
      </select>
    </div>
    {#if e.primary}
      <!-- Das Hauptmuster zählt immer voll. -->
      <span class="bar" aria-hidden="true">{@render segments(1)}</span>
      <span class="value">{num(1)}</span>
    {/if}
  </div>
  {#each e.secondary as s, i (i)}
    <div class="row">
      <div class="pick">
        {@render name(PATTERN_LABEL[s.pattern], EX.secondary)}
        <select aria-label="{EX.secondary} {i + 1}" value={s.pattern} onchange={(ev) => change(i, { pattern: ev.currentTarget.value as Pattern })}>
          {#each PATTERNS as p (p)}<option value={p} disabled={p !== s.pattern && !free.includes(p)}>{PATTERN_LABEL[p]}</option>{/each}
        </select>
      </div>
      <span class="bar">
        {@render segments(s.factor)}
        <input
          type="range"
          min="0.25"
          max="1"
          step="0.25"
          value={s.factor}
          aria-label="{EX.factor} {PATTERN_LABEL[s.pattern]}"
          aria-valuetext={num(s.factor)}
          oninput={(ev) => change(i, { factor: Number(ev.currentTarget.value) })}
        />
      </span>
      <span class="value">{num(s.factor)}</span>
      <button class="icon" aria-label="{EX.remove}: {PATTERN_LABEL[s.pattern]}" onclick={() => remove(i)}>
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" /></svg>
      </button>
    </div>
  {/each}
  {#if free.length}
    <div class="pick add">
      <span aria-hidden="true">+ {EX.secondary}</span>
      <select
        aria-label={EX.addSecondary}
        value=""
        onchange={(ev) => {
          add(ev.currentTarget.value as Pattern);
          ev.currentTarget.value = '';
        }}
      >
        <option value="" disabled hidden></option>
        {#each free as p (p)}<option value={p}>{PATTERN_LABEL[p]}</option>{/each}
      </select>
    </div>
  {/if}
</section>

<style>
  h2 {
    margin: 0;
    font-size: 18px;
    font-weight: 750;
  }
  .row {
    display: grid;
    grid-template-columns: minmax(82px, 1fr) minmax(88px, 124px) 36px 40px;
    align-items: center;
    column-gap: 8px;
    min-height: 56px;
    border-bottom: 1px solid var(--line);
  }
  /* Das Auswahlfeld liegt unsichtbar über dem Namen: so öffnet sich die Auswahl des Handys. */
  .pick {
    position: relative;
    min-height: 48px;
    display: flex;
    align-items: center;
    border-radius: 12px;
  }
  .pick.wide {
    grid-column: 1 / -1;
  }
  .pick select {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    opacity: 0;
    font-size: 16px;
    cursor: pointer;
  }
  .pick:focus-within,
  .bar:focus-within {
    outline: 2px solid var(--acc-ink);
    outline-offset: 2px;
  }
  .name {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  b {
    display: flex;
    align-items: center;
    gap: 4px;
    font-size: 16px;
    font-weight: 750;
  }
  small {
    font-size: 13px;
    color: var(--ink2);
  }
  .bar {
    position: relative;
    height: 48px;
    display: flex;
    align-items: center;
    gap: 4px;
    border-radius: 12px;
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
    font-size: 16px;
    font-weight: 750;
    color: var(--acc-ink);
  }
</style>
