<script lang="ts">
import type { Snippet } from 'svelte';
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
  children?: Snippet;
  /** Hinweis unter dem Feld, der sich nach dem Getippten richtet. */
  info?: Snippet<[string]>;
  /** Aufschrift der Taste, wenn „Übernehmen“ nicht passt. */
  action?: (text: string) => string;
}
let {
  title,
  label,
  hint,
  value,
  numeric = false,
  placeholder,
  read,
  onsave,
  onclose,
  children,
  info,
  action = () => W.apply,
}: Props = $props();

// svelte-ignore state_referenced_locally
let text = $state(value);
let error = $state('');
/** Zweimal schnell Enter oder Tippen speichert einmal (B-257). */
let busy = false;

async function save() {
  if (busy) return;
  const r = read(text);
  if (!r.ok) {
    error = r.error;
    return;
  }
  busy = true;
  try {
    await onsave(text);
  } catch (e) {
    error = failure(EX.saveError, e);
  }
  busy = false;
}
</script>

<Sheet {title} {onclose}>
  <label class="field">
    <span>{#if label !== title}{label}{/if}{#if hint}<small>{hint}</small>{/if}</span>
    <!-- svelte-ignore a11y_autofocus -->
    <input
      class="box big"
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
  {@render info?.(text)}
  {@render children?.()}
  <div class="pair">
    <button class="pill outline" onclick={onclose}>{W.cancel}</button>
    <button class="pill solid" onclick={save}>{action(text)}</button>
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
  .pair {
    display: flex;
    gap: 10px;
  }
  .pair .pill {
    flex: 1;
  }
</style>
