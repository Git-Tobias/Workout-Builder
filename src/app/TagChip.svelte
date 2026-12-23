<script lang="ts" generics="T extends string">
import { toggled } from '../core/library/tags';
import { LIB } from '../i18n/de';
import Icon from './ui/Icon.svelte';
import Sheet from './ui/Sheet.svelte';

// Filter-Chip einer Tag-Kategorie (E-169), wie der Ort-Chip: öffnet ein Blatt, gewählt zeigt er die Tags statt der Kategorie.
interface Props {
  title: string;
  labels: Readonly<Record<T, string>>;
  options: readonly T[];
  selected: readonly T[];
  onchange: (list: T[]) => void;
  /** Reicht einer der gewählten Tags? Sonst müssen alle passen; der Chip sagt es mit „oder“ bzw. „+“ (E-193). */
  any?: boolean;
  toggle?: (list: readonly T[], tag: T) => T[];
}
let { title, labels, options, selected, onchange, any = false, toggle = toggled }: Props = $props();
let open = $state(false);
const text = $derived(
  options
    .filter((o) => selected.includes(o))
    .map((o) => labels[o])
    .join(any ? LIB.or : ' + '),
);
</script>

<button class="chip tagchip" aria-pressed={selected.length > 0} aria-haspopup="dialog" aria-label={text ? `${title}: ${text}` : title} onclick={() => (open = true)}>
  <span class="name">{text || title}</span>
  <Icon name="down" size={16} />
</button>

{#if open}
  <Sheet {title} onclose={() => (open = false)}>
    <div class="options" role="group" aria-label={title}>
      {#each options as o (o)}
        <button class="chip" aria-pressed={selected.includes(o)} onclick={() => onchange(toggle(selected, o))}>{labels[o]}</button>
      {/each}
    </div>
    <button class="pill solid" onclick={() => (open = false)}>{LIB.done}</button>
  </Sheet>
{/if}

<style>
  /* Im waagerecht scrollenden Chip-Band nie schrumpfen; viele Tags kürzen mit „…“ (P-12). */
  .tagchip {
    flex: none;
  }
  .name {
    max-width: 180px;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .options {
    display: flex;
    flex-wrap: wrap;
    gap: 16px 8px;
    padding: 8px 0;
  }
</style>
