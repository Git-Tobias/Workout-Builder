<script lang="ts">
import { newId } from '../../adapters/ids';
import type { Module } from '../../core/timer/model';
import type { StoredWorkout } from '../../core/workout/schema';
import { parseWorkoutText, workoutToText } from '../../core/workout/text';
import { ED, equipLabelAt } from '../../i18n/de';
import { equipment } from '../equipment.svelte';
import { library } from '../library.svelte';
import Sheet from '../ui/Sheet.svelte';

// Workout als Text (E-067): eintippen oder einfügen, Vorschau prüfen, übernehmen (rückgängig machbar);
// umgekehrt das Workout als Text kopieren. Nie direkt starten, immer erst zurück in den Editor.
interface Props {
  workout: StoredWorkout;
  onapply: (next: { name?: string; modules: readonly Module[] }) => void;
  onclose: () => void;
}
let { workout, onapply, onclose }: Props = $props();

// Startwert einmal beim Öffnen; danach gehört der Text der Eingabe.
const initial = (): string => workoutToText(workout);
let text = $state(initial());
let copied = $state(false);
let error = $state('');

const place = $derived(equipment.location(workout.place));
const parsed = $derived(
  parseWorkoutText(text, {
    exercises: library.exercises,
    location: place,
    bodyweight: equipment.bodyweight?.kg,
    equipLabel: (ex, load) => equipLabelAt(ex, place, load),
    newId,
    before: workout.modules.flatMap((m) => m.entries),
  }),
);
const count = $derived(parsed.modules.reduce((n, m) => n + m.entries.length, 0));

/** Vorschlag übernehmen: den unbekannten Namen in seiner Zeile ersetzen. */
function replace(line: number, name: string, by: string) {
  const lines = text.split('\n');
  const l = lines[line - 1];
  if (l === undefined) return;
  lines[line - 1] = l.replace(name, by);
  text = lines.join('\n');
}

async function copy() {
  try {
    await navigator.clipboard.writeText(text);
    copied = true;
  } catch (e) {
    error = `${ED.copyError} ${String(e)}`;
  }
}
</script>

<Sheet title={ED.textTitle} {onclose}>
  <p class="hint">{ED.textHint}</p>
  <textarea aria-label={ED.textTitle} rows="12" spellcheck="false" bind:value={text}></textarea>
  <p class="preview" aria-live="polite">{ED.textPreview(parsed.modules.length, count, parsed.unknown.length)}</p>
  {#each parsed.unknown as u (u.line)}
    <div class="unknown">
      <span>{ED.textUnknown(u.line, u.name)}</span>
      {#if u.suggestions.length}
        <div class="chips">
          {#each u.suggestions as s (s)}<button class="chip" onclick={() => replace(u.line, u.name, s)}>{s}</button>{/each}
        </div>
      {/if}
    </div>
  {/each}
  {#if error}<p class="error" role="alert">{error}</p>{/if}
  <div class="row">
    <button class="pill outline" onclick={copy}>{copied ? ED.copied : ED.copy}</button>
    <button
      class="pill solid"
      disabled={!parsed.modules.length}
      onclick={() => onapply({ ...(parsed.name ? { name: parsed.name } : {}), modules: parsed.modules })}>{ED.textApply}</button
    >
  </div>
</Sheet>

<style>
  .hint,
  .preview {
    margin: 0;
    font-size: 13px;
    color: var(--ink2);
  }
  .preview {
    font-weight: 700;
    color: var(--ink);
  }
  textarea {
    resize: vertical;
    min-height: 220px;
    padding: 12px 14px;
    border-radius: var(--r-inner);
    border: 1.5px solid var(--line2);
    background: var(--bg);
    color: var(--ink);
    font: inherit;
    font-size: 16px;
    line-height: 1.45;
  }
  textarea:focus {
    outline: 0;
    border-color: var(--acc-ink);
  }
  .unknown {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 10px 14px;
    border-radius: var(--r-inner);
    background: var(--warn-bg);
    color: var(--warn-fg);
    font-size: 14px;
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .row {
    display: flex;
    gap: 10px;
  }
  .row .pill {
    flex: 1;
  }
  .row .solid {
    flex: 1.4;
  }
  .solid:disabled {
    opacity: 0.4;
  }
</style>
