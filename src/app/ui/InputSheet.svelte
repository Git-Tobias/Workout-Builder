<script lang="ts">
import { EX, failure, W } from '../../i18n/de';
import Sheet from './Sheet.svelte';

// Ein Eingabefeld im Blatt von unten: Name oder kg. `read` prüft und liefert eine Fehlermeldung, wenn etwas nicht stimmt.
// `onsave` wirft, wenn Speichern nicht geht: Der Grund steht dann hier im Blatt, das offen bleibt (P-19, B-197).
interface Props {
  title: string;
  label: string;
  hint?: string;
  value: string;
  numeric?: boolean;
  placeholder?: string;
  read: (text: string) => { ok: true } | { ok: false; error: string };
  onsave: (text: string) => Promise<void> | void;
  onclose: () => void;
  children?: import('svelte').Snippet;
}
let { title, label, hint, value, numeric = false, placeholder, read, onsave, onclose, children }: Props = $props();

// svelte-ignore state_referenced_locally
let text = $state(value);
let error = $state('');

async function save() {
  const r = read(text);
  if (!r.ok) {
    error = r.error;
    return;
  }
  try {
    await onsave(text);
  } catch (e) {
    error = failure(EX.saveError, e);
  }
}
</script>

<Sheet {title} {onclose}>
  <label class="field">
    <span>{#if label !== title}{label}{/if}{#if hint}<small>{hint}</small>{/if}</span>
    <!-- svelte-ignore a11y_autofocus -->
    <input
      autofocus
      aria-label={label}
      inputmode={numeric ? 'decimal' : 'text'}
      autocomplete="off"
      {placeholder}
      value={text}
      aria-invalid={!!error}
      oninput={(e) => {
        text = e.currentTarget.value;
        error = '';
      }}
      onkeydown={(e) => e.key === 'Enter' && save()}
    />
  </label>
  {#if error}<p class="error" role="alert">{error}</p>{/if}
  {@render children?.()}
  <div class="pair">
    <button class="pill outline" onclick={onclose}>{W.cancel}</button>
    <button class="pill solid" onclick={save}>{W.apply}</button>
  </div>
</Sheet>

<style>
  .field {
    display: flex;
    flex-direction: column;
    gap: 6px;
    font-size: 14px;
    color: var(--ink2);
  }
  .field > span {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  small {
    font-size: 12px;
  }
  input {
    font: inherit;
    font-size: 22px;
    font-weight: 750;
    color: var(--ink);
    background: var(--bg);
    border: 1.5px solid var(--line2);
    border-radius: var(--r-inner);
    min-height: 56px;
    padding: 8px 14px;
  }
  input:focus {
    outline: 0;
    border-color: var(--acc-ink);
  }
  input[aria-invalid="true"] {
    border-color: var(--err);
  }
  .pair {
    display: flex;
    gap: 10px;
  }
  .pair .pill {
    flex: 1;
  }
</style>
