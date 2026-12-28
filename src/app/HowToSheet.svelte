<script lang="ts">
import type { Exercise } from '../core/library/exercise';
import { EX } from '../i18n/de';
import { router } from './router.svelte';
import Icon from './ui/Icon.svelte';
import LinkRow from './ui/LinkRow.svelte';
import Sheet from './ui/Sheet.svelte';
import YouTube from './ui/YouTube.svelte';

// Blatt „Ausführung“ (E-305): Video, Beschreibung, Bewegungsstandard und Hinweis einer Übung, dasselbe im Steckbrief und im Briefing.
interface Props {
  exercise: Exercise;
  /** Außerhalb des Steckbriefs: Zeile dorthin. */
  link?: boolean;
  onclose: () => void;
}
let { exercise: e, link = false, onclose }: Props = $props();
</script>

<Sheet title={e.name} {onclose}>
  {#if e.video}<YouTube video={e.video} name={e.name} figure={e.patterns[0] ?? 'body'} />{/if}
  {#if e.description}<p>{e.description}</p>{/if}
  {#if e.standard}
    <section>
      <h3>{EX.standard}</h3>
      <ul>
        {#each e.standard.split('\n') as point, i (i)}<li><Icon name="check" /><span>{point}</span></li>{/each}
      </ul>
    </section>
  {/if}
  {#if e.cue}
    <section>
      <h3>{EX.cue}</h3>
      <p>{e.cue}</p>
    </section>
  {/if}
  {#if link}
    <LinkRow title={EX.profile} sub={EX.profileSub} onclick={() => router.go({ tab: 'bibliothek', view: 'uebung', id: e.id })} />
  {/if}
</Sheet>

<style>
  p,
  li {
    margin: 0;
    font-size: 16px;
    line-height: 1.4;
    overflow-wrap: anywhere;
  }
  p {
    white-space: pre-line;
  }
  h3 {
    margin: 0 0 6px;
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  li {
    display: flex;
    gap: 8px;
  }
  li :global(svg) {
    margin-top: 1px;
    color: var(--acc-ink);
  }
</style>
