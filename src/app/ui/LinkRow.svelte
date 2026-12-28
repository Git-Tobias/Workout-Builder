<script lang="ts">
import type { Snippet } from 'svelte';
import Icon from './Icon.svelte';

// Zeile, die weiterführt oder etwas hinzufügt: Titel, Zusatz darunter, Wert rechts, Pfeil oder Plus (Entwurf O-Orte, O-Ort, Profil).
interface Props {
  title: string;
  sub?: string | undefined;
  value?: string | undefined;
  badge?: string | undefined;
  /** Symbol links, z. B. das Equipment-Symbol (E-151). */
  lead?: Snippet | undefined;
  /** Zusatz im Hinweis-Ton, z. B. „nichts Passendes“ (E-154). */
  warn?: boolean;
  /** Warum es gerade nicht passt („Am Ort fehlt: Rower“); die Zeile ist dann blasser, geht aber (E-285). */
  gaps?: readonly string[];
  icon?: 'right' | 'plus';
  onclick: () => void;
}
let { title, sub, value, badge, lead, warn = false, gaps = [], icon = 'right', onclick }: Props = $props();
</script>

<button class="row" {onclick}>
  {#if lead}<span class="lead">{@render lead()}</span>{/if}
  <span class="text">
    <span class={['title', { dim: gaps.length }]}>{title}{#if badge}<span class="badge">{badge}</span>{/if}</span>
    {#if sub}<small class={{ warn }}>{sub}</small>{/if}
    {#each gaps as gap (gap)}<small class="warn">{gap}</small>{/each}
  </span>
  {#if value}<span class="value">{value}</span>{/if}
  <Icon name={icon} />
</button>

<style>
  .lead {
    flex: none;
    width: 40px;
    height: 40px;
    display: grid;
    place-items: center;
    border-radius: 50%;
    background: var(--acc-soft);
    color: var(--acc-ink);
  }
  .row {
    width: 100%;
    min-height: 64px;
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 8px 0;
    text-align: left;
    border-bottom: 1px solid var(--line);
  }
  .row:last-child {
    border-bottom: 0;
  }
  .text {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .title {
    display: flex;
    align-items: center;
    gap: 8px;
    /* Ein langes Wort im eigenen Namen bricht um, statt über den Wert zu laufen (B-252). */
    overflow-wrap: anywhere;
    font-size: 16px;
    font-weight: 750;
  }
  .dim {
    color: var(--ink2);
  }
  .badge {
    padding: 2px 10px;
    border-radius: 999px;
    background: var(--acc-soft);
    color: var(--acc-ink);
    font-size: 13px;
    font-weight: 700;
  }
  small {
    font-size: 13px;
    color: var(--ink2);
    overflow: hidden;
    text-overflow: ellipsis;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
  }
  .value {
    max-width: 55%;
    overflow: hidden;
    text-overflow: ellipsis;
    font-size: 14px;
    color: var(--ink2);
    white-space: nowrap;
  }
  .row > :global(svg:last-child) {
    flex-shrink: 0;
    color: var(--ink2);
  }
  small.warn {
    color: var(--warn-fg);
    font-weight: 650;
  }
</style>
