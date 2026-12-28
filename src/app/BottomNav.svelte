<script lang="ts">
import { NAV } from '../i18n/de';
import { libraryFilter } from './library-filter.svelte';
import { router, type Tab, tabHome } from './router.svelte';
import { settings } from './settings.svelte';
import { currentDay } from './today.svelte';
import Icon from './ui/Icon.svelte';

// Navigation E-098: Heute · Bibliothek · Start (erhöht, Mitte) · Kalender · Profil.
const tab = $derived(router.route.tab);

/** Der Kalender öffnet mit der Ansicht aus den Einstellungen (E-095, E-199). */
function go(t: Tab) {
  const view = settings.data.calendarStart;
  // Verlassen und neu geöffnet beginnt die Bibliothek ohne Filter (E-276).
  if (t === 'bibliothek' && tab !== t) libraryFilter.clear();
  if (t === 'kalender' && view !== 'woche') router.tab({ tab: t, view, date: currentDay.iso });
  else router.tab(tabHome(t));
}
</script>

<nav class="nav" aria-label={NAV.label}>
  <button class={['item', { on: tab === 'heute' }]} aria-current={tab === 'heute' ? 'page' : undefined} onclick={() => go('heute')}>
    <Icon name="home" size={24} />
    <span>{NAV.today}</span>
  </button>
  <button class={['item', { on: tab === 'bibliothek' }]} aria-current={tab === 'bibliothek' ? 'page' : undefined} onclick={() => go('bibliothek')}>
    <Icon name="library" size={24} />
    <span>{NAV.library}</span>
  </button>
  <button class={['item start', { on: tab === 'start' }]} aria-current={tab === 'start' ? 'page' : undefined} onclick={() => go('start')}>
    <span class="disc"><Icon name="play" size={28} /></span>
    <span>{NAV.start}</span>
  </button>
  <button class={['item', { on: tab === 'kalender' }]} aria-current={tab === 'kalender' ? 'page' : undefined} onclick={() => go('kalender')}>
    <Icon name="calendar" size={24} />
    <span>{NAV.calendar}</span>
  </button>
  <button class={['item', { on: tab === 'profil' }]} aria-current={tab === 'profil' ? 'page' : undefined} onclick={() => go('profil')}>
    <Icon name="profile" size={24} />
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
