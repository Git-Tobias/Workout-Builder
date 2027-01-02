<script lang="ts">
// Kleiner Titel in der festen Kopfzeile, sobald der große aus dem Bild ist (E-346). Nur für das Auge: Vorleser haben die Überschrift.
interface Props {
  title: string;
  /** Die wichtigste Angabe dazu. */
  sub?: string | undefined;
  on: boolean;
}
let { title, sub, on }: Props = $props();
</script>

<span class={{ on }} aria-hidden="true">
  <b>{title}</b>
  {#if sub}<small>{sub}</small>{/if}
</span>

<style>
  span {
    flex: 1;
    min-width: 0;
    opacity: 0;
    translate: 0 8px;
  }
  .on {
    opacity: 1;
    translate: 0 0;
  }
  b,
  small {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  b {
    font-size: 16px;
    line-height: 20px;
    font-weight: 750;
  }
  small {
    line-height: 16px;
  }
  @media (prefers-reduced-motion: no-preference) {
    span {
      transition: 0.15s ease-out;
      transition-property: opacity, translate;
    }
  }
</style>
