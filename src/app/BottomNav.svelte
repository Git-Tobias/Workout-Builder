<script lang="ts">
import { NAV } from '../i18n/de';
import { router, type Tab } from './router.svelte';

// Navigation E-098: Heute · Bibliothek · Start (erhöht, Mitte) · Kalender · Profil.
const tab = $derived(router.route.tab);

function go(t: Tab) {
  router.go(t === 'bibliothek' ? { tab: t, view: 'uebungen' } : { tab: t });
}
</script>

<nav class="nav" aria-label="Hauptnavigation">
  <button class="item" class:on={tab === 'heute'} aria-current={tab === 'heute' ? 'page' : undefined} onclick={() => go('heute')}>
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z" fill="currentColor" /></svg>
    <span>{NAV.today}</span>
  </button>
  <button class="item" class:on={tab === 'bibliothek'} aria-current={tab === 'bibliothek' ? 'page' : undefined} onclick={() => go('bibliothek')}>
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"
      ><path d="M5 4h3v16H5zM10 4h3v16h-3zM15.2 4.6l2.9-.8 4 15.5-2.9.8z" fill="currentColor" /></svg
    >
    <span>{NAV.library}</span>
  </button>
  <button class="item start" class:on={tab === 'start'} aria-current={tab === 'start' ? 'page' : undefined} onclick={() => go('start')}>
    <span class="disc"><svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor" /></svg></span>
    <span>{NAV.start}</span>
  </button>
  <button class="item" class:on={tab === 'kalender'} aria-current={tab === 'kalender' ? 'page' : undefined} onclick={() => go('kalender')}>
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"
      ><path d="M7 3v3M17 3v3M4 8h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" /></svg
    >
    <span>{NAV.calendar}</span>
  </button>
  <button class="item" class:on={tab === 'profil'} aria-current={tab === 'profil' ? 'page' : undefined} onclick={() => go('profil')}>
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"
      ><circle cx="12" cy="8" r="4" fill="currentColor" /><path d="M4 20c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5z" fill="currentColor" /></svg
    >
    <span>{NAV.profile}</span>
  </button>
</nav>

<style>
  .nav {
    position: fixed;
    inset: auto 0 0 0;
    z-index: 10;
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    align-items: end;
    background: var(--surf);
    border-top: 1px solid var(--line);
    padding: 6px 4px calc(6px + env(safe-area-inset-bottom));
  }
  .item {
    min-height: 56px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: flex-end;
    gap: 4px;
    font-size: 12px;
    font-weight: 600;
    color: var(--ink2);
  }
  .item.on {
    color: var(--acc-ink);
    font-weight: 750;
  }
  /* Erhöhter Mittelknopf (E-090, E-096). */
  .disc {
    width: 64px;
    height: 64px;
    margin-top: -28px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    background: var(--acc);
    color: var(--on-acc);
    border: 4px solid var(--surf);
    box-shadow: 0 6px 16px rgba(61, 63, 245, 0.35);
  }
</style>
